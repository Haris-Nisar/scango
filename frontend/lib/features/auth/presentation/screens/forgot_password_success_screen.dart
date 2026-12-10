import 'package:material_ui/material_ui.dart';

import '../../../../core/constants/app_colors.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../core/widgets/primary_button.dart';

/// Password Reset Instructions Sent Screen
/// UI Reference: reference/UI/customer/login-5.png
/// Spec Reference: docs/FRONTEND_SPEC.md Section 10
class ForgotPasswordSuccessScreen extends StatelessWidget {
  final String email;
  final bool sending;
  final VoidCallback onResend;
  final VoidCallback onChangeEmail;

  const ForgotPasswordSuccessScreen({
    super.key,
    required this.email,
    required this.sending,
    required this.onResend,
    required this.onChangeEmail,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.backgroundWhite,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(
              horizontal: AppDimensions.paddingLarge,
              vertical: AppDimensions.paddingMedium,
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Success Mail Icon
                Center(
                  child: Container(
                    width: 90,
                    height: 90,
                    decoration: BoxDecoration(
                      color: AppColors.success.withValues(alpha: 0.12),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.mark_email_read_outlined,
                      size: 50,
                      color: AppColors.success,
                    ),
                  ),
                ),
                const SizedBox(height: AppDimensions.space32),

                const Text(
                  'Check Your Email',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 26,
                    fontWeight: FontWeight.bold,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: AppDimensions.space12),

                Text(
                  'If there is an account for $email, you will receive a reset link. '
                  'Open it to choose a new password, then return here to sign in.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 14.5,
                    height: 1.5,
                    color: AppColors.textSecondary,
                  ),
                ),
                const SizedBox(height: AppDimensions.space16),

                const Text(
                  'Check your spam folder if the email does not arrive.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12.5,
                    color: AppColors.textTertiary,
                  ),
                ),
                const SizedBox(height: AppDimensions.space32),

                PrimaryButton(
                  label: 'Resend reset link',
                  isLoading: sending,
                  onPressed: onResend,
                ),
                TextButton(
                  onPressed: sending ? null : onChangeEmail,
                  child: const Text('Use a different email'),
                ),
                PrimaryButton(
                  label: 'Back to Sign In',
                  onPressed: () => Navigator.pop(context),
                ),
                const SizedBox(height: AppDimensions.space20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
