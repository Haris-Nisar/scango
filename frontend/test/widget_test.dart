import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/app.dart';
import 'package:scango/core/widgets/primary_button.dart';
import 'package:scango/core/widgets/custom_text_field.dart';

void main() {
  group('Scan&Go App Scaffolding and Component Tests', () {
    testWidgets('ScanGoApp renders WelcomeScreen with brand titles and buttons',
        (WidgetTester tester) async {
      await tester.pumpWidget(const ScanGoApp());

      expect(find.text('HAPPY MART'), findsOneWidget);
      expect(find.text('Scan&Go Retail Automation'), findsOneWidget);
      expect(find.text('Get Started'), findsOneWidget);
      expect(find.text('Browse Store Catalog'), findsOneWidget);
      expect(find.text('Staff Portal'), findsOneWidget);
      expect(find.byType(PrimaryButton), findsNWidgets(3));
    });

    testWidgets('CustomTextField renders label, hint, and accepts input',
        (WidgetTester tester) async {
      final controller = TextEditingController();

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: CustomTextField(
              label: 'Session ID',
              hintText: 'Enter Session ID here...',
              controller: controller,
            ),
          ),
        ),
      );

      expect(find.text('Session ID'), findsOneWidget);
      expect(find.text('Enter Session ID here...'), findsOneWidget);

      await tester.enterText(find.byType(TextFormField), 'SE-233689-AU');
      expect(controller.text, 'SE-233689-AU');
    });

    testWidgets('PrimaryButton displays loading spinner when isLoading is true',
        (WidgetTester tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: PrimaryButton(
              label: 'Proceed',
              isLoading: true,
            ),
          ),
        ),
      );

      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      expect(find.text('Proceed'), findsNothing);
    });
  });
}
