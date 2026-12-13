import 'dart:async';
import 'package:dio/dio.dart';
import '../../../../core/checkout_api.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user_model.dart';

/// Abstract Authentication Repository Contract
abstract class AuthRepository {
  Future<UserModel> loginWithEmailPassword({
    required String email,
    required String password,
    bool rememberMe = true,
  });

  Future<UserModel> registerWithEmailPassword({
    required String fullName,
    required String email,
    required String password,
    required String phone,
  });

  Future<void> requestResetCode(String email);
  Future<String> verifyResetCode(String email, String otp);
  Future<void> confirmPasswordReset(String email, String token, String password);

  Future<UserModel> signInWithGoogle();

  Future<void> logout();

  Future<UserModel?> getCurrentUser();
}

/// Firebase Auth & Local Storage Connected Authentication Repository Implementation
class DefaultAuthRepository implements AuthRepository {
  final FirebaseAuth _firebaseAuth;
  final FirebaseFirestore _firestore;
  final GoogleSignIn? googleSignIn;
  UserModel? _currentUser;

  DefaultAuthRepository({
    FirebaseAuth? firebaseAuth,
    FirebaseFirestore? firestore,
    this.googleSignIn,
  })  : _firebaseAuth = firebaseAuth ?? FirebaseAuth.instance,
        _firestore = firestore ?? FirebaseFirestore.instance;

