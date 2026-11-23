import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/scanner/presentation/screens/scan_screen.dart';
import 'package:scango/features/scanner/presentation/widgets/reticle_overlay.dart';

void main() {
  group('ScanScreen (CUST-08: UI/Mobile/Scan.png) Camera Scanner Tests (SG-021)', () {
    testWidgets('Renders all CUST-08 elements: Controls, Reticle, Instructions & Manual Button', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        const MaterialApp(
          home: ScanScreen(enableSimulation: true, animateLaser: false),
        ),
      );
      await tester.pumpAndSettle();

      // Close button
      expect(find.byIcon(Icons.close_rounded), findsOneWidget);

      // Flashlight & Camera flip buttons
      expect(find.byIcon(Icons.flash_off_rounded), findsOneWidget);
      expect(find.byIcon(Icons.flip_camera_ios_rounded), findsOneWidget);

      // Reticle Overlay
      expect(find.byType(ReticleOverlay), findsOneWidget);

      // Instruction pill
      expect(find.text('Position Barcode within the frame'), findsOneWidget);

      // Manual Barcode Entry button
      expect(find.text('Enter Manually'), findsOneWidget);
      expect(find.byIcon(Icons.keyboard_outlined), findsOneWidget);
    });

    testWidgets('Tapping Flashlight button toggles torch icon state', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        const MaterialApp(
          home: ScanScreen(enableSimulation: true, animateLaser: false),
        ),
      );
      await tester.pumpAndSettle();

      // Initially flash is off
      expect(find.byIcon(Icons.flash_off_rounded), findsOneWidget);
      expect(find.byIcon(Icons.flash_on_rounded), findsNothing);

      // Tap flash button
      await tester.tap(find.byIcon(Icons.flash_off_rounded));
      await tester.pumpAndSettle();

      // Now flash is on
      expect(find.byIcon(Icons.flash_on_rounded), findsOneWidget);
      expect(find.byIcon(Icons.flash_off_rounded), findsNothing);
    });

    testWidgets('Tapping Close button pops route', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final scaffoldKey = GlobalKey<NavigatorState>();
      await tester.pumpWidget(
        MaterialApp(
          navigatorKey: scaffoldKey,
          home: Builder(
            builder: (ctx) => Scaffold(
              body: ElevatedButton(
                onPressed: () {
                  Navigator.of(ctx).push(
                    MaterialPageRoute(
                      builder: (_) => const ScanScreen(enableSimulation: true, animateLaser: false),
                    ),
                  );
                },
                child: const Text('Open Scanner'),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Open scanner
      await tester.tap(find.text('Open Scanner'));
      await tester.pumpAndSettle();

      expect(find.byType(ScanScreen), findsOneWidget);

      // Tap Close (X)
      await tester.tap(find.byIcon(Icons.close_rounded));
      await tester.pumpAndSettle();

      expect(find.byType(ScanScreen), findsNothing);
      expect(find.text('Open Scanner'), findsOneWidget);
    });

    testWidgets('Tapping Enter Manually invokes callback', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      bool manualTapped = false;
      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            onManualEntryTap: () {
              manualTapped = true;
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Enter Manually'));
      await tester.pumpAndSettle();

      expect(manualTapped, isTrue);
    });

    testWidgets('Barcode detection emits code and enforces debounce cooldown', (tester) async {
      tester.view.physicalSize = const Size(800, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      final detectedBarcodes = <String>[];
      var mockTime = DateTime(2026, 11, 23, 10, 0, 0);

      await tester.pumpWidget(
        MaterialApp(
          home: ScanScreen(
            enableSimulation: true,
            animateLaser: false,
            debounceCooldownMs: 1500,
            clock: () => mockTime,
            onBarcodeScanned: (code) {
              detectedBarcodes.add(code);
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      final simulateScanBtn = find.text('Simulate Shan Biryani Scan');
      expect(simulateScanBtn, findsOneWidget);

      // First detection
      await tester.tap(simulateScanBtn);
      await tester.pump();
      expect(detectedBarcodes, ['8964000101114']);

      // Rapid consecutive tap within cooldown debounce window
      await tester.tap(simulateScanBtn);
      await tester.pump();
      // Should still be 1 (debounced)
      expect(detectedBarcodes.length, 1);

      // Advance clock past 1500ms cooldown
      mockTime = mockTime.add(const Duration(milliseconds: 2000));

      // Subsequent scan after debounce window passes
      await tester.tap(simulateScanBtn);
      await tester.pump();
      expect(detectedBarcodes.length, 2);
      expect(detectedBarcodes, ['8964000101114', '8964000101114']);
    });
  });
}
