import 'package:equatable/equatable.dart';
import 'package:material_ui/material_ui.dart';
import '../../../../core/constants/app_colors.dart';

/// Supported retail payment channels for Scan&Go Pakistan
enum PaymentChannel {
  savedJazzCash,
  creditDebitCard,
  easyPaisa,
  hblBank,
  cashAtCounter,
}

/// Domain model for selectable payment channels in Screen CUST-16
class PaymentMethodOption extends Equatable {
  final PaymentChannel channel;
  final String title;
  final String subtitle;
  final IconData icon;
  final bool isSaved;
  final String? accountReference;
  final Color iconColor;
  final String? badgeText;

  const PaymentMethodOption({
    required this.channel,
    required this.title,
    required this.subtitle,
    required this.icon,
    this.isSaved = false,
    this.accountReference,
    this.iconColor = AppColors.primaryNavy,
    this.badgeText,
  });

  @override
  List<Object?> get props => [
        channel,
        title,
        subtitle,
        icon,
        isSaved,
        accountReference,
        iconColor,
        badgeText,
      ];

  /// Standard catalog of Pakistani payment channels
  static List<PaymentMethodOption> get defaultOptions => const [
        PaymentMethodOption(
          channel: PaymentChannel.savedJazzCash,
          title: 'JazzCash Mobile Account',
          subtitle: '0322 •••• 141 (Default Wallet)',
          icon: Icons.account_balance_wallet_rounded,
          isSaved: true,
          accountReference: '03221234141',
          iconColor: Color(0xFFD32F2F),
          badgeText: 'SAVED',
        ),
        PaymentMethodOption(
          channel: PaymentChannel.creditDebitCard,
          title: 'Credit or Debit Card',
          subtitle: 'Visa, Mastercard, PayPak',
          icon: Icons.credit_card_rounded,
          iconColor: AppColors.primaryNavy,
        ),
        PaymentMethodOption(
          channel: PaymentChannel.easyPaisa,
          title: 'EasyPaisa Mobile Account',
          subtitle: '0345 •••• 889 (Direct Debit OTP)',
          icon: Icons.phone_android_rounded,
          iconColor: Color(0xFF00A859),
        ),
        PaymentMethodOption(
          channel: PaymentChannel.hblBank,
          title: 'HBL / 1Link Direct Pay',
          subtitle: 'Direct bank account transfer',
          icon: Icons.account_balance_rounded,
          iconColor: Color(0xFF00695C),
        ),
        PaymentMethodOption(
          channel: PaymentChannel.cashAtCounter,
          title: 'Cash at Counter',
          subtitle: 'Generate Cash OTP & pay at Cashier Kiosk',
          icon: Icons.point_of_sale_rounded,
          iconColor: Color(0xFFF57C00),
          badgeText: 'COUNTER',
        ),
      ];
}
