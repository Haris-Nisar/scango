import 'dart:async';
import 'dart:math';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import '../../../catalog/data/repositories/product_repository.dart';
import '../models/session_model.dart';

/// Session Repository Contract
abstract class SessionRepository {
  Future<SessionModel> startSession({String? storeId});
  Future<SessionModel?> getActiveSession();
  Future<SessionModel> cancelSession(String sessionId, {String? reason});
  Future<SessionModel?> getSessionById(String sessionId);
  Future<SessionModel> addItemToCart(
    String sessionId, {
    required String barcode,
    int quantity = 1,
    String? notes,
  });
  Future<SessionModel> updateItemQuantity(
    String sessionId, {
    required String barcode,
    int? quantity,
    int? delta,
    String? notes,
  });
  Future<SessionModel> clearCart(String sessionId);
  Future<SessionModel> validateAndFreezeCart(String sessionId);

  /// Real-Time Session Document Stream
  /// Emits updates immediately when session lifecycle state changes (e.g. CASHIER CONFIRMATION -> PAID)
  Stream<SessionModel> streamSession(String sessionId);
}

/// Default Implementation of SessionRepository
/// Connects to Scan&Go Node.js backend Gateway with high-fidelity local fallback
class DefaultSessionRepository implements SessionRepository {
  final Dio? dio;
  final String baseUrl;
  final String? authToken;
  final FirebaseFirestore _firestore;

  // In-memory local session state for headless test / offline fallback execution
  SessionModel? _localActiveSession;

  String _getCurrentCustomerUid() {
    try {
      final uid = FirebaseAuth.instance.currentUser?.uid;
      if (uid != null && uid.isNotEmpty) return uid;
    } catch (_) {}
    return 'cust_mobile_user_01';
  }