  @override
  Future<UserModel> loginWithEmailPassword({
    required String email,
    required String password,
    bool rememberMe = true,
  }) async {
    final normalizedEmail = email.trim().toLowerCase();

    try {
      final credential = await _firebaseAuth.signInWithEmailAndPassword(
        email: normalizedEmail,
        password: password,
      );

      final user = credential.user;
      if (user == null) {
        throw Exception('Sign-in failed. Please try again.');
      }

      // Fetch user profile from Firestore or construct from User
      UserModel userModel;
      try {
        final doc = await _firestore.collection('users').doc(user.uid).get();
        if (doc.exists && doc.data() != null) {
          userModel = UserModel.fromJson(doc.data()!);
        } else {
          userModel = UserModel(
            uid: user.uid,
            fullName: user.displayName ?? normalizedEmail.split('@')[0],
            email: normalizedEmail,
            phone: user.phoneNumber,
            role: 'CUSTOMER',
          );
          await _firestore.collection('users').doc(user.uid).set(userModel.toJson(), SetOptions(merge: true));
        }
      } catch (_) {
        userModel = UserModel(
          uid: user.uid,
          fullName: user.displayName ?? normalizedEmail.split('@')[0],
          email: normalizedEmail,
          phone: user.phoneNumber,
          role: 'CUSTOMER',
        );
      }

      _currentUser = userModel;
      await _setRememberMe(rememberMe);
      if (rememberMe) {
        await _persistUserLocally(userModel);
      } else {
        await _clearLocalUser();
      }
      return userModel;
    } catch (e) {
      if (e is FirebaseAuthException) {
        if (e.code == 'user-not-found') {
          throw Exception('No account found with this email. Please sign up.');
        } else if (e.code == 'wrong-password' || e.code == 'invalid-credential') {
          throw Exception('Incorrect password. Please try again.');
        } else if (e.code == 'invalid-email') {
          throw Exception('Invalid email address format.');
        }
        throw Exception(e.message ?? 'Authentication error');
      }
      throw Exception(e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Future<UserModel> registerWithEmailPassword({
    required String fullName,
    required String email,
    required String password,
    required String phone,
  }) async {
    final normalizedEmail = email.trim().toLowerCase();

    try {
      final credential = await _firebaseAuth.createUserWithEmailAndPassword(
        email: normalizedEmail,
        password: password,
      );

      final user = credential.user;
      if (user == null) {
        throw Exception('Account creation failed.');
      }

      await user.updateDisplayName(fullName.trim());

      final newUser = UserModel(
        uid: user.uid,
        fullName: fullName.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        role: 'CUSTOMER',
      );

      try {
        await _firestore.collection('users').doc(user.uid).set(newUser.toJson(), SetOptions(merge: true));
      } catch (_) {}

      _currentUser = newUser;
      await _setRememberMe(true);
      await _persistUserLocally(newUser);
      return newUser;
    } catch (e) {
      if (e is FirebaseAuthException) {
        if (e.code == 'email-already-in-use') {
          throw Exception('An account with this email already exists.');
        } else if (e.code == 'weak-password') {
          throw Exception('The password is too weak. Please use at least 6 characters.');
        }
        throw Exception(e.message ?? 'Registration error');
      }
      throw Exception(e.toString().replaceFirst('Exception: ', ''));
    }
  }

  final Dio _recovery = Dio(BaseOptions(
    connectTimeout: const Duration(seconds: 15),
    receiveTimeout: const Duration(seconds: 90),
  ));

  Future<Map<String, dynamic>> _reset(String action, Map<String, String> data) async {
    final base = CheckoutApi.defaultBaseUrl;
    if (base.isEmpty) throw Exception('The store server has not been configured.');
    try {
      final result = await _recovery.post<Map<String, dynamic>>(
        '$base/auth/password-reset/$action', data: data,
      );
      return result.data!['data'] as Map<String, dynamic>;
    } on DioException catch (error) {
      final body = error.response?.data;
      final detail = body is Map ? body['error'] : null;
      final message = detail is Map ? detail['message'] : null;
      throw Exception(message is String ? message : 'Could not contact the store. Please try again.');
    }
  }

  @override
  Future<void> requestResetCode(String email) async {
    await _reset('request-otp', {'email': email});
  }

  @override
  Future<String> verifyResetCode(String email, String otp) async {
    final result = await _reset('verify-otp', {'email': email, 'otp': otp});
    return result['reset_token'] as String;
  }

  @override
  Future<void> confirmPasswordReset(String email, String token, String password) async {
    await _reset('confirm', {'email': email, 'reset_token': token, 'new_password': password});
  }

  @override
  Future<UserModel> signInWithGoogle() async {
    if (googleSignIn != null) {
      try {
        final account = await googleSignIn!.signIn();
        if (account == null) {
          throw Exception('Google sign-in was canceled.');
        }
        final auth = await account.authentication;
        final credential = GoogleAuthProvider.credential(
          accessToken: auth.accessToken,
          idToken: auth.idToken,
        );
        final userCredential = await _firebaseAuth.signInWithCredential(credential);
        final user = userCredential.user;
        if (user == null) {
          throw Exception('Google sign-in did not return a Firebase user.');
        }

        final userModel = UserModel(
          uid: user.uid,
          fullName: account.displayName ?? 'Google User',
          email: account.email,
          role: 'CUSTOMER',
        );

        _currentUser = userModel;
        await _setRememberMe(true);
        await _persistUserLocally(userModel);
        return userModel;
      } catch (e) {
        throw Exception('Failed to sign in with Google: $e');
      }
    }

    throw Exception('Google sign-in is not available on this device.');
  }

  @override
  Future<void> logout() async {
    try {
      await _firebaseAuth.signOut();
    } catch (_) {}
    _currentUser = null;
    await _clearLocalUser();
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_rememberMeKey);
    } catch (_) {}
  }

  /// Restores the signed-in user at app start.
  ///
  /// Firebase Auth is the source of truth: the SharedPreferences cache is only
  /// used for the display name/role when it belongs to the same Firebase user.
  /// If the user signed in with "Remember Me" unchecked, the session is not
  /// restored on the next launch: Firebase is signed out and the cache cleared.
  @override
  Future<UserModel?> getCurrentUser() async {
    if (_currentUser != null) return _currentUser;

    User? firebaseUser = _firebaseAuth.currentUser;
    if (firebaseUser == null) {
      try {
        firebaseUser = await _firebaseAuth
            .authStateChanges()
            .first
            .timeout(const Duration(seconds: 3));
      } catch (_) {
        firebaseUser = null;
      }
    }

    SharedPreferences? prefs;
    try {
      prefs = await SharedPreferences.getInstance();
    } catch (_) {}

    if (firebaseUser == null) {
      await _clearLocalUser();
      return null;
    }

    final cachedUid = prefs?.getString('scango_user_uid');
    // Older installs have no flag: a cached profile meant the user chose to be remembered.
    final remember = prefs?.getBool(_rememberMeKey) ??
        (cachedUid != null && cachedUid.isNotEmpty);
    if (!remember) {
      try {
        await _firebaseAuth.signOut();
      } catch (_) {}
      await _clearLocalUser();
      return null;
    }

    if (cachedUid == firebaseUser.uid) {
      _currentUser = UserModel(
        uid: firebaseUser.uid,
        fullName: prefs?.getString('scango_user_name') ??
            firebaseUser.displayName ?? 'Customer',
        email: firebaseUser.email ?? prefs?.getString('scango_user_email') ?? '',
        phone: firebaseUser.phoneNumber,
        role: prefs?.getString('scango_user_role') ?? 'CUSTOMER',
      );
      return _currentUser;
    }

    _currentUser = UserModel(
      uid: firebaseUser.uid,
      fullName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Customer',
      email: firebaseUser.email ?? '',
      phone: firebaseUser.phoneNumber,
      role: 'CUSTOMER',
    );
    await _persistUserLocally(_currentUser!);
    return _currentUser;
  }

  static const _rememberMeKey = 'scango_remember_me';

  Future<void> _setRememberMe(bool value) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_rememberMeKey, value);
    } catch (_) {}
  }

  Future<void> _clearLocalUser() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('scango_user_uid');
      await prefs.remove('scango_user_email');
      await prefs.remove('scango_user_name');
      await prefs.remove('scango_user_role');
    } catch (_) {}
  }

  Future<void> _persistUserLocally(UserModel user) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('scango_user_uid', user.uid);
      await prefs.setString('scango_user_email', user.email);
      await prefs.setString('scango_user_name', user.fullName);
      await prefs.setString('scango_user_role', user.role);
    } catch (_) {}
  }
}
