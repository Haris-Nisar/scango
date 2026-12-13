const authService = require('../services/auth.service');
const { validateRegisterProfileInput } = require('../utils/validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

function publicProfile({ uid, full_name, email, phone, role, created_at, is_active }) {
  return { uid, full_name, email, phone, role, created_at, is_active };
}

class AuthController {
  /**
   * @route   POST /api/v1/auth/register-profile
   * @desc    Initialize a customer profile in Firestore after Firebase Auth signup
   * @access  Public / Authenticated
   */
  async registerProfile(req, res, next) {
    try {
      const profileInput = { ...req.body, uid: req.user.uid };
      if (req.body?.uid && req.body.uid !== req.user.uid) {
        return errorResponse(res, 'Profile belongs to another user', 403, 'FORBIDDEN');
      }
      const validation = validateRegisterProfileInput(profileInput);
      if (!validation.isValid) {
        return errorResponse(
          res,
          'Validation failed for user registration profile',
          400,
          'VALIDATION_FAILED',
          validation.errors
        );
      }

      const { uid, full_name, email, phone, role } = profileInput;
      const result = await authService.registerUserProfile({
        uid,
        full_name,
        email,
        phone,
        role: role || 'CUSTOMER',
      });

      const statusCode = result.isNew ? 201 : 200;
      return successResponse(
        res,
        {
          message: result.isNew
            ? 'User profile successfully registered and initialized'
            : 'User profile already exists',
          profile: publicProfile(result.user),
        },
        statusCode
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/auth/login
   * @desc    Staff & Admin portal authentication with role check
   * @access  Public
   */
  async login(req, res, next) {
    try {
      const { email, password, role } = req.body || {};
      if (!email || !password) {
        return errorResponse(res, 'Email and password are required', 400, 'MISSING_CREDENTIALS');
      }

      const result = await authService.loginStaff({ email, password, requiredRole: role });
      return successResponse(res, result, 200);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode, error.code || 'AUTH_FAILED');
      }
      next(error);
    }
  }

  /**
   * @route   GET /api/v1/auth/profile/:uid
   * @desc    Retrieve user profile by UID
   * @access  Public / Authenticated
   */
  async getProfile(req, res, next) {
    try {
      const { uid } = req.params;
      if (!uid || uid.trim().length === 0) {
        return errorResponse(res, 'User UID parameter is required', 400, 'INVALID_PARAMETER');
      }

      if (req.user.uid !== uid) {
        return errorResponse(res, 'Profile belongs to another user', 403, 'FORBIDDEN');
      }
      const profile = await authService.getUserProfile(req.user.uid);
      if (!profile) {
        return errorResponse(
          res,
          `User profile with UID "${uid}" not found`,
          404,
          'USER_NOT_FOUND'
        );
      }

      return successResponse(res, { profile: publicProfile(profile) }, 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/auth/password-reset/request-otp
   * @desc    Generate & store 6-digit OTP for customer password recovery
   * @access  Public
   */
  async requestPasswordResetOtp(req, res, next) {
    try {
      const { email } = req.body || {};
      const result = await authService.requestPasswordResetOtp(email);
      return successResponse(res, result, 200);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode, error.code || 'OTP_REQUEST_FAILED');
      }
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/auth/password-reset/verify-otp
   * @desc    Verify 6-digit password recovery OTP and return short-lived reset token
   * @access  Public
   */
  async verifyPasswordResetOtp(req, res, next) {
    try {
      const { email, otp } = req.body || {};
      const result = await authService.verifyPasswordResetOtp({ email, otp });
      return successResponse(res, result, 200);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode, error.code || 'OTP_VERIFICATION_FAILED');
      }
      next(error);
    }
  }

  /**
   * @route   POST /api/v1/auth/password-reset/confirm
   * @desc    Confirm new password using verified reset token
   * @access  Public
   */
  async confirmPasswordReset(req, res, next) {
    try {
      const { email, reset_token, new_password } = req.body || {};
      const result = await authService.confirmPasswordReset({
        email,
        resetToken: reset_token,
        newPassword: new_password,
      });
      return successResponse(res, result, 200);
    } catch (error) {
      if (error.statusCode) {
        return errorResponse(res, error.message, error.statusCode, error.code || 'PASSWORD_RESET_FAILED');
      }
      next(error);
    }
  }
}

module.exports = new AuthController();