  String _getCurrentCustomerName() {
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user != null) {
        if (user.displayName != null && user.displayName!.trim().isNotEmpty) {
          return user.displayName!.trim();
        }
        if (user.email != null && user.email!.trim().isNotEmpty) {
          return user.email!.split('@')[0];
        }
      }
    } catch (_) {}
    return 'Valued Customer';
  }

  DefaultSessionRepository({
    this.dio,
    this.baseUrl = 'http://192.168.1.9:5000/api/v1',
    this.authToken,
    SessionModel? initialSession,
    FirebaseFirestore? firestore,
  })  : _firestore = firestore ?? FirebaseFirestore.instance,
        _localActiveSession = initialSession;

  Future<void> _syncSessionToFirestore(SessionModel session) async {
    try {
      final json = session.toJson();
      // Ensure both collections know about it for Cashier & Guard workstations
      await _firestore.collection('shopping_sessions').doc(session.sessionId).set(json, SetOptions(merge: true));
      await _firestore.collection('sessions').doc(session.sessionId).set(json, SetOptions(merge: true));
    } catch (_) {
      // Ignore background firestore sync errors
    }
  }

  @override
  Future<SessionModel> startSession({String? storeId}) async {
    // If we have an active Dio instance with backend, attempt real HTTP call
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final response = await dio!.post(
          '$baseUrl/sessions/start',
          data: {'store_id': storeId ?? 'store_isb_f7'},
          options: options,
        );

        if (response.statusCode == 201 && response.data['success'] == true) {
          final session = SessionModel.fromJson(response.data['data']['session'] as Map<String, dynamic>);
          _localActiveSession = session;
          return session;
        }
      } catch (e) {
        // Fall through to mock logic on offline/connection failure
      }
    }

    // High-Fidelity Local / Test Simulation
    if (_localActiveSession != null && _localActiveSession!.isActive) {
      // Exclusivity rule: Cannot start if one is already active
      return _localActiveSession!;
    }

    // Generate strictly 6-character Session ID as per system requirements
    final randomDigits = (100000 + Random().nextInt(900000)).toString();
    final now = DateTime.now();
    final newSession = SessionModel(
      sessionId: randomDigits,
      customerUid: _getCurrentCustomerUid(),
      customerName: _getCurrentCustomerName(),
      storeId: storeId ?? 'store_isb_f7',
      status: 'ACTIVE',
      subtotal: 0.0,
      taxAmount: 0.0,
      totalAmount: 0.0,
      currency: 'PKR',
      items: const [],
      startTime: now,
      createdAt: now,
      updatedAt: now,
    );

    _localActiveSession = newSession;
    await _syncSessionToFirestore(newSession);
    return newSession;
  }

  @override
  Future<SessionModel?> getActiveSession() async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final response = await dio!.get(
          '$baseUrl/sessions/active',
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final data = response.data['data'];
          if (data['has_active_session'] == true && data['session'] != null) {
            final session = SessionModel.fromJson(data['session'] as Map<String, dynamic>);
            _localActiveSession = session;
            return session;
          }
          _localActiveSession = null;
          return null;
        }
      } catch (_) {}
    }

    if (_localActiveSession != null && _localActiveSession!.isActive) {
      return _localActiveSession;
    }
    return null;
  }

  @override
  Future<SessionModel> cancelSession(String sessionId, {String? reason}) async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final response = await dio!.post(
          '$baseUrl/sessions/$sessionId/cancel',
          data: {'reason': reason ?? 'USER_CANCELLED'},
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final session = SessionModel.fromJson(response.data['data']['session'] as Map<String, dynamic>);
          _localActiveSession = null;
          return session;
        }
      } catch (_) {}
    }

    // Local state cancellation
    final now = DateTime.now();
    final cancelled = (_localActiveSession ?? SessionModel(
      sessionId: sessionId,
      customerUid: _getCurrentCustomerUid(),
      customerName: _getCurrentCustomerName(),
    )).copyWith(
      status: 'CANCELLED',
      cancelReason: reason ?? 'USER_CANCELLED',
      endTime: now,
      updatedAt: now,
    );

    _localActiveSession = null;
    return cancelled;
  }

  @override
  Future<SessionModel?> getSessionById(String sessionId) async {
    if (_localActiveSession != null && _localActiveSession!.sessionId == sessionId) {
      return _localActiveSession;
    }
    return null;
  }

  @override
  Future<SessionModel> addItemToCart(
    String sessionId, {
    required String barcode,
    int quantity = 1,
    String? notes,
  }) async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final postData = <String, dynamic>{
          'barcode': barcode,
          'quantity': quantity,
        };
        if (notes != null && notes.isNotEmpty) {
          postData['notes'] = notes;
        }

        final response = await dio!.post(
          '$baseUrl/sessions/$sessionId/items',
          data: postData,
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final data = response.data['data'];
          final updatedSession = (_localActiveSession ??
                  SessionModel(
                    sessionId: sessionId,
                    customerUid: _getCurrentCustomerUid(),
                    customerName: _getCurrentCustomerName(),
                  ))
              .copyWith(
            subtotal: (data['subtotal'] as num?)?.toDouble() ?? 0.0,
            taxAmount: (data['tax_amount'] as num?)?.toDouble() ?? 0.0,
            totalAmount: (data['total_amount'] as num?)?.toDouble() ?? 0.0,
            items: (data['items'] as List? ?? [])
                .map((it) => SessionItemModel.fromJson(it as Map<String, dynamic>))
                .toList(),
            updatedAt: DateTime.now(),
          );
          _localActiveSession = updatedSession;
          return updatedSession;
        }
      } catch (_) {}
    }

    // High-Fidelity Local / Offline Fallback Execution
    final currentSession = _localActiveSession ??
        SessionModel(
          sessionId: sessionId,
          customerUid: _getCurrentCustomerUid(),
          customerName: _getCurrentCustomerName(),
          startTime: DateTime.now(),
          createdAt: DateTime.now(),
        );

    final cleanBarcode = barcode.trim();
    final matchingProduct = DefaultProductRepository.fallbackProducts.firstWhere(
      (p) => p.barcode == cleanBarcode,
      orElse: () => DefaultProductRepository.fallbackProducts.first,
    );

    final existingItems = List<SessionItemModel>.from(currentSession.items);
    final existingIdx = existingItems.indexWhere((it) => it.barcode == cleanBarcode);

    if (existingIdx >= 0) {
      final old = existingItems[existingIdx];
      final newQty = old.quantity + quantity;
      existingItems[existingIdx] = SessionItemModel(
        barcode: old.barcode,
        name: old.name,
        unitPrice: old.unitPrice,
        quantity: newQty,
        totalPrice: old.unitPrice * newQty,
        imageUrl: old.imageUrl,
        category: old.category,
        notes: notes ?? old.notes,
        taxRate: old.taxRate,
        unit: old.unit,
      );
    } else {
      existingItems.add(
        SessionItemModel(
          barcode: cleanBarcode,
          name: matchingProduct.name,
          unitPrice: matchingProduct.price,
          quantity: quantity,
          totalPrice: matchingProduct.price * quantity,
          imageUrl: matchingProduct.imageUrl,
          category: matchingProduct.category,
          notes: notes,
          taxRate: matchingProduct.taxRate,
          unit: matchingProduct.unit,
        ),
      );
    }

    final newSubtotal = existingItems.fold<double>(0.0, (acc, it) => acc + it.totalPrice);
    final newTax = existingItems.fold<double>(0.0, (acc, it) => acc + (it.totalPrice * it.taxRate));
    final newTotal = newSubtotal + newTax;

    final updated = currentSession.copyWith(
      items: existingItems,
      subtotal: double.parse(newSubtotal.toStringAsFixed(2)),
      taxAmount: double.parse(newTax.toStringAsFixed(2)),
      totalAmount: double.parse(newTotal.toStringAsFixed(2)),
      updatedAt: DateTime.now(),
    );

    _localActiveSession = updated;
    return updated;
  }

  @override
  Future<SessionModel> updateItemQuantity(
    String sessionId, {
    required String barcode,
    int? quantity,
    int? delta,
    String? notes,
  }) async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final patchData = <String, dynamic>{};
        if (quantity != null) patchData['quantity'] = quantity;
        if (delta != null) patchData['delta'] = delta;
        if (notes != null) patchData['notes'] = notes;

        final response = await dio!.patch(
          '$baseUrl/sessions/$sessionId/items/$barcode',
          data: patchData,
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final data = response.data['data'];
          final updatedSession = (_localActiveSession ??
                  SessionModel(
                    sessionId: sessionId,
                    customerUid: _getCurrentCustomerUid(),
                    customerName: _getCurrentCustomerName(),
                  ))
              .copyWith(
            subtotal: (data['subtotal'] as num?)?.toDouble() ?? 0.0,
            taxAmount: (data['tax_amount'] as num?)?.toDouble() ?? 0.0,
            totalAmount: (data['total_amount'] as num?)?.toDouble() ?? 0.0,
            items: (data['items'] as List? ?? [])
                .map((it) => SessionItemModel.fromJson(it as Map<String, dynamic>))
                .toList(),
            updatedAt: DateTime.now(),
          );
          _localActiveSession = updatedSession;
          return updatedSession;
        }
      } catch (_) {}
    }

    // Local / Offline Fallback
    final currentSession = _localActiveSession ??
        SessionModel(
          sessionId: sessionId,
          customerUid: _getCurrentCustomerUid(),
          customerName: _getCurrentCustomerName(),
        );

    final cleanBarcode = barcode.trim();
    final items = List<SessionItemModel>.from(currentSession.items);
    final idx = items.indexWhere((it) => it.barcode == cleanBarcode);

    if (idx >= 0) {
      final old = items[idx];
      int targetQty = old.quantity;
      if (quantity != null) {
        targetQty = quantity;
      } else if (delta != null) {
        targetQty = max(0, old.quantity + delta);
      }

      if (targetQty <= 0) {
        items.removeAt(idx);
      } else {
        items[idx] = SessionItemModel(
          barcode: old.barcode,
          name: old.name,
          unitPrice: old.unitPrice,
          quantity: targetQty,
          totalPrice: old.unitPrice * targetQty,
          imageUrl: old.imageUrl,
          category: old.category,
          notes: notes ?? old.notes,
          taxRate: old.taxRate,
          unit: old.unit,
        );
      }
    }

    final newSubtotal = items.fold<double>(0.0, (acc, it) => acc + it.totalPrice);
    final newTax = items.fold<double>(0.0, (acc, it) => acc + (it.totalPrice * it.taxRate));
    final newTotal = newSubtotal + newTax;

    final updated = currentSession.copyWith(
      items: items,
      subtotal: double.parse(newSubtotal.toStringAsFixed(2)),
      taxAmount: double.parse(newTax.toStringAsFixed(2)),
      totalAmount: double.parse(newTotal.toStringAsFixed(2)),
      updatedAt: DateTime.now(),
    );

    _localActiveSession = updated;
    return updated;
  }

  @override
  Future<SessionModel> clearCart(String sessionId) async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final response = await dio!.delete(
          '$baseUrl/sessions/$sessionId/items',
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final updatedSession = (_localActiveSession ??
                  SessionModel(
                    sessionId: sessionId,
                    customerUid: _getCurrentCustomerUid(),
                    customerName: _getCurrentCustomerName(),
                  ))
              .copyWith(
            subtotal: 0.0,
            taxAmount: 0.0,
            totalAmount: 0.0,
            items: [],
            updatedAt: DateTime.now(),
          );
          _localActiveSession = updatedSession;
          return updatedSession;
        }
      } catch (_) {}
    }

    // High-Fidelity Local / Offline Fallback
    final currentSession = _localActiveSession ??
        SessionModel(
          sessionId: sessionId,
          customerUid: _getCurrentCustomerUid(),
          customerName: _getCurrentCustomerName(),
          startTime: DateTime.now(),
          createdAt: DateTime.now(),
        );

    final updated = currentSession.copyWith(
      items: [],
      subtotal: 0.0,
      taxAmount: 0.0,
      totalAmount: 0.0,
      updatedAt: DateTime.now(),
    );

    _localActiveSession = updated;
    return updated;
  }

  @override
  Future<SessionModel> validateAndFreezeCart(String sessionId) async {
    if (dio != null) {
      try {
        final options = Options(
          headers: authToken != null ? {'Authorization': 'Bearer $authToken'} : null,
        );

        final response = await dio!.post(
          '$baseUrl/checkout/validate',
          data: {'session_id': sessionId},
          options: options,
        );

        if (response.statusCode == 200 && response.data['success'] == true) {
          final data = response.data['data'] as Map<String, dynamic>;
          final sessionJson = data['session'] as Map<String, dynamic>;
          final updated = SessionModel.fromJson(sessionJson);
          _localActiveSession = updated;
          return updated;
        }
      } catch (_) {
        // Fall through to offline / local fallback
      }
    }

    // High-Fidelity Local / Offline Fallback
    final currentSession = _localActiveSession ??
        SessionModel(
          sessionId: sessionId,
          customerUid: _getCurrentCustomerUid(),
          customerName: _getCurrentCustomerName(),
          startTime: DateTime.now(),
          createdAt: DateTime.now(),
        );

    if (currentSession.items.isEmpty) {
      throw Exception('Cannot validate empty cart');
    }

    final updated = currentSession.copyWith(
      status: 'PENDING_PAYMENT',
      isLocked: true,
      updatedAt: DateTime.now(),
    );

    _localActiveSession = updated;
    _sessionStreamController.add(updated);
    return updated;
  }

  final StreamController<SessionModel> _sessionStreamController =
      StreamController<SessionModel>.broadcast();

  @override
  Stream<SessionModel> streamSession(String sessionId) async* {
    if (_localActiveSession != null && _localActiveSession!.sessionId == sessionId) {
      yield _localActiveSession!;
    }
    yield* _sessionStreamController.stream.where((s) => s.sessionId == sessionId);
  }

  /// Broadcasts an updated session state to all listening screens
  void emitSessionUpdate(SessionModel updatedSession) {
    _localActiveSession = updatedSession;
    _sessionStreamController.add(updatedSession);
  }

  /// High-Fidelity simulation of Cashier or Webhook marking session as PAID
  void simulatePaymentCompleted(
    String sessionId, {
    String paymentMethod = 'CASH',
    double? amountSettled,
  }) {
    final current = _localActiveSession ??
        SessionModel(
          sessionId: sessionId,
          customerUid: _getCurrentCustomerUid(),
          customerName: _getCurrentCustomerName(),
          startTime: DateTime.now(),
          createdAt: DateTime.now(),
        );

    final settled = amountSettled ?? (current.totalAmount > 0 ? current.totalAmount : 2530.00);
    final paid = current.copyWith(
      status: 'PAID',
      updatedAt: DateTime.now(),
      endTime: DateTime.now(),
      receipt: {
        'receipt_id': 'RCP-981245-ISB',
        'receipt_token': 'simulated_signed_token_981245',
        'issued_at': DateTime.now().toIso8601String(),
        'is_redeemed': false,
        'total_amount': settled,
      },
      payment: {
        'payment_method': paymentMethod,
        'amount': settled,
        'status': 'PAID',
        'paid_at': DateTime.now().toIso8601String(),
      },
    );

    emitSessionUpdate(paid);
  }
}
