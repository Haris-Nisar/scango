const authService = require('../services/auth.service');
const { validateRegisterProfileInput } = require('../utils/validator');
const { successResponse, errorResponse } = require('../utils/apiResponse');

class AuthController {
  /**
   * @route   POST /api/v1/auth/register-profile
   * @desc    Initialize a customer profile in Firestore after Firebase Auth signup
   * @access  Public / Authenticated
   */
  async registerProfile(req, res, next) {
    try {
      const validation = validateRegisterProfileInput(req.body);
      if (!validation.isValid) {
        return errorResponse(
          res,
          'Validation failed for user registration profile',
          400,
          'VALIDATION_FAILED',
          validation.errors
        );
      }

      const { uid, full_name, email, phone, role } = req.body;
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
          profile: result.user,
        },
        statusCode
      );
    } catch (error) {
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

      const profile = await authService.getUserProfile(uid.trim());
      if (!profile) {
        return errorResponse(
          res,
          `User profile with UID "${uid}" not found`,
          404,
          'USER_NOT_FOUND'
        );
      }

      return successResponse(res, { profile }, 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
