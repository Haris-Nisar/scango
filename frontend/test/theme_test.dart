import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/core/constants/app_colors.dart';
import 'package:scango/core/theme/app_theme.dart';
import 'package:scango/core/widgets/status_badge.dart';

void main() {
  group('AppTheme and Design System Tests', () {
    test('Verifies AppColors palette conforms to FRONTEND_SPEC', () {
      expect(AppColors.primaryNavy, const Color(0xFF1B365D));
      expect(AppColors.background, const Color(0xFFF8F9FA));
      expect(AppColors.successGreen, const Color(0xFF2E7D32));
      expect(AppColors.alertRed, const Color(0xFFD32F2F));
      expect(AppColors.warningAmber, const Color(0xFFFFA000));
    });

    test('Verifies AppTheme lightTheme uses Navy as primary color', () {
      final theme = AppTheme.lightTheme;
      expect(theme.primaryColor, AppColors.primaryNavy);
      expect(theme.scaffoldBackgroundColor, AppColors.background);
      expect(theme.colorScheme.primary, AppColors.primaryNavy);
    });

    testWidgets('StatusBadge renders correctly for all states', (WidgetTester tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                StatusBadge(type: BadgeType.paid),
                StatusBadge(type: BadgeType.pending),
                StatusBadge(type: BadgeType.unpaid),
                StatusBadge(type: BadgeType.streaming),
              ],
            ),
          ),
        ),
      );

      expect(find.text('Paid'), findsOneWidget);
      expect(find.text('Pending'), findsOneWidget);
      expect(find.text('Unpaid'), findsOneWidget);
      expect(find.text('Streaming'), findsOneWidget);
    });
  });
}
