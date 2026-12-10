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

      // Preferences Section
      expect(find.text('Account Preferences & Settings'), findsOneWidget);
      expect(find.text('Change profile picture'), findsOneWidget);
      expect(find.text('Send password reset email'), findsOneWidget);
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
      await tester.tap(find.text('Session history'));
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
      expect(find.text('Tax'), findsOneWidget);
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

    testWidgets('Editing profile info validates and updates displayed user details',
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
        phone: '03001112233',
        role: 'CUSTOMER',
      );
      Map<String, dynamic>? saved;

      await tester.pumpWidget(
        authenticatedApp(
          home: ProfileScreen(
            user: testUser,
            onSaveProfile: (fields) async {
              saved = fields;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('edit_profile_button')));
      await tester.pumpAndSettle();

      await tester.enterText(find.byKey(const Key('edit_full_name_field')), 'Bilal Ahmed');
      await tester.enterText(find.byKey(const Key('edit_phone_field')), '03009998877');
      await tester.enterText(find.byKey(const Key('edit_home_store_field')), 'Happy Mart - F-7');
      await tester.tap(find.byKey(const Key('save_profile_button')));
      await tester.pumpAndSettle();

      expect(saved, isNotNull);
      expect(saved!['full_name'], 'Bilal Ahmed');
      expect(saved!['phone'], '03009998877');
      expect(saved!['home_store'], 'Happy Mart - F-7');
      expect(find.text('Bilal Ahmed'), findsOneWidget);
      expect(find.text('03009998877'), findsOneWidget);
      expect(find.text('Happy Mart - F-7'), findsOneWidget);
    });
  });
}
