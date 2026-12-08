import 'package:equatable/equatable.dart';
import 'package:material_ui/material_ui.dart';

enum PaymentType { jazzCash, easyPaisa, card, cash }

class SavedPaymentMethod extends Equatable {
  final String id;
  final String title;
  final String subtitle;
  final PaymentType type;
  final bool isDefault;
  final IconData icon;

  const SavedPaymentMethod({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.type,
    this.isDefault = false,
    required this.icon,
  });

  @override
  List<Object?> get props => [id, title, subtitle, type, isDefault, icon];
}
