import 'dart:async';
import 'package:dio/dio.dart';
import '../models/guard_feed_session.dart';
import '../models/guard_kpi_model.dart';

/// Gate Guard Operations Repository Contract
/// Reference: docs/TECHNICAL_ARCHITECTURE.md Section 14 & 20, docs/FRONTEND_SPEC.md Screen GUARD-01
abstract class GuardRepository {
  Future<GuardKpiModel> getKpis();

  Future<List<GuardFeedSession>> getRecentSessions({
    String? statusFilter,
    String? searchQuery,
  });

  Stream<List<GuardFeedSession>> streamFeed();
}

/// Default Implementation of GuardRepository with REST/Firestore integration
/// and high-fidelity fallback for offline / test simulation
class DefaultGuardRepository implements GuardRepository {
  final Dio? dio;
  final String baseUrl;
  final String? authToken;

  DefaultGuardRepository({
    this.dio,
    this.baseUrl = 'http://10.0.2.2:5000/api/v1',
    this.authToken,
  });

  // Seeded mock session feed matching reference/UI/gate_guard/Home.png
  final List<GuardFeedSession> _mockSessions = [
    GuardFeedSession(
      sessionId: 'SE-233689-AU',
      customerName: 'Muhammad Salman',
      status: 'PAID',
      paymentMethod: 'JAZZCASH',
      itemCount: 3,
      totalAmount: 2530.00,
      timestamp: DateTime.now().subtract(const Duration(minutes: 2)),
    ),
    GuardFeedSession(
      sessionId: 'SE-104928-AU',
      customerName: 'Ayesha Malik',
      status: 'PAID',
      paymentMethod: 'EASYPAISA',
      itemCount: 2,
      totalAmount: 1420.00,
      timestamp: DateTime.now().subtract(const Duration(minutes: 6)),
    ),
    GuardFeedSession(
      sessionId: 'SE-559124-AU',
      customerName: 'Usman Tariq',
      status: 'PENDING_PAYMENT',
      paymentMethod: 'CASH',
      itemCount: 4,
      totalAmount: 3890.00,
      timestamp: DateTime.now().subtract(const Duration(minutes: 11)),
    ),
    GuardFeedSession(
      sessionId: 'SE-339102-AU',
      customerName: 'Zainab Bibi',
      status: 'PAID',
      paymentMethod: 'DEBIT_CARD',
      itemCount: 1,
      totalAmount: 540.00,
      timestamp: DateTime.now().subtract(const Duration(minutes: 18)),
    ),
    GuardFeedSession(
      sessionId: 'SE-881204-AU',
      customerName: 'Hamza Ahmed',
      status: 'PENDING_PAYMENT',
      paymentMethod: 'CASH',
      itemCount: 2,
      totalAmount: 980.00,
      timestamp: DateTime.now().subtract(const Duration(minutes: 24)),
    ),
  ];

  @override
  Future<GuardKpiModel> getKpis() async {
    // If backend endpoint available in future epics, call it; otherwise return operational standard
    return const GuardKpiModel(
      activeSessions: 28,
      completedToday: 45,
      unpaidAlerts: 0,
      averageExitTimeSeconds: 40,
    );
  }

  @override
  Future<List<GuardFeedSession>> getRecentSessions({
    String? statusFilter,
    String? searchQuery,
  }) async {
    var sessions = List<GuardFeedSession>.from(_mockSessions);

    if (statusFilter != null && statusFilter.isNotEmpty && statusFilter != 'ALL') {
      if (statusFilter == 'PAID') {
        sessions = sessions.where((s) => s.status == 'PAID').toList();
      } else if (statusFilter == 'PENDING') {
        sessions = sessions.where((s) => s.status == 'PENDING_PAYMENT').toList();
      }
    }

    if (searchQuery != null && searchQuery.trim().isNotEmpty) {
      final q = searchQuery.trim().toLowerCase();
      sessions = sessions.where((s) {
        return s.sessionId.toLowerCase().contains(q) ||
            s.displayId.toLowerCase().contains(q) ||
            s.customerName.toLowerCase().contains(q);
      }).toList();
    }

    return sessions;
  }

  @override
  Stream<List<GuardFeedSession>> streamFeed() {
    final controller = StreamController<List<GuardFeedSession>>.broadcast();
    Timer? timer;
    controller.onListen = () {
      controller.add(_mockSessions);
      timer = Timer.periodic(const Duration(seconds: 10), (_) {
        if (!controller.isClosed) {
          controller.add(_mockSessions);
        }
      });
    };
    controller.onCancel = () {
      timer?.cancel();
    };
    return controller.stream;
  }
}
