import 'package:flutter/material.dart';
import '../constants/app_colors.dart';
import '../constants/app_dimensions.dart';

enum BadgeType {
  paid,
  pending,
  unpaid,
  streaming,
}

/// Status Badge Component for Sessions, Slips, and Guard Feed
/// Reference: docs/FRONTEND_SPEC.md Section 8.3
class StatusBadge extends StatelessWidget {
  final BadgeType type;
  final String? customText;

  const StatusBadge({
    super.key,
    required this.type,
    this.customText,
  });

  @override
  Widget build(BuildContext context) {
    Color bg;
    Color fg;
    String label;
    Widget? prefix;

    switch (type) {
      case BadgeType.paid:
        bg = AppColors.successLight;
        fg = AppColors.successGreen;
        label = customText ?? 'Paid';
        break;
      case BadgeType.pending:
        bg = AppColors.warningLight;
        fg = AppColors.warningAmber;
        label = customText ?? 'Pending';
        break;
      case BadgeType.unpaid:
        bg = AppColors.alertLight;
        fg = AppColors.alertRed;
        label = customText ?? 'Unpaid';
        break;
      case BadgeType.streaming:
        bg = const Color(0xFFE8F5E9);
        fg = const Color(0xFF1B5E20);
        label = customText ?? 'Streaming';
        prefix = Container(
          width: 7,
          height: 7,
          margin: const EdgeInsets.only(right: 6),
          decoration: const BoxDecoration(
            color: AppColors.streamingGreen,
            shape: BoxShape.circle,
          ),
        );
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppDimensions.space12,
        vertical: AppDimensions.space4,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppDimensions.radiusPill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (prefix != null) prefix,
          Text(
            label,
            style: TextStyle(
              color: fg,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
