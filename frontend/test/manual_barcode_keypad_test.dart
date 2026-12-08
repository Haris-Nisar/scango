import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/scanner/presentation/screens/scan_screen.dart';
import 'package:scango/features/scanner/presentation/widgets/manual_barcode_sheet.dart';
import 'package:scango/features/scanner/presentation/widgets/numeric_keypad.dart';

void main() {
  group('NumericKeypad Unit & Component Tests (SG-022)', () {
    testWidgets('Renders all 10 digits (0-9), Clear (C), and Backspace action keys', (tester) async {
      String lastDigit = '';
      bool backspaceTapped = false;
      bool clearTapped = false;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: NumericKeypad(
              onDigitPressed: (d) => lastDigit = d,
              onBackspacePressed: () => backspaceTapped = true,
              onClearPressed: () => clearTapped = true,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Check all digits
      for (int i = 0; i <= 9; i++) {
        expect(find.text('$i'), findsOneWidget);
      }
      expect(find.text('C'), findsOneWidget);
      expect(find.byIcon(Icons.backspace_outlined), findsOneWidget);

      // Tap digit 7
      await tester.tap(find.text('7'));
      expect(lastDigit, '7');

      // Tap Backspace
      await tester.tap(find.byIcon(Icons.backspace_outlined));
      expect(backspaceTapped, isTrue);

      // Tap Clear
      await tester.tap(find.text('C'));
      expect(clearTapped, isTrue);
    });
  });

  group('ManualBarcodeSheet (CUST-09: UI/Mobile/Scan manually.png) Widget Tests', () {
    testWidgets('Renders header, input display, validation, and numeric keypad', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ManualBarcodeSheet(
              onBarcodeSubmitted: (_) {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Enter Barcode Manually'), findsOneWidget);
      expect(find.text('e.g. 8964000101114'), findsOneWidget);
      expect(find.text('0/13'), findsOneWidget);
      expect(find.text('Submit Barcode'), findsOneWidget);
    });

    testWidgets('Entering 13-digit EAN-13 updates display, shows validation, and enables submit', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      String submittedCode = '';
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ManualBarcodeSheet(
              onBarcodeSubmitted: (code) {
                submittedCode = code;
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Enter digits: 8 9 6 4 0 0 0 1 0 1 1 1 4 (Shan Biryani 13-digit EAN-13)
      final digits = ['8', '9', '6', '4', '0', '0', '0', '1', '0', '1', '1', '1', '4'];
      for (final digit in digits) {
        await tester.tap(find.text(digit));
        await tester.pump();
      }

      // Display should reflect full barcode
      expect(find.text('8964000101114'), findsOneWidget);
      expect(find.text('13/13'), findsOneWidget);
      expect(find.text('✅ Valid Pakistani EAN-13 Barcode'), findsOneWidget);

      // Submit barcode
      await tester.tap(find.text('Submit Barcode'));
      await tester.pumpAndSettle();

      expect(submittedCode, '8964000101114');
    });

    testWidgets('Backspace and Clear keys modify barcode string correctly', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ManualBarcodeSheet(
              initialValue: '8964',
              onBarcodeSubmitted: (_) {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('8964'), findsOneWidget);
      expect(find.text('4/13'), findsOneWidget);

      // Backspace
      await tester.tap(find.byIcon(Icons.backspace_outlined));
      await tester.pump();
      expect(find.text('896'), findsOneWidget);
      expect(find.text('3/13'), findsOneWidget);

      // Clear 'C'
      await tester.tap(find.text('C'));
      await tester.pump();
      expect(find.text('e.g. 8964000101114'), findsOneWidget);
      expect(find.text('0/13'), findsOneWidget);
    });
  });

  group('ScanScreen Manual Entry Modal Integration (CUST-08 -> CUST-09)', () {
    testWidgets('Tapping Enter Manually opens bottom sheet and submits barcode', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      String scannedResult = '';
      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            onBarcodeScanned: (code) {
              scannedResult = code;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Tap Enter Manually
      await tester.tap(find.text('Enter Manually'));
      await tester.pumpAndSettle();

      // Modal bottom sheet should be presented
      expect(find.byType(ManualBarcodeSheet), findsOneWidget);
      expect(find.text('Enter Barcode Manually'), findsOneWidget);

      // Enter digits
      final digits = ['8', '9', '6', '4', '0', '0', '0', '3', '0', '1', '0', '1', '9'];
      for (final digit in digits) {
        await tester.tap(find.text(digit));
        await tester.pump();
      }

      expect(find.text('8964000301019'), findsOneWidget);

      // Submit
      await tester.tap(find.text('Submit Barcode'));
      await tester.pumpAndSettle();

      // Modal should dismiss and parent ScanScreen receives barcode
      expect(find.byType(ManualBarcodeSheet), findsNothing);
      expect(scannedResult, '8964000301019');
    });
  });
}
