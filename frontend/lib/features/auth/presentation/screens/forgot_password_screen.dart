import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../../../core/widgets/primary_button.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';

enum _Step { email, code, password, done }

class ForgotPasswordScreen extends StatelessWidget {
  final String? initialEmail;
  const ForgotPasswordScreen({super.key, this.initialEmail});

  @override
  Widget build(BuildContext context) {
    final repository = context.read<AuthBloc>().authRepository;
    return BlocProvider(
      create: (_) => AuthBloc(authRepository: repository),
      child: _RecoveryForm(initialEmail: initialEmail),
    );
  }
}

class _RecoveryForm extends StatefulWidget {
  final String? initialEmail;
  const _RecoveryForm({this.initialEmail});
  @override
  State<_RecoveryForm> createState() => _RecoveryFormState();
}

class _RecoveryFormState extends State<_RecoveryForm> {
  late final _email = TextEditingController(text: widget.initialEmail);
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirmation = TextEditingController();
  _Step _step = _Step.email;
  String? _token;
  String? _error;
  bool _busy = false;

  @override
  void dispose() {
    for (final field in [_email, _code, _password, _confirmation]) {
      field.dispose();
    }
    super.dispose();
  }

  void _restart() => setState(() {
    _code.clear();
    _password.clear();
    _confirmation.clear();
    _token = null;
    _error = null;
    _step = _Step.email;
  });

  Future<void> _submit({bool resend = false}) async {
    if (_busy) return;
    final email = _email.text.trim();
    String? error;
    if (_step == _Step.email &&
        !RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email)) {
      error = 'Please enter a valid email address';
    } else if (_step == _Step.code && !resend && _code.text.length != 6) {
      error = 'Enter the six-digit code from your email.';
    } else if (_step == _Step.password) {
      if (_password.text.length < 6) {
        error = 'Use at least 6 characters.';
      } else if (_password.text != _confirmation.text) {
        error = 'Passwords do not match.';
      }
    }
    setState(() {
      _error = error;
      _busy = error == null;
    });
    if (error != null) return;
    FocusScope.of(context).unfocus();
    final bloc = context.read<AuthBloc>();
    if (_step == _Step.email || resend) {
      bloc.add(AuthForgotPasswordRequested(email: email));
      return;
    }
    try {
      if (_step == _Step.code) {
        final token = await bloc.authRepository.verifyResetCode(
          email,
          _code.text,
        );
        if (!mounted) return;
        setState(() {
          _token = token;
          _code.clear();
          _step = _Step.password;
        });
      } else {
        await bloc.authRepository.confirmPasswordReset(
          email,
          _token!,
          _password.text,
        );
        if (!mounted) return;
        setState(() {
          _token = null;
          _password.clear();
          _confirmation.clear();
          _step = _Step.done;
        });
      }
    } catch (error) {
      if (mounted)
        setState(
          () => _error = error.toString().replaceFirst('Exception: ', ''),
        );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = switch (_step) {
      _Step.email => 'Forgot Password?',
      _Step.code => 'Verify your email',
      _Step.password => 'Choose a new password',
      _Step.done => 'Password updated',
    };
    return BlocListener<AuthBloc, AuthState>(
      listener: (context, state) {
        if (state is AuthResetCodeSent) {
          if (_step == _Step.code) {
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(
                content: Text('Check your email for the new code.'),
              ),
            );
          }
          setState(() {
            _code.clear();
            _busy = false;
            _step = _Step.code;
          });
        } else if (state is AuthFailure) {
          setState(() {
            _busy = false;
            _error = state.errorMessage;
          });
        }
      },
      child: Scaffold(
        appBar: AppBar(title: Text(title)),
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(28),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (_step == _Step.email) ...[
                    const Text(
                      'Enter your account email to request a verification code.',
                    ),
                    TextFormField(
                      key: const ValueKey('email'),
                      controller: _email,
                      enabled: !_busy,
                      decoration: const InputDecoration(labelText: 'Email:'),
                      keyboardType: TextInputType.emailAddress,
                      autofillHints: const [AutofillHints.email],
                    ),
                  ],
                  if (_step == _Step.code) ...[
                    Text(
                      'If there is an account for ${_email.text.trim()}, a six-digit code will arrive by email. It expires in 10 minutes.',
                    ),
                    TextFormField(
                      key: const ValueKey('otp'),
                      controller: _code,
                      enabled: !_busy,
                      maxLength: 6,
                      keyboardType: TextInputType.number,
                      autofillHints: const [AutofillHints.oneTimeCode],
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                      decoration: const InputDecoration(
                        labelText: 'Verification code',
                      ),
                    ),
                  ],
                  if (_step == _Step.password) ...[
                    TextFormField(
                      key: const ValueKey('password'),
                      controller: _password,
                      obscureText: true,
                      enabled: !_busy,
                      autofillHints: const [AutofillHints.newPassword],
                      decoration: const InputDecoration(
                        labelText: 'New password',
                      ),
                    ),
                    TextFormField(
                      controller: _confirmation,
                      obscureText: true,
                      enabled: !_busy,
                      decoration: const InputDecoration(
                        labelText: 'Confirm new password',
                      ),
                    ),
                  ],
                  if (_step == _Step.done)
                    const Text('You can now sign in with your new password.'),
                  if (_error != null)
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        _error!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  const SizedBox(height: 20),
                  PrimaryButton(
                    label: switch (_step) {
                      _Step.email => 'Send code',
                      _Step.code => 'Verify code',
                      _Step.password => 'Update password',
                      _Step.done =>
                        widget.initialEmail == null
                            ? 'Back to Sign In'
                            : 'Done',
                    },
                    isLoading: _busy,
                    onPressed: _step == _Step.done
                        ? () => Navigator.pop(context)
                        : () => _submit(),
                  ),
                  if (_step == _Step.code)
                    TextButton(
                      onPressed: _busy ? null : () => _submit(resend: true),
                      child: const Text('Resend code'),
                    ),
                  if (_step == _Step.code || _step == _Step.password)
                    TextButton(
                      onPressed: _busy ? null : _restart,
                      child: const Text('Start again'),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
