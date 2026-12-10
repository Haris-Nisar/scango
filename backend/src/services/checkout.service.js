const { cartTotals } = require('../utils/cartTotals');
/**
 * Checkout Service (EPIC-09 / SG-028)
 *
 * Implements authoritative server-side cart freeze, stock verification,
 * item-price validation, session locking (BR-03), and audit logging.
 */

const { db } = require('../config/firebase');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const productService = require('./product.service');
const sessionService = require('./session.service');
const logger = require('../config/logger');

class CheckoutService {
  /**
   * Validate all cart items against live catalog, verify stock,
   * recalculate authoritative totals, freeze cart prices, and transition
   * session status to PENDING_PAYMENT (BR-03 Cart Immutability).
   *
   * @param {Object} params
   * @param {string} params.sessionId - Shopping session ID
   * @param {string} params.customerUid - Authenticated customer UID
   * @param {string} params.role - Authenticated user role
   * @returns {Promise<Object>} Frozen checkout validation payload
   */
  async validateAndFreezeCart({ sessionId, customerUid, role }) {
    if (!sessionId || String(sessionId).trim() === '') {
      const err = new Error('Session ID is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    const cleanSessionId = String(sessionId).trim();

    // 1. Fetch Session Record
    const session = await sessionService.getSessionById(cleanSessionId);
    if (!session) {
      const err = new Error(`No shopping session found matching ID "${cleanSessionId}".`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    // 2. Ownership Verification
    if (role === 'CUSTOMER' && session.customer_uid !== customerUid) {
      const err = new Error("Access forbidden: You cannot checkout another customer's shopping session.");
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }

    // 3. Session Lifecycle State Checks
    if (session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED) {
      const err = new Error(`Cannot checkout: Shopping session is already ${session.status}.`);
      err.code = 'INVALID_SESSION_STATE';
      err.status = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.CANCELLED || session.status === SESSION_STATUS.ABANDONED) {
      const err = new Error(`Cannot checkout: Shopping session is ${session.status}.`);
      err.code = 'INVALID_SESSION_STATE';
      err.status = 400;
      throw err;
    }

    // If session is already PENDING_PAYMENT and locked, return current frozen state idempotently
    if (session.status === SESSION_STATUS.PENDING_PAYMENT && session.is_locked === true) {
      logger.info(`Session [${cleanSessionId}] already frozen in PENDING_PAYMENT. Returning existing checkout contract.`);
      const currentItems = Array.isArray(session.items) ? session.items : [];
      const fallback = cartTotals(currentItems);
      return {
        session_id: cleanSessionId,
        status: SESSION_STATUS.PENDING_PAYMENT,
        is_locked: true,
        frozen_at: session.frozen_at || session.updated_at,
        items_count: currentItems.reduce((acc, it) => acc + (it.quantity || 1), 0),
        subtotal: session.subtotal ?? fallback.subtotal,
        tax_amount: session.tax_amount ?? session.tax ?? fallback.tax_amount,
        total_amount: session.total_amount ?? fallback.total_amount,
        items: currentItems,
        payment_pathways: ['ONLINE_GATEWAY', 'CASH_COUNTER'],
      };
    }

    if (session.status !== SESSION_STATUS.ACTIVE) {
      const err = new Error(`Cannot checkout: Shopping session is in status "${session.status}".`);
      err.code = 'INVALID_SESSION_STATE';
      err.status = 400;
      throw err;
    }

    // 4. Cart Non-Empty Check
    const items = Array.isArray(session.items) ? [...session.items] : [];
    if (items.length === 0) {
      const err = new Error('Cannot initiate checkout on an empty shopping cart. Scan at least one product.');
      err.code = 'CART_EMPTY';
      err.status = 400;
      throw err;
    }

    // 5. Stock Re-verification & Authoritative Price Refresh (BR-02 / FR-PAYMENT-001)
    const refreshedItems = [];
    const rates = new Map();
    for (const item of items) {
      const cleanBarcode = String(item.barcode).trim();
      const product = await productService.getProductByBarcode(cleanBarcode, rates);

      if (!product) {
        const err = new Error(`Product with barcode "${cleanBarcode}" (${item.name}) no longer exists in store catalog.`);
        err.code = 'PRODUCT_NOT_FOUND';
        err.status = 404;
        throw err;
      }

      if (product.isInactive === true || product.is_active === false) {
        const err = new Error(`Product "${product.name}" (${cleanBarcode}) is discontinued or inactive.`);
        err.code = 'PRODUCT_INACTIVE';
        err.status = 400;
        throw err;
      }

      const availableStock = typeof product.stock_quantity === 'number' ? product.stock_quantity : 999;
      if (item.quantity > availableStock) {
        const err = new Error(
          `Insufficient stock for "${product.name}". Requested ${item.quantity} units, but only ${availableStock} available.`
        );
        err.code = 'INSUFFICIENT_STOCK';
        err.status = 400;
        err.details = {
          barcode: cleanBarcode,
          product_name: product.name,
          requested_quantity: item.quantity,
          available_stock: availableStock,
        };
        throw err;
      }

      const authoritativeUnitPrice = Math.round(Number(product.price ?? product.unit_price ?? item.unit_price) * 100) / 100;
      const lineTotal = Math.round(authoritativeUnitPrice * item.quantity * 100) / 100;

      refreshedItems.push({
        ...item,
        unit_price: authoritativeUnitPrice,
        line_total: lineTotal,
        total_price: lineTotal,
        tax_rate: product.tax_rate ?? 0,
        category: product.category || item.category || 'General',
        unit: product.unit || item.unit || 'piece',
      });
    }

    // 6. Recalculate Grand Totals
    const totals = cartTotals(refreshedItems);

    const now = new Date().toISOString();

    // 7. Freeze Cart and Lock Session Document in Firestore (BR-03)
    const updatePayload = {
      status: SESSION_STATUS.PENDING_PAYMENT,
      is_locked: true,
      frozen_at: now,
      items: refreshedItems,
      ...totals,
      updated_at: now,
    };

    const ref = db.collection('shopping_sessions').doc(cleanSessionId);
    await db.runTransaction(async tx => {
      const latest = (await tx.get(ref)).data();
      if (latest?.status !== SESSION_STATUS.ACTIVE || latest.is_locked ||
          JSON.stringify(latest.items) !== JSON.stringify(session.items)) {
        throw Object.assign(new Error('Cart changed during checkout. Review it and try again.'),
          { code: 'CART_CHANGED', statusCode: 409 });
      }
      tx.update(ref, updatePayload);
    });

    // 8. Security & Audit Logging
    try {
      await db.collection('audit_logs').add({
        event_type: 'CHECKOUT_INIT',
        session_id: cleanSessionId,
        customer_uid: customerUid,
        items_count: refreshedItems.reduce((acc, it) => acc + it.quantity, 0),
        ...totals,
        timestamp: now,
        created_at: now,
      });
    } catch (auditErr) {
      logger.error(`Failed to record CHECKOUT_INIT audit log: ${auditErr.message}`);
    }

    logger.info(
      `Cart frozen & locked for checkout [${cleanSessionId}]: Total PKR ${totals.total_amount}`
    );

    return {
      session_id: cleanSessionId,
      status: SESSION_STATUS.PENDING_PAYMENT,
      is_locked: true,
      frozen_at: now,
      items_count: refreshedItems.reduce((acc, it) => acc + it.quantity, 0),
      ...totals,
      items: refreshedItems,
      payment_pathways: ['ONLINE_GATEWAY', 'CASH_COUNTER'],
    };
  }
}

module.exports = new CheckoutService();
