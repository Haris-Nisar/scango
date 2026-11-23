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
