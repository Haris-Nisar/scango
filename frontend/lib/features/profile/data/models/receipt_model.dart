import 'package:equatable/equatable.dart';

String _money(double value) => 'Rs. ${value.toStringAsFixed(value == value.roundToDouble() ? 0 : 2)}';

class ReceiptLineItem extends Equatable {
  final String name;
  final int quantity;
  final double unitPrice;
  final double totalPrice;

  const ReceiptLineItem({
    required this.name,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
  });

  String get formattedUnitPrice => _money(unitPrice);
  String get formattedTotalPrice => _money(totalPrice);

  @override
  List<Object?> get props => [name, quantity, unitPrice, totalPrice];
}

class ReceiptModel extends Equatable {
  final String sessionId;
  final String storeName;
  final int itemsCount;
  final double subtotal;
  final double gst;
  final double totalAmount;
  final String paymentMethod;
  final String paymentStatus;
  final DateTime timestamp;
  final List<ReceiptLineItem> items;

  const ReceiptModel({
    required this.sessionId,
    this.storeName = 'Scan&Go - Sector F-7, Islamabad',
    required this.itemsCount,
    required this.subtotal,
    required this.gst,
    required this.totalAmount,
    required this.paymentMethod,
    this.paymentStatus = 'PAID',
    required this.timestamp,
    required this.items,
  });

  String get formattedSubtotal => _money(subtotal);
  String get formattedGst => _money(gst);
  String get formattedTotal => _money(totalAmount);

  String get formattedDate {
    final months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];
    final month = months[timestamp.month - 1];
    final hour = timestamp.hour % 12 == 0 ? 12 : timestamp.hour % 12;
    final period = timestamp.hour >= 12 ? 'PM' : 'AM';
    final minute = timestamp.minute.toString().padLeft(2, '0');
    return '${timestamp.day} $month ${timestamp.year}, $hour:$minute $period';
  }

  @override
  List<Object?> get props => [
        sessionId,
        storeName,
        itemsCount,
        subtotal,
        gst,
        totalAmount,
        paymentMethod,
        paymentStatus,
        timestamp,
        items,
      ];
}
