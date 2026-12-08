import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:scango/features/receipt/data/models/qr_receipt_model.dart';
import 'package:scango/features/receipt/data/repositories/receipt_repository.dart';
import 'package:scango/features/receipt/presentation/screens/digital_qr_receipt_screen.dart';
import 'package:scango/features/session/data/models/session_model.dart';

class MockReceiptRepository implements ReceiptRepository {
  QrReceiptModel? receiptToReturn;
  bool shouldThrow = false;
  int getReceiptCallCount = 0;

  @override
  Future<QrReceiptModel> getReceipt(String sessionId) async {
    getReceiptCallCount++;
    if (shouldThrow) {
      throw Exception('Network connection timed out');
    }
    return receiptToReturn ??
        QrReceiptModel(
          sessionId: sessionId,
          receiptNo: '233689-SE',
          receiptToken: 'a8f9c10e-8219-482a-9281-918239129841',
          rawQrPayload: 'mock.payload.signature',
          signature: 'signature',
          totalAmount: 2530.0,
        );
  }

  @override
  Future<QrReceiptModel> generateReceipt(String sessionId) async {
    return getReceipt(sessionId);
  }
}

void main() {
  group('SG-037: Digital QR Receipt View Tests (CUST-18)', () {
    late QrReceiptModel sampleReceipt;
    late MockReceiptRepository mockRepository;

    setUp(() {
      mockRepository = MockReceiptRepository();
      sampleReceipt = QrReceiptModel(
        sessionId: 'SE-233689-AU',
        receiptNo: '233689-SE',
        receiptToken: 'a8f9c10e-8219-482a-9281-918239129841',
        rawQrPayload:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzZXNzaW9uSWQiOiJTRS0yMzM2ODktQVUiLCJyZWNlaXB0Tm8iOiIyMzM2ODktU0UiLCJ0b2tlbiI6ImE4ZjljMTBlLTgyMTktNDgyYS05MjgxLTkxODIzOTEyOTg0MSIsInBhaWRBbW91bnQiOjI1MzB9.sig',
        signature: 'mock_signature',
        totalAmount: 2530.0,
        subtotal: 2144.07,
        taxAmount: 385.93,
        paymentMethod: 'Hand Cash',
        paidAt: DateTime(2026, 11, 22, 10, 48),
        issuedAt: DateTime(2026, 11, 22, 10, 48),
        customerName: 'Muhammad Salman',
        items: const [
          SessionItemModel(
            barcode: '8964000101114',
            name: 'Shan Biryani Masala 50g',
            unitPrice: 130.0,
            quantity: 2,
            totalPrice: 260.0,
          ),
          SessionItemModel(
            barcode: '8964001001017',
            name: 'Dalda Cooking Oil 1 Litre Pouch',
            unitPrice: 540.0,
            quantity: 1,
            totalPrice: 540.0,
          ),
        ],
      );
    });

    test('QrReceiptModel serialization, deserialization & copyWith', () {
      final json = sampleReceipt.toJson();
      expect(json['session_id'], equals('SE-233689-AU'));
      expect(json['receipt_no'], equals('233689-SE'));
      expect(json['receipt_token'], equals('a8f9c10e-8219-482a-9281-918239129841'));
      expect(json['total_amount'], equals(2530.0));

      final deserialized = QrReceiptModel.fromJson(json);
      expect(deserialized.sessionId, equals(sampleReceipt.sessionId));
      expect(deserialized.receiptNo, equals(sampleReceipt.receiptNo));
      expect(deserialized.rawQrPayload, equals(sampleReceipt.rawQrPayload));
      expect(deserialized.itemCount, equals(3));

      final updated = deserialized.copyWith(isRedeemed: true);
      expect(updated.isRedeemed, isTrue);
      expect(updated.receiptNo, equals('233689-SE'));
    });

    testWidgets('renders all CUST-18 header, store branding, and PAID badge',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
          ),
        ),
      );

      expect(find.text('Exit Gate Receipt'), findsOneWidget);
      expect(find.text('HAPPY MART'), findsOneWidget);
      expect(find.text('Sector F-7 Markaz, Islamabad'), findsOneWidget);
      expect(find.byKey(const Key('paid_status_badge')), findsOneWidget);
      expect(find.text('PAID'), findsOneWidget);
    });

    testWidgets('renders high-density QrImageView with HMAC signature note',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
          ),
        ),
      );

      // Verify QrImageView is rendered
      final qrFinder = find.byKey(const Key('qr_image_view'));
      expect(qrFinder, findsOneWidget);
      expect(find.byType(QrImageView), findsOneWidget);

      expect(find.text('OFFICIAL EXIT PASS'), findsOneWidget);
      expect(find.textContaining('HMAC-SHA256 Signed'), findsOneWidget);
      expect(find.textContaining('Token:'), findsOneWidget);
    });

    testWidgets('renders receipt details, identifiers, and payable total',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
          ),
        ),
      );

      expect(find.byKey(const Key('receipt_no_text')), findsOneWidget);
      expect(find.text('233689-SE'), findsOneWidget);

      expect(find.byKey(const Key('session_id_text')), findsOneWidget);
      expect(find.text('SE-233689-AU'), findsOneWidget);

      expect(find.byKey(const Key('payment_method_text')), findsOneWidget);
      expect(find.text('Hand Cash'), findsOneWidget);

      expect(find.byKey(const Key('total_amount_text')), findsOneWidget);
      expect(find.text('PKR 2,530'), findsOneWidget);
    });

    testWidgets('renders exit gate turnstile instructions card',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
          ),
        ),
      );

      expect(find.text('Present at Store Exit Gate'), findsOneWidget);
      expect(
        find.textContaining('Show this digital QR code to the Gate Guard'),
        findsOneWidget,
      );
    });

    testWidgets('toggling itemized bill displays product breakdown and 18% GST',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
          ),
        ),
      );

      // Initially closed
      expect(find.text('2x Shan Biryani Masala 50g'), findsNothing);

      // Scroll to make sure itemized bill button is visible before tapping
      await tester.ensureVisible(find.byKey(const Key('view_itemized_bill_button')));
      await tester.pumpAndSettle();

      // Tap expansion tile
      await tester.tap(find.byKey(const Key('view_itemized_bill_button')));
      await tester.pumpAndSettle();

      // Now items and tax should be visible
      expect(find.text('2x Shan Biryani Masala 50g'), findsOneWidget);
      expect(find.text('1x Dalda Cooking Oil 1 Litre Pouch'), findsOneWidget);
      expect(find.text('FBR Sales Tax (18% GST)'), findsOneWidget);
      expect(find.text('Subtotal'), findsOneWidget);
    });

    testWidgets('tapping Done / Exit Store triggers onDone callback',
        (tester) async {
      bool doneCalled = false;
      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            initialReceipt: sampleReceipt,
            onDone: () => doneCalled = true,
          ),
        ),
      );

      await tester.ensureVisible(find.byKey(const Key('done_exit_button')));
      await tester.tap(find.byKey(const Key('done_exit_button')));
      await tester.pump();

      expect(doneCalled, isTrue);
    });

    testWidgets('fetches receipt from repository and supports refresh',
        (tester) async {
      mockRepository.receiptToReturn = sampleReceipt;

      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            repository: mockRepository,
          ),
        ),
      );

      // Loading state initially
      expect(find.byType(CircularProgressIndicator), findsOneWidget);

      await tester.pumpAndSettle();

      // Loaded state
      expect(find.byKey(const Key('qr_image_view')), findsOneWidget);
      expect(mockRepository.getReceiptCallCount, equals(1));

      // Tap refresh icon in AppBar
      await tester.tap(find.byKey(const Key('refresh_receipt_button')));
      await tester.pumpAndSettle();

      expect(mockRepository.getReceiptCallCount, equals(2));
    });

    testWidgets('displays error state and retries on failure', (tester) async {
      mockRepository.shouldThrow = true;

      await tester.pumpWidget(
        MaterialApp(
          home: DigitalQrReceiptScreen(
            sessionId: 'SE-233689-AU',
            repository: mockRepository,
          ),
        ),
      );

      await tester.pumpAndSettle();

      expect(find.textContaining('Unable to load digital QR receipt'), findsOneWidget);
      expect(find.text('Retry'), findsOneWidget);

      // Now fix mock repository and tap Retry
      mockRepository.shouldThrow = false;
      mockRepository.receiptToReturn = sampleReceipt;

      await tester.tap(find.text('Retry'));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('qr_image_view')), findsOneWidget);
      expect(find.text('233689-SE'), findsOneWidget);
    });
  });
}
