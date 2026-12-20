/**
 * Firebase ID Token Verification Middleware (verifyAuth)
 * Epic: EPIC-03 (SG-009)
 *
 * Validates incoming `Authorization: Bearer <token>` against Firebase Admin SDK
 * and attaches authenticated `req.user` payload to the request context.
 */

const { normalizeRole } = require('../utils/roles');
const { auth } = require('../config/firebase');
const { errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');

const verifyAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Check if Authorization header is present
    if (!authHeader) {
      return errorResponse(
        res,
        'Authentication token required. Please include Authorization header.',
        401,
        'AUTH_TOKEN_MISSING'
      );
    }

    // 2. Validate format: "Bearer <token>"
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1].trim()) {
      return errorResponse(
        res,
        'Malformed Authorization header. Format must be "Bearer <token>".',
        401,
        'AUTH_TOKEN_MALFORMED'
      );
    }

    const token = parts[1].trim();

    // 3. Verify token with Firebase Admin Auth (local JWT check for low latency)
    const decodedToken = await auth.verifyIdToken(token);

    // 4. Attach authenticated user details to request
    req.user = {
      uid: decodedToken.uid || decodedToken.user_id,
      email: decodedToken.email,
      ...decodedToken,
      role: normalizeRole(decodedToken.role) || 'CUSTOMER',
    };

    logger.debug(`User authenticated via token: UID=${req.user.uid}, Role=${req.user.role}`);
    next();
  } catch (error) {
    logger.warn(`Token verification failed: ${error.message}`);

    if (['app/network-error', 'app/network-timeout', 'app/invalid-credential',
         'auth/internal-error', 'auth/insufficient-permission', 'EACCES', 'ENOTFOUND',
         'ECONNRESET', 'ETIMEDOUT'].includes(error.code)) {
      return errorResponse(res, 'The server could not verify your sign-in. Please try again later.',
        503, 'AUTH_VERIFICATION_UNAVAILABLE');
    }

    if (error.code === 'auth/id-token-expired') {
      return errorResponse(
        res,
        'Authentication token has expired. Please refresh your session.',
        401,
        'AUTH_TOKEN_EXPIRED'
      );
    }

    return errorResponse(
      res,
      'Invalid or unauthorized authentication token.',
      401,
      'AUTH_TOKEN_INVALID'
    );
  }
};

module.exports = {
  verifyAuth,
};
