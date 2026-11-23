import 'package:equatable/equatable.dart';
import '../../data/models/session_model.dart';

abstract class SessionState extends Equatable {
  const SessionState();

  @override
  List<Object?> get props => [];
}

/// Initial state before any session actions
class SessionInitial extends SessionState {
  const SessionInitial();
}

/// Loading state during API requests
class SessionLoading extends SessionState {
  final String? message;

  const SessionLoading({this.message});

  @override
  List<Object?> get props => [message];
}

/// Active session in progress (empty or with items)
class SessionActive extends SessionState {
  final SessionModel session;

  const SessionActive(this.session);

  @override
  List<Object?> get props => [session];
}

/// No active session currently exists for user
class SessionInactive extends SessionState {
  final String? message;

  const SessionInactive({this.message});

  @override
  List<Object?> get props => [message];
}

/// Session error state
class SessionError extends SessionState {
  final String message;

  const SessionError(this.message);

  @override
  List<Object?> get props => [message];
}
