import 'support/authenticated_app.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/auth/data/models/user_model.dart';
import 'package:scango/features/profile/data/models/receipt_model.dart';
import 'package:scango/features/profile/presentation/screens/profile_screen.dart';
import 'package:scango/features/profile/presentation/widgets/receipt_detail_dialog.dart';

void main() {
  group('SG-017: Customer Profile & Purchase History Tests (Profile.png / History.png)', () {
    testWidgets('ProfileScreen renders user details, role badge, and account preferences',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      const testUser = UserModel(
        uid: 'usr_bilal_55',
        fullName: 'Bilal Khan',
        email: 'bilal.khan@scango.pk',
        phone: '+92 333 9876543',
        role: 'CUSTOMER',
      );

      await tester.pumpWidget(
        authenticatedApp(
          home: ProfileScreen(user: testUser),
        ),
      );
      await tester.pumpAndSettle();

      // Top Title
      expect(find.text('My Account & History'), findsOneWidget);

      // User Info Card
      expect(find.text('Bilal Khan'), findsOneWidget);
      expect(find.text('bilal.khan@scango.pk'), findsOneWidget);
      expect(find.text('+92 333 9876543'), findsOneWidget);
      expect(find.text('CUSTOMER'), findsOneWidget);
      expect(find.text('• Verified Account'), findsOneWidget);

      // Preferences Section
      expect(find.text('Account Preferences & Settings'), findsOneWidget);
      expect(find.text('Push & SMS Receipts'), findsOneWidget);
      expect(find.text('Security & PIN Code'), findsOneWidget);
      expect(find.text('Help & Cashier Assistance'), findsOneWidget);
      expect(find.text('Log Out of Account'), findsOneWidget);
    });

    testWidgets('Receipts tab displays purchase history and opens itemized detail dialog',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final testReceipts = [
        ReceiptModel(
          sessionId: 'SE-998877-AU',
          storeName: 'Happy Mart - Sector F-7, Islamabad',
          itemsCount: 2,
          subtotal: 500.0,
          gst: 90.0,
          totalAmount: 590.0,
          paymentMethod: 'JazzCash Wallet',
          timestamp: DateTime(2026, 11, 15, 12, 0),
          items: const [
            ReceiptLineItem(name: 'Shan Biryani Masala 50g', quantity: 2, unitPrice: 130.0, totalPrice: 260.0),
            ReceiptLineItem(name: 'MilkPak 1L', quantity: 1, unitPrice: 295.0, totalPrice: 295.0),
          ],
        ),
      ];

      await tester.pumpWidget(
        authenticatedApp(
          home: ProfileScreen(customReceipts: testReceipts),
        ),
      );
      await tester.pumpAndSettle();

      // Tap on 'Receipts' Tab
      await tester.tap(find.text('Receipts'));
      await tester.pumpAndSettle();

      // Verify Receipt item
      expect(find.text('SE-998877-AU'), findsOneWidget);
      expect(find.text('Rs. 590'), findsOneWidget);
      expect(find.text('PAID'), findsOneWidget);
      expect(find.text('View Details'), findsOneWidget);

      // Tap receipt to open detail dialog
      await tester.tap(find.text('SE-998877-AU'));
      await tester.pumpAndSettle();

      // Verify ReceiptDetailDialog
      expect(find.byType(ReceiptDetailDialog), findsOneWidget);
      expect(find.descendant(of: find.byType(ReceiptDetailDialog), matching: find.textContaining('SE-998877-AU')), findsOneWidget);
      expect(find.text('Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('MilkPak 1L'), findsOneWidget);
      expect(find.text('GST Tax (18% FBR Rate)'), findsOneWidget);
      expect(find.text('Grand Total'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(ReceiptDetailDialog),
          matching: find.text('Rs. 590'),
        ),
        findsOneWidget,
      );

      // Close Receipt
      await tester.tap(find.text('Close Receipt'));
      await tester.pumpAndSettle();

      expect(find.byType(ReceiptDetailDialog), findsNothing);
    });

    testWidgets('Payment tab displays saved methods and Add Payment Method button',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        authenticatedApp(
          home: ProfileScreen(),
        ),
      );
      await tester.pumpAndSettle();

      // Tap on 'Payment' Tab
      await tester.tap(find.text('Payment'));
      await tester.pumpAndSettle();

      // Verify Payment options
      expect(find.text('JazzCash Mobile Account'), findsOneWidget);
      expect(find.text('EasyPaisa Wallet'), findsOneWidget);
      expect(find.text('HBL Visa Debit Card'), findsOneWidget);
      expect(find.text('DEFAULT'), findsOneWidget);
      expect(find.text('Add Payment Method'), findsOneWidget);
    });

    testWidgets('Tapping logout button opens confirmation dialog and triggers callback',
        (WidgetTester tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool logoutTriggered = false;

      await tester.pumpWidget(
        authenticatedApp(
          home: ProfileScreen(
            onLogout: () {
              logoutTriggered = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap logout icon in AppBar
      await tester.tap(find.byIcon(Icons.logout_rounded).first);
      await tester.pumpAndSettle();

      expect(find.text('Confirm Logout'), findsOneWidget);
      expect(find.text('Are you sure you want to log out of your Happy Mart account?'), findsOneWidget);

      // Tap Logout confirm
      await tester.tap(find.widgetWithText(ElevatedButton, 'Logout'));
      await tester.pumpAndSettle();

      expect(logoutTriggered, true);
    });
  });
}
