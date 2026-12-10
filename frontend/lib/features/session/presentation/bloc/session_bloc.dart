import '../../data/models/session_model.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../data/repositories/session_repository.dart';
import 'session_event.dart';
import 'session_state.dart';

/// Shopping Session State Machine BLoC (EPIC-06)
class SessionBloc extends Bloc<SessionEvent, SessionState> {
  final SessionRepository sessionRepository;

  SessionBloc({required this.sessionRepository})
      : super(const SessionInitial()) {
    on<SessionCheckActiveRequested>(_onCheckActiveRequested);
    on<SessionStartRequested>(_onStartRequested);
    on<SessionCancelRequested>(_onCancelRequested);
    on<SessionUpdated>(_onSessionUpdated);
    on<SessionAddItemRequested>(_onAddItemRequested);
    on<SessionUpdateItemQuantityRequested>(
      _onUpdateItemQuantityRequested,
      transformer: (events, handle) => events.asyncExpand(handle),
    );
    on<SessionClearCartRequested>(_onClearCartRequested);
    on<SessionCheckoutValidateRequested>(_onCheckoutValidateRequested);
  }

  Future<void> _onCheckActiveRequested(
    SessionCheckActiveRequested event,
    Emitter<SessionState> emit,
  ) async {
    emit(const SessionLoading(message: 'Checking active session...'));
    try {
      final session = await sessionRepository.getActiveSession();
      if (session != null && session.isActive) {
        emit(SessionActive(session));
      } else {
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
      emit(SessionActive(session));
    } catch (e) {
      emit(SessionError('Failed to start session: ${e.toString()}'));
    }
  }

  Future<void> _onCancelRequested(
    SessionCancelRequested event,
    Emitter<SessionState> emit,
  ) async {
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
      emit(SessionActive(event.session));
    } else {
      emit(const SessionInactive());
    }
  }

  Future<void> addScannedItem(String sessionId, String barcode, int quantity, String notes, {required double expectedUnitPrice}) async {
    final updated = await sessionRepository.addItemToCart(
      sessionId, barcode: barcode, quantity: quantity, notes: notes, expectedUnitPrice: expectedUnitPrice,
    );
    if (!isClosed) add(SessionUpdated(updated));
  }

  Future<void> _onAddItemRequested(
    SessionAddItemRequested event,
    Emitter<SessionState> emit,
  ) async {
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
    try {
      final updated = await sessionRepository.updateItemQuantity(
        event.sessionId,
        barcode: event.barcode,
        quantity: event.quantity,
        delta: event.delta,
        notes: event.notes,
      );
      emit(SessionActive(updated));
    } catch (e) {
      emit(SessionError('Failed to update cart: ${e.toString()}'));
    }
  }

  Future<void> _onClearCartRequested(
    SessionClearCartRequested event,
    Emitter<SessionState> emit,
  ) async {
    try {
      final cleared = await sessionRepository.clearCart(event.sessionId);
      emit(SessionActive(cleared));
    } catch (e) {
      emit(SessionError('Failed to clear cart: ${e.toString()}'));
    }
  }

  Future<SessionModel> freezeForCheckout(String sessionId) async {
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
    emit(const SessionLoading(message: 'Validating cart and locking prices...'));
    try {
      final validated = await sessionRepository.validateAndFreezeCart(event.sessionId);
      emit(SessionActive(validated));
    } catch (e) {
      emit(SessionError('Checkout validation failed: ${e.toString()}'));
    }
  }
}
