import 'package:material_ui/material_ui.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'features/auth/data/repositories/auth_repository.dart';

import 'app.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();
  final authRepository = DefaultAuthRepository(googleSignIn: GoogleSignIn());
  final initialUser = await authRepository.getCurrentUser();
  runApp(ScanGoApp(
    authRepository: authRepository,
    initialUser: initialUser,
  ));
}
