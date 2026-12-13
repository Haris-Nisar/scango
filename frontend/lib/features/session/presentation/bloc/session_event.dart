import 'package:equatable/equatable.dart';
import '../../data/models/session_model.dart';

abstract class SessionEvent extends Equatable {
  const SessionEvent();

  @override
  List<Object?> get props => [];
}

/// Check if an active session is currently running for user
class SessionCheckActiveRequested extends SessionEvent {
  const SessionCheckActiveRequested();
}

/// Request to begin a new shopping session
class SessionStartRequested extends SessionEvent {
  final String? storeId;

  const SessionStartRequested({this.storeId});

  @override
  List<Object?> get props => [storeId];
}

/// Request to cancel an active or pending shopping session
class SessionCancelRequested extends SessionEvent {
  final String sessionId;
  final String? reason;

  const SessionCancelRequested({required this.sessionId, this.reason});

  @override
  List<Object?> get props => [sessionId, reason];
}

/// Event triggered when session data is updated (e.g. items added or cleared)
class SessionUpdated extends SessionEvent {
  final SessionModel session;

  const SessionUpdated(this.session);

  @override
  List<Object?> get props => [session];
}

/// Request to add an item to the session cart (SG-026)
class SessionAddItemRequested extends SessionEvent {
  final String sessionId;
  final String barcode;
  final int quantity;
  final String? notes;
  final String? productName;

  const SessionAddItemRequested({
    required this.sessionId,
    required this.barcode,
    this.quantity = 1,
    this.notes,
    this.productName,
  });

  @override
  List<Object?> get props => [sessionId, barcode, quantity, notes, productName];
}

/// Request to modify an item quantity in session cart (SG-026)
class SessionUpdateItemQuantityRequested extends SessionEvent {
  final String sessionId;
  final String barcode;
  final int? quantity;
  final int? delta;
  final String? notes;

  final SessionModel? initialSession;

  const SessionUpdateItemQuantityRequested({
    this.initialSession,
    required this.sessionId,
    required this.barcode,
    this.quantity,
    this.delta,
    this.notes,
  });

  @override
  List<Object?> get props => [sessionId, barcode, quantity, delta, notes];
}

/// Dispatched to empty all items from active cart (SG-027)
class SessionClearCartRequested extends SessionEvent {
  final String sessionId;

  const SessionClearCartRequested({required this.sessionId});

  @override
  List<Object?> get props => [sessionId];
}

/// Dispatched to freeze cart and transition to PENDING_PAYMENT (SG-028/SG-029)
class SessionCheckoutValidateRequested extends SessionEvent {
  final String sessionId;

  const SessionCheckoutValidateRequested({required this.sessionId});

  @override
  List<Object?> get props => [sessionId];
}
