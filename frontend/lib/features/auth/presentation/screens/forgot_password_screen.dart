import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../core/constants/app_colors.dart';
import '../../../../core/widgets/primary_button.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import 'forgot_password_success_screen.dart';

class ForgotPasswordScreen extends StatelessWidget {
  const ForgotPasswordScreen({super.key});

  @override
  Widget build(BuildContext context) {
    // Recovery requests must not change the login screen's authentication state.
    return BlocProvider(
      create: (_) =>
          AuthBloc(authRepository: context.read<AuthBloc>().authRepository),
      child: const _RecoveryForm(),
    );
  }
}

class _RecoveryForm extends StatefulWidget {
  const _RecoveryForm();

  @override
  State<_RecoveryForm> createState() => _RecoveryFormState();
}

class _RecoveryFormState extends State<_RecoveryForm> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  String? _sentTo;
  bool _sending = false;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  void _send() {
    if (_sending) return;
    if (_sentTo == null && !_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _sending = true);
    context.read<AuthBloc>().add(
      AuthForgotPasswordRequested(email: _sentTo ?? _email.text.trim()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return BlocListener<AuthBloc, AuthState>(
      listener: (context, state) {
        if (state is AuthPasswordResetSent) {
          final resent = _sentTo != null;
          setState(() {
            _sending = false;
            _sentTo = state.email;
          });
          if (resent) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('Reset link requested again. Check your inbox.'),
              ),
            );
          }
        } else if (state is AuthFailure) {
          setState(() => _sending = false);
          ScaffoldMessenger.of(context)
              .showSnackBar(SnackBar(content: Text(state.errorMessage)));
        }
      },
      child: _sentTo != null
          ? ForgotPasswordSuccessScreen(
              email: _sentTo!,
              sending: _sending,
              onResend: _send,
              onChangeEmail: () => setState(() => _sentTo = null),
            )
          : Scaffold(
              appBar: AppBar(),
              body: SafeArea(
                child: Center(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(28),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Icon(
                            Icons.lock_outline,
                            size: 54,
                            color: AppColors.primaryNavy,
                          ),
                          const SizedBox(height: 20),
                          Text(
                            'Forgot Password?',
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.headlineSmall,
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'Enter your account email to request a password reset link.',
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 24),
                          TextFormField(
                            controller: _email,
                            enabled: !_sending,
                            decoration: const InputDecoration(
                              labelText: 'Email:',
                            ),
                            keyboardType: TextInputType.emailAddress,
                            autofillHints: const [AutofillHints.email],
                            autocorrect: false,
                            textInputAction: TextInputAction.done,
                            onFieldSubmitted: (_) => _send(),
                            validator: (value) {
                              final email = value?.trim() ?? '';
                              return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$')
                                      .hasMatch(email)
                                  ? null
                                  : 'Please enter a valid email address';
                            },
                          ),
                          const SizedBox(height: 24),
                          PrimaryButton(
                            label: 'Send reset link',
                            isLoading: _sending,
                            onPressed: _send,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
    );
  }
}
