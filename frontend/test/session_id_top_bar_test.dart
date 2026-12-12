import 'support/authenticated_app.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scango/features/auth/data/models/user_model.dart';
import 'package:scango/features/navigation/presentation/screens/tab_screens.dart';
import 'package:scango/features/profile/presentation/screens/profile_screen.dart';
import 'package:scango/features/scanner/presentation/screens/scan_screen.dart';

void main() {
  const sessionId = 'SE-123456-AU';
  const user = UserModel(uid: 'usr_1', fullName: 'Test User', email: 't@scango.pk', role: 'CUSTOMER');

  group('Session ID in top bar', () {
    testWidgets('Messages tab shows the active session ID', (tester) async {
      await tester.pumpWidget(const MaterialApp(home: MessagesTabScreen(activeSessionId: sessionId)));
      expect(find.text('Session: $sessionId'), findsOneWidget);
    });

    testWidgets('Messages tab shows no session line without a session', (tester) async {
      await tester.pumpWidget(const MaterialApp(home: MessagesTabScreen()));
      expect(find.byKey(const Key('top_bar_session_id')), findsNothing);
      expect(find.text('Notifications & Messages'), findsOneWidget);
    });

    testWidgets('Profile shows the active session ID', (tester) async {
      await tester.pumpWidget(authenticatedApp(
        home: const ProfileScreen(user: user, customReceipts: [], activeSessionId: sessionId),
      ));
      await tester.pumpAndSettle();
      expect(find.text('Session: $sessionId'), findsOneWidget);
      expect(find.text('My Account & History'), findsOneWidget);
    });

    testWidgets('Scanner shows the active session ID', (tester) async {
      await tester.pumpWidget(const MaterialApp(
        home: ScanScreen(enableSimulation: true, animateLaser: false, sessionId: sessionId),
      ));
      await tester.pump();
      expect(find.text('Scan Product'), findsOneWidget);
      expect(find.text('Session: $sessionId'), findsOneWidget);
    });
  });
}
