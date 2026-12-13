import 'dart:async';
import '../../data/models/session_model.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../data/repositories/session_repository.dart';
import 'session_event.dart';
import 'session_state.dart';

/// Shopping Session State Machine BLoC (EPIC-06)
class SessionBloc extends Bloc<SessionEvent, SessionState> {
  final SessionRepository sessionRepository;

  final _targets = <String, int>{};
  final _quantityNotes = <String, String?>{};
  Future<void>? _saving;
  StreamSubscription<SessionModel>? _sessionWatchSub;
  String? _watchedSessionId;

  SessionBloc({required this.sessionRepository})
      : super(const SessionInitial()) {
    on<SessionCheckActiveRequested>(_onCheckActiveRequested);
    on<SessionStartRequested>(_onStartRequested);
    on<SessionCancelRequested>(_onCancelRequested);
    on<SessionUpdated>(_onSessionUpdated);
    on<SessionAddItemRequested>(_onAddItemRequested);
    on<SessionUpdateItemQuantityRequested>(_onUpdateItemQuantityRequested);
    on<SessionClearCartRequested>(_onClearCartRequested);
    on<SessionCheckoutValidateRequested>(_onCheckoutValidateRequested);
  }

  void _watchSession(SessionModel session) {
    if (_watchedSessionId == session.sessionId) return;
    _watchedSessionId = session.sessionId;
    _sessionWatchSub?.cancel();
    try {
      _sessionWatchSub = sessionRepository.streamSession(session.sessionId).listen(
        (updated) {
          if (!isClosed && !updated.isActive) {
            _sessionWatchSub?.cancel();
            _watchedSessionId = null;
            add(SessionUpdated(updated));
          }
        },
        onError: (_) {},
      );
    } catch (_) {}
  }

  void _stopWatchingSession() {
    _watchedSessionId = null;
    _sessionWatchSub?.cancel();
    _sessionWatchSub = null;
  }

  @override
  Future<void> close() {
    _sessionWatchSub?.cancel();
    return super.close();
  }

  Future<void> _onCheckActiveRequested(
    SessionCheckActiveRequested event,
    Emitter<SessionState> emit,
  ) async {
    if (_saving != null) await _saving;
    emit(const SessionLoading(message: 'Checking active session...'));
    try {
      final session = await sessionRepository.getActiveSession();
      if (session != null && session.isActive) {
        _watchSession(session);
        emit(SessionActive(session));
      } else {
        _stopWatchingSession();
        emit(const SessionInactive());
      }
    } catch (e) {
      emit(SessionError(e.toString()));
    }
  }

  Future<void> _onStartRequested(
    SessionStartRequested event,
    Emitter<SessionState> emit,
  ) async {
    emit(const SessionLoading(message: 'Starting shopping session...'));
    try {
      final session = await sessionRepository.startSession(storeId: event.storeId);
      _watchSession(session);
      emit(SessionActive(session));
    } catch (e) {
      emit(SessionError('Failed to start session: ${e.toString()}'));
    }
  }

  Future<void> _onCancelRequested(
    SessionCancelRequested event,
    Emitter<SessionState> emit,
  ) async {
    if (_saving != null) await _saving;
    final previous = state;
    emit(const SessionLoading(message: 'Cancelling shopping session...'));
    try {
      final cancelled = await sessionRepository.cancelSession(
        event.sessionId,
        reason: event.reason,
      );
      emit(SessionInactive(message: 'Session ${cancelled.sessionId} cancelled.'));
    } catch (e) {
      emit(SessionError('Failed to cancel session: ${e.toString()}'));
      if (previous is SessionActive) emit(previous);
    }
  }

  void _onSessionUpdated(
    SessionUpdated event,
    Emitter<SessionState> emit,
  ) {
    if (event.session.isActive) {
      _watchSession(event.session);
      emit(SessionActive(event.session));
    } else {
      _stopWatchingSession();
      emit(const SessionInactive());
    }
  }

  Future<void> addScannedItem(String sessionId, String barcode, int quantity, String notes, {required double expectedUnitPrice}) async {
    if (_saving != null) await _saving;
    final updated = await sessionRepository.addItemToCart(
      sessionId, barcode: barcode, quantity: quantity, notes: notes, expectedUnitPrice: expectedUnitPrice,
    );
    if (!isClosed) add(SessionUpdated(updated));
  }

