import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/manager/data/models/manager_metrics_model.dart';
import 'package:scango/features/manager/data/repositories/manager_repository.dart';
import 'package:scango/features/manager/presentation/screens/manager_dashboard_screen.dart';

class MockManagerRepository implements ManagerRepository {
  ManagerMetricsModel? mockMetrics;
  bool shouldThrow = false;
  int callCount = 0;

  MockManagerRepository({this.mockMetrics});

  @override
  Future<ManagerMetricsModel> getMetrics({String? storeId}) async {
    callCount++;
    if (shouldThrow) {
      throw Exception('Network error fetching manager analytics');
    }
    return mockMetrics ?? DefaultManagerRepository.getMockMetrics(storeId: storeId ?? 'STORE-ISB-01');
  }
}

void main() {
  Widget createTestWidget({
    ManagerRepository? repository,
    String userRole = 'STORE_MANAGER',
    String storeId = 'STORE-ISB-01',
    VoidCallback? onRefresh,
  }) {
    return MaterialApp(
      home: ManagerDashboardScreen(
        repository: repository,
        userRole: userRole,
        storeId: storeId,
        onRefresh: onRefresh,
      ),
    );
  }

  group('ManagerDashboardScreen (Screen MGR-01) Widget Tests', () {
    testWidgets('1. Access Denied when role is not STORE_MANAGER', (tester) async {
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        userRole: 'CASHIER',
      ));
      await tester.pumpAndSettle();

      expect(find.text('Access Denied'), findsOneWidget);
      expect(find.text('Store Manager Access Only'), findsOneWidget);
      expect(find.textContaining('CASHIER'), findsOneWidget);
      expect(mockRepo.callCount, 0); // Repository not called if unauthorized
    });

    testWidgets('2. Renders Dashboard Header, Live Sync badge, and Store ID for STORE_MANAGER', (tester) async {
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        userRole: 'STORE_MANAGER',
        storeId: 'STORE-ISB-01',
      ));
      await tester.pumpAndSettle();

      expect(find.text('Scan&Go Manager'), findsOneWidget);
      expect(find.text('Executive Operations Dashboard'), findsOneWidget);
      expect(find.text('LIVE FLOOR SYNC'), findsOneWidget);
      expect(find.textContaining('STORE-ISB-01'), findsOneWidget);
      expect(find.text('Happy Mart - F-6 Super Market Islamabad'), findsOneWidget);
    });

    testWidgets('3. Renders 5 Core Floor KPI Cards with accurate metric values', (tester) async {
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(repository: mockRepo));
      await tester.pumpAndSettle();

      // Active Shoppers
      expect(find.byKey(const Key('kpi_active_shoppers')), findsOneWidget);
      expect(find.text('Active Shoppers'), findsOneWidget);
      expect(find.text('3'), findsOneWidget);

      // Completed Today
      expect(find.byKey(const Key('kpi_completed_today')), findsOneWidget);
      expect(find.text('Completed Today'), findsOneWidget);
      expect(find.text('18'), findsOneWidget);

      // Today's Revenue
      expect(find.byKey(const Key('kpi_total_revenue')), findsOneWidget);
      expect(find.text("Today's Revenue"), findsOneWidget);
      expect(
        find.descendant(
          of: find.byKey(const Key('kpi_total_revenue')),
          matching: find.textContaining('34,850'),
        ),
        findsOneWidget,
      );

      // Avg Basket Size
      expect(find.byKey(const Key('kpi_avg_basket')), findsOneWidget);
      expect(find.text('Avg Basket Size'), findsOneWidget);
      expect(find.text('3.6 items'), findsOneWidget);

      // Security Alerts
      expect(find.byKey(const Key('kpi_security_alerts')), findsOneWidget);
      expect(find.text('Security Alerts'), findsOneWidget);
      expect(find.text('0 Alerts'), findsOneWidget);
    });

    testWidgets('4. Visualizes Hourly Revenue Curve (09:00 - 21:00) with peak hour', (tester) async {
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(repository: mockRepo));
      await tester.pumpAndSettle();

      expect(find.text("Today's Hourly Revenue Velocity"), findsOneWidget);
      expect(find.text('09:00 - 21:00'), findsOneWidget);
      expect(find.text('09:00'), findsWidgets);
      expect(find.text('13:00'), findsWidgets);
      expect(find.textContaining('Peak Hour:'), findsOneWidget);
    });

    testWidgets('5. Displays Payment Rail Distribution (JazzCash, EasyPaisa, Cash, Card)', (tester) async {
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(repository: mockRepo));
      await tester.pumpAndSettle();

      expect(find.text('Payment Rail Distribution'), findsOneWidget);
      expect(find.text('JazzCash Mobile Wallet'), findsOneWidget);
      expect(find.text('EasyPaisa Mobile Wallet'), findsOneWidget);
      expect(find.text('Cash at Counter'), findsOneWidget);
      expect(find.text('Debit / Credit Card'), findsOneWidget);
      expect(find.textContaining('14,200.00'), findsOneWidget);
      expect(find.textContaining('7 txns'), findsOneWidget);
    });

    testWidgets('6. Displays Cashier Counter Performance & On-Duty Staff Roster', (tester) async {
      tester.view.physicalSize = const Size(1200, 1600);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(repository: mockRepo));
      await tester.pumpAndSettle();

      // Cashier Counter Performance
      expect(find.text('Cashier Counter Performance'), findsOneWidget);
      expect(find.text('Ali Raza (Cashier 1)'), findsOneWidget);
      expect(find.textContaining('csh_01'), findsOneWidget);
      expect(find.textContaining('5,200.00'), findsOneWidget);

      // Floor Staff On-Duty Roster
      expect(find.text('Floor Staff On-Duty Roster'), findsOneWidget);
      expect(find.text('Zahid Khan (Store Manager)'), findsOneWidget);
      expect(find.text('Tariq Mehmood (Exit Turnstile Guard)'), findsOneWidget);
      expect(find.text('ON_DUTY'), findsWidgets);
    });

    testWidgets('7. Refresh button invokes repository and callback', (tester) async {
      bool refreshed = false;
      final mockRepo = MockManagerRepository();

      await tester.pumpWidget(createTestWidget(
        repository: mockRepo,
        onRefresh: () => refreshed = true,
      ));
      await tester.pumpAndSettle();

      expect(mockRepo.callCount, 1);

      await tester.tap(find.byKey(const Key('manager_refresh_button')));
      await tester.pumpAndSettle();

      expect(mockRepo.callCount, 2);
      expect(refreshed, isTrue);
    });

    testWidgets('8. Handles error state and retry mechanism', (tester) async {
      final mockRepo = MockManagerRepository()..shouldThrow = true;

      await tester.pumpWidget(createTestWidget(repository: mockRepo));
      await tester.pumpAndSettle();

      expect(find.text('Failed to load floor analytics. Please try again.'), findsOneWidget);
      expect(find.text('Retry'), findsOneWidget);

      // Recover on retry
      mockRepo.shouldThrow = false;
      await tester.tap(find.text('Retry'));
      await tester.pumpAndSettle();

      expect(find.text('Failed to load floor analytics. Please try again.'), findsNothing);
      expect(find.text('Active Shoppers'), findsOneWidget);
    });
  });
}
