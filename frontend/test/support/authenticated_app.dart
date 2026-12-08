import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';
import 'package:scango/features/auth/data/models/user_model.dart';
import 'package:scango/features/auth/presentation/bloc/auth_bloc.dart';
import 'fake_auth_repository.dart';

Widget authenticatedApp({required Widget home}) {
  const user = UserModel(uid: 'customer', fullName: 'Salman Ahmed', email: 'salman@example.com');
  return BlocProvider<AuthBloc>(
    create: (_) => AuthBloc(authRepository: FakeAuthRepository()..user = user, initialUser: user),
    child: MaterialApp(home: home),
  );
}
