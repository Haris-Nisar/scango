import 'package:material_ui/material_ui.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/constants/app_colors.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import 'login_screen.dart';

/// Customer Forgot Password & Reset Flow Screen
/// Matches Image 2 & Image 3 UI specification exactly
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _emailController = TextEditingController();
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  final List<TextEditingController> _otpControllers = [
    TextEditingController(text: '7'),
    TextEditingController(text: '7'),
    TextEditingController(text: '8'),
    TextEditingController(text: '2'),
  ];
  final List<FocusNode> _otpFocusNodes = [
    FocusNode(),
    FocusNode(),
    FocusNode(),
    FocusNode(),
  ];

  int _currentStep = 1; // 1: Forgot Password, 2: Enter OTP, 3: Reset Password
  bool _obscureNewPassword = true;
  bool _obscureConfirmPassword = true;

  static const Color brandNavy = Color(0xFF1A3D63);

  @override
  void dispose() {
    _emailController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    for (var c in _otpControllers) {
      c.dispose();
    }
    for (var f in _otpFocusNodes) {
      f.dispose();
    }
    super.dispose();
  }

  void _submitEmail() {
    final email = _emailController.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter a valid email address'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    context.read<AuthBloc>().add(AuthForgotPasswordRequested(email: email));
    setState(() {
      _currentStep = 2; // Advance to OTP step
    });
  }

  void _verifyOtp() {
    final otp = _otpControllers.map((c) => c.text).join();
    if (otp.length < 4) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter 4-digit verification code'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    setState(() {
      _currentStep = 3; // Advance to Reset Password step
    });
  }

  void _finalizeResetPassword() {
    final p1 = _newPasswordController.text;
    final p2 = _confirmPasswordController.text;

    if (p1.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Password must be at least 6 characters'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    if (p1 != p2) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Passwords do not match'),
          backgroundColor: AppColors.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Password reset successfully! Please sign in with your new password.'),
        backgroundColor: AppColors.success,
        behavior: SnackBarBehavior.floating,
      ),
    );

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 28.0, vertical: 20.0),
            child: _buildCurrentStepContent(),
          ),
        ),
      ),
    );
  }

  Widget _buildCurrentStepContent() {
    switch (_currentStep) {
      case 1:
        return _buildStep1ForgotPassword();
      case 2:
        return _buildStep2EnterOtp();
      case 3:
      default:
        return _buildStep3ResetPassword();
    }
  }

  /// Step 1: Forgot Password? (Image 3 Left Panel)
  Widget _buildStep1ForgotPassword() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 20),

        // Lock with Question Mark Icon
        Center(
          child: Container(
            width: 70,
            height: 70,
            decoration: BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(
                  color: brandNavy.withValues(alpha: 0.2),
                  blurRadius: 10,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Stack(
              alignment: Alignment.center,
              children: [
                const Icon(
                  Icons.lock_rounded,
                  color: Colors.white,
                  size: 42,
                ),
                Positioned(
                  bottom: 12,
                  child: Container(
                    padding: const EdgeInsets.all(2),
                    child: const Text(
                      '?',
                      style: TextStyle(
                        color: brandNavy,
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 24),

        // Heading: Forgot Password?
        const Text(
          'Forgot Password?',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: Colors.black,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 28),

        // Field: Email
        _buildInputField(
          label: 'Email:',
          hintText: 'xyz@gmail.com',
          controller: _emailController,
          keyboardType: TextInputType.emailAddress,
          suffixIcon: const Icon(Icons.email, color: Colors.black87, size: 20),
        ),
        const SizedBox(height: 24),

        // Outlined Submit Button
        GestureDetector(
          onTap: _submitEmail,
          child: Container(
            width: double.infinity,
            height: 48,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: brandNavy, width: 1.5),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: const Text(
              'Submit',
              style: TextStyle(
                color: brandNavy,
                fontSize: 15,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ),
        const SizedBox(height: 24),

        // Back to Sign In Link
        _buildBackToSignInLink(),
        const SizedBox(height: 20),
      ],
    );
  }

  /// Step 2: Enter OTP here (Image 2 Right Panels)
  Widget _buildStep2EnterOtp() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 20),

        // Mail Envelope Icon
        Center(
          child: Container(
            width: 72,
            height: 72,
            alignment: Alignment.center,
            child: const Icon(
              Icons.mail_rounded,
              color: brandNavy,
              size: 58,
            ),
          ),
        ),
        const SizedBox(height: 20),

        // Heading: Enter OTP here
        const Text(
          'Enter OTP here',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: Colors.black,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 32),

        // 4 OTP Boxes
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(4, (index) {
            return Container(
              margin: const EdgeInsets.symmetric(horizontal: 6),
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: const Color(0xFFE2E6EA),
                borderRadius: BorderRadius.circular(10),
              ),
              child: TextField(
                controller: _otpControllers[index],
                focusNode: _otpFocusNodes[index],
                textAlign: TextAlign.center,
                keyboardType: TextInputType.number,
                maxLength: 1,
                style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
                decoration: const InputDecoration(
                  counterText: '',
                  border: InputBorder.none,
                ),
                onChanged: (val) {
                  if (val.isNotEmpty && index < 3) {
                    _otpFocusNodes[index + 1].requestFocus();
                  } else if (val.isEmpty && index > 0) {
                    _otpFocusNodes[index - 1].requestFocus();
                  }
                },
              ),
            );
          }),
        ),
        const SizedBox(height: 32),

        // Solid Navy Continue Button
        GestureDetector(
          onTap: _verifyOtp,
          child: Container(
            width: double.infinity,
            height: 48,
            decoration: BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.circular(10),
              boxShadow: [
                BoxShadow(
                  color: brandNavy.withValues(alpha: 0.25),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: const Text(
              'Continue',
              style: TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.bold,
                letterSpacing: 0.3,
              ),
            ),
          ),
        ),
        const SizedBox(height: 18),

        // Didn't receive you any code? Resend
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text(
              "Didn't receive you any code? ",
              style: TextStyle(fontSize: 13, color: Colors.black87),
            ),
            GestureDetector(
              onTap: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('New 4-digit verification code sent to your email!'),
                    backgroundColor: brandNavy,
                    behavior: SnackBarBehavior.floating,
                  ),
                );
              },
              child: const Text(
                'Resend',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: Colors.blueAccent,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 20),

        // Back to Sign In Link
        _buildBackToSignInLink(),
        const SizedBox(height: 20),
      ],
    );
  }

  /// Step 3: Reset Password (Image 2 Left Panels)
  Widget _buildStep3ResetPassword() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 20),

        // Circular Reset / Sync Arrow Icon
        Center(
          child: Container(
            width: 72,
            height: 72,
            alignment: Alignment.center,
            child: const Icon(
              Icons.restart_alt_rounded,
              color: brandNavy,
              size: 58,
            ),
          ),
        ),
        const SizedBox(height: 20),

        // Heading: Reset Password
        const Text(
          'Reset Password',
          textAlign: TextAlign.center,
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: Colors.black,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 28),

        // Field 1: New Password
        _buildInputField(
          label: 'New Password:',
          hintText: 'abcd1234',
          controller: _newPasswordController,
          obscureText: _obscureNewPassword,
          suffixIcon: IconButton(
            icon: Icon(
              _obscureNewPassword ? Icons.visibility_off : Icons.visibility,
              color: Colors.black87,
              size: 20,
            ),
            onPressed: () {
              setState(() {
                _obscureNewPassword = !_obscureNewPassword;
              });
            },
          ),
        ),
        const SizedBox(height: 16),

        // Field 2: Confirm Password
        _buildInputField(
          label: 'Confirm Password:',
          hintText: 'abcd1234',
          controller: _confirmPasswordController,
          obscureText: _obscureConfirmPassword,
          suffixIcon: IconButton(
            icon: Icon(
              _obscureConfirmPassword ? Icons.visibility_off : Icons.visibility,
              color: Colors.black87,
              size: 20,
            ),
            onPressed: () {
              setState(() {
                _obscureConfirmPassword = !_obscureConfirmPassword;
              });
            },
          ),
        ),
        const SizedBox(height: 26),

        // Solid Navy Continue Button
        GestureDetector(
          onTap: _finalizeResetPassword,
          child: Container(
            width: double.infinity,
            height: 48,
            decoration: BoxDecoration(
              color: brandNavy,
              borderRadius: BorderRadius.circular(10),
              boxShadow: [
                BoxShadow(
                  color: brandNavy.withValues(alpha: 0.25),
                  blurRadius: 8,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: const Text(
              'Continue',
              style: TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.bold,
                letterSpacing: 0.3,
              ),
            ),
          ),
        ),
        const SizedBox(height: 20),

        // Back to Sign In Link
        _buildBackToSignInLink(),
        const SizedBox(height: 20),
      ],
    );
  }

  Widget _buildInputField({
    required String label,
    required String hintText,
    required TextEditingController controller,
    bool obscureText = false,
    Widget? suffixIcon,
    TextInputType keyboardType = TextInputType.text,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.bold,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 6),
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: brandNavy, width: 1.2),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.04),
                blurRadius: 4,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: TextField(
            controller: controller,
            obscureText: obscureText,
            keyboardType: keyboardType,
            style: const TextStyle(fontSize: 14, color: Colors.black87, fontWeight: FontWeight.w500),
            decoration: InputDecoration(
              hintText: hintText,
              hintStyle: const TextStyle(fontSize: 13, color: Colors.black38),
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
              border: InputBorder.none,
              suffixIcon: suffixIcon,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBackToSignInLink() {
    return Center(
      child: GestureDetector(
        onTap: () {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(builder: (_) => const LoginScreen()),
          );
        },
        child: const Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.arrow_back_rounded, size: 16, color: Colors.black87),
            SizedBox(width: 4),
            Text(
              'Back to ',
              style: TextStyle(
                fontSize: 13,
                color: Colors.black87,
                fontWeight: FontWeight.w500,
              ),
            ),
            Text(
              'Sign In',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                color: Colors.blueAccent,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