  Future<void> _onAddItemRequested(
    SessionAddItemRequested event,
    Emitter<SessionState> emit,
  ) async {
    if (_saving != null) await _saving;
    try {
      final updated = await sessionRepository.addItemToCart(
        event.sessionId,
        barcode: event.barcode,
        quantity: event.quantity,
        notes: event.notes,
      );
      emit(SessionActive(updated));
    } catch (e) {
      emit(SessionError('Failed to add item to cart: ${e.toString()}'));
    }
  }

  Future<void> _onUpdateItemQuantityRequested(
    SessionUpdateItemQuantityRequested event,
    Emitter<SessionState> emit,
  ) async {
    final current = state;
    final cart = current is SessionActive ? current.session : event.initialSession;
    if (cart == null) {
      try {
        final updated = await sessionRepository.updateItemQuantity(
          event.sessionId, barcode: event.barcode, quantity: event.quantity,
          delta: event.delta, notes: event.notes,
        );
        emit(SessionActive(updated));
      } catch (error) {
        emit(SessionError('Failed to update cart: $error'));
      }
      return;
    }
    if (cart.sessionId != event.sessionId) return;
    final item = cart.items.where((line) => line.barcode == event.barcode).firstOrNull;
    if (item == null) return;
    final quantity = event.quantity ?? item.quantity + (event.delta ?? 0);
    if (quantity < 0 || (quantity == 0 && event.delta != null)) return;
    _targets[event.barcode] = quantity;
    _quantityNotes[event.barcode] = event.notes;
    emit(SessionActive(cart.previewQuantities(_targets), savingQuantities: true));
    if (_saving != null) return;
    try {
      _saving = _saveQuantities(cart, emit);
      await _saving;
    } finally {
      _saving = null;
    }
  }

  Future<void> _saveQuantities(SessionModel confirmed, Emitter<SessionState> emit) async {
    while (_targets.isNotEmpty) {
      final barcode = _targets.keys.first;
      final target = _targets[barcode]!;
      final notes = _quantityNotes[barcode];
      try {
        confirmed = await sessionRepository.updateItemQuantity(
          confirmed.sessionId, barcode: barcode, quantity: target, notes: notes,
        );
      } catch (error) {
        emit(SessionError('Failed to update cart: $error'));
      }
      if (_targets[barcode] == target && _quantityNotes[barcode] == notes) {
        _targets.remove(barcode);
        _quantityNotes.remove(barcode);
      }
      emit(_targets.isEmpty
          ? SessionActive(confirmed)
          : SessionActive(confirmed.previewQuantities(_targets), savingQuantities: true));
    }
  }

  Future<void> _onClearCartRequested(
    SessionClearCartRequested event,
    Emitter<SessionState> emit,
  ) async {
    if (_saving != null) await _saving;
    try {
      final cleared = await sessionRepository.clearCart(event.sessionId);
      emit(SessionActive(cleared));
    } catch (e) {
      emit(SessionError('Failed to clear cart: ${e.toString()}'));
    }
  }

  Future<SessionModel> freezeForCheckout(String sessionId) async {
    if (_saving != null) throw StateError('Saving cart changes');
    final frozen = await sessionRepository.validateAndFreezeCart(sessionId);
    if (!frozen.isLocked || frozen.status != 'PENDING_PAYMENT' || frozen.sessionId != sessionId) {
      throw StateError('Checkout was not confirmed');
    }
    if (!isClosed) add(SessionUpdated(frozen));
    return frozen;
  }

  Future<void> _onCheckoutValidateRequested(
    SessionCheckoutValidateRequested event,
    Emitter<SessionState> emit,
  ) async {
    if (_saving != null) return;
    emit(const SessionLoading(message: 'Validating cart and locking prices...'));
    try {
      final validated = await sessionRepository.validateAndFreezeCart(event.sessionId);
      emit(SessionActive(validated));
    } catch (e) {
      emit(SessionError('Checkout validation failed: ${e.toString()}'));
    }
  }
}
