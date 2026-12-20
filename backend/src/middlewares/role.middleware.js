/**
 * Role-Based Access Control (RBAC) Middleware: requireRole
 * Epic: EPIC-03 (SG-010)
 *
 * Verifies that the authenticated user in `req.user` possesses one of the required roles.
 * Must be mounted downstream of `verifyAuth`.
 */

const { errorResponse } = require('../utils/apiResponse');
const logger = require('../config/logger');
const { normalizeRole } = require('../utils/roles');

const VALID_ROLES = ['CUSTOMER', 'CASHIER', 'GATE_GUARD', 'ADMIN'];

/**
 * Middleware factory enforcing permitted user roles
 * @param {string|string[]} allowedRoles - Single role string or array of permitted role strings
 */
const requireRole = (allowedRoles, { strict = false } = {}) => {
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    // 1. Ensure user has been authenticated by verifyAuth
    if (!req.user || !req.user.role) {
      logger.warn('RBAC violation: requireRole invoked on unauthenticated request context');
      return errorResponse(
        res,
        'Authentication required before role verification.',
        401,
        'UNAUTHENTICATED'
      );
    }

    const userRole = normalizeRole(req.user.role);

    // 2. Check if user role matches one of the allowed roles (ADMIN has superuser access)
    // strict: workstation endpoints (cashier, gate) are for that role only; ADMIN is not a superuser there.
    if ((strict || userRole !== 'ADMIN') && !roles.includes(userRole)) {
      logger.warn(
        `Access denied for UID=${req.user.uid} with Role=${userRole}. Required one of: [${roles.join(', ')}]`
      );
      return errorResponse(
        res,
        `Access denied: Insufficient permissions. Required role: [${roles.join(', ')}], Current role: ${userRole}.`,
        403,
        'FORBIDDEN_INSUFFICIENT_PERMISSIONS'
      );
    }

    logger.debug(`RBAC authorization granted for UID=${req.user.uid} (Role: ${userRole})`);
    next();
  };
};

module.exports = {
  requireRole,
  VALID_ROLES,
};
