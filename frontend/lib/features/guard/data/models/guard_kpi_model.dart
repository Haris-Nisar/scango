import 'package:equatable/equatable.dart';

/// Gate Guard Key Performance Indicators Model (Screen GUARD-01)
/// Reference: docs/FRONTEND_SPEC.md Screen GUARD-01 & reference/UI/gate_guard/Home.png
class GuardKpiModel extends Equatable {
  final int activeSessions;
  final int completedToday;
  final int unpaidAlerts;
  final int averageExitTimeSeconds;

  const GuardKpiModel({
    this.activeSessions = 28,
    this.completedToday = 45,
    this.unpaidAlerts = 0,
    this.averageExitTimeSeconds = 40,
  });

  factory GuardKpiModel.fromJson(Map<String, dynamic> json) {
    return GuardKpiModel(
      activeSessions: json['active_sessions'] as int? ?? 28,
      completedToday: json['completed_today'] as int? ?? 45,
      unpaidAlerts: json['unpaid_alerts'] as int? ?? 0,
      averageExitTimeSeconds: json['average_exit_time_seconds'] as int? ?? 40,
    );
  }

  Map<String, dynamic> toJson() => {
        'active_sessions': activeSessions,
        'completed_today': completedToday,
        'unpaid_alerts': unpaidAlerts,
        'average_exit_time_seconds': averageExitTimeSeconds,
      };

  @override
  List<Object?> get props => [
        activeSessions,
        completedToday,
        unpaidAlerts,
        averageExitTimeSeconds,
      ];
}
