/**
 * Master Shopping Session Lifecycle Status Enums
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & 14
 */

const SESSION_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PAID: 'PAID',
  EXIT_CLEARED: 'EXIT_CLEARED',
  CANCELLED: 'CANCELLED',
  ABANDONED: 'ABANDONED',
});

const ACTIVE_STATUSES = Object.freeze([
  SESSION_STATUS.ACTIVE,
  SESSION_STATUS.PENDING_PAYMENT,
]);

module.exports = {
  SESSION_STATUS,
  ACTIVE_STATUSES,
};
