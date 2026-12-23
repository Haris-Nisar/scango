const { cartTotals } = require('../utils/cartTotals');
/**
 * Shopping Session Domain Service
 * Manages retail shopping session initiation, exclusivity validation, and lifecycle state.
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 12.3 & docs/PRD.md Section 7
 */

const { randomInt } = require('node:crypto');
const { db } = require('../config/firebase');
const logger = require('../config/logger');
const { SESSION_STATUS, ACTIVE_STATUSES, SESSION_IDLE_MINUTES } = require('../constants/sessionStatus');
const productService = require('./product.service');
const anomalyService = require('./anomaly.service');

// A shopper can revise a checkout quote until a payment has started.
function editState(session, resumeShopping) {
  if (session.status === SESSION_STATUS.ACTIVE && !session.is_locked) return {};
  if (resumeShopping && session.status === SESSION_STATUS.PENDING_PAYMENT &&
      session.is_locked && !session.transaction_id && !session.payment && !session.receipt &&
      !session.paid_at && (!session.payment_status || session.payment_status === 'UNPAID')) {
    return { status: SESSION_STATUS.ACTIVE, is_locked: false, frozen_at: null,
      cash_otp: null, payment_method_selected: null };
  }
  throw Object.assign(new Error('This checkout is locked. Check its payment status before editing.'),
    { code: 'CART_IMMUTABLE', status: 400 });
}

async function saveCartEdit(session, resumeShopping, changes, scannedItem) {
  const ref = db.collection('shopping_sessions').doc(session.session_id);
  return db.runTransaction(async tx => {
    const latest = (await tx.get(ref)).data();
    if (!latest || latest.status !== session.status || latest.frozen_at !== session.frozen_at ||
        JSON.stringify(latest.items) !== JSON.stringify(session.items)) {
      throw Object.assign(new Error('Your cart changed. Refresh it and try again.'),
        { code: 'CART_CHANGED', statusCode: 409 });
    }
    const state = editState(latest, resumeShopping);
    if (scannedItem) {
      // Keep the catalogue version checked here in the Firestore transaction's read set.
      const product = (await tx.get(db.collection('products').doc(scannedItem.barcode))).data();
      if (!product || product.is_active === false) {
        throw Object.assign(new Error('This product is no longer available.'), { code: 'PRODUCT_NOT_FOUND' });
      }
      const unitPrice = Math.round(Number(product.price ?? product.unit_price) * 100) / 100;
      if (unitPrice !== scannedItem.unit_price || product.name !== scannedItem.name) {
        throw Object.assign(new Error('The product has changed. Scan it again to review its details.'),
          { code: 'PRODUCT_PRICE_CHANGED', statusCode: 409 });
      }
      if (scannedItem.quantity > (product.stock_quantity ?? 999)) {
        throw Object.assign(new Error('There is insufficient stock for this quantity.'), { code: 'INSUFFICIENT_STOCK' });
      }
    }
    tx.update(ref, { ...changes, ...state });
    return state;
  });
}

class SessionService {
  _generateSessionId() {
    return `SE-${randomInt(100000, 1000000)}-AU`;
  }

  /**
   * Find existing active or pending shopping session for a customer
   * @param {string} customerUid - Firebase user UID
   * @returns {Promise<Object|null>} Active session or null
   */
  async getActiveSessionByCustomer(customerUid) {
    try {
      if (!customerUid) return null;

      // Query recent sessions for customer using existing (customer_uid, start_time DESC) index
      const snapshot = await db
        .collection('shopping_sessions')
        .where('customer_uid', '==', customerUid)
        .orderBy('start_time', 'desc')
        .limit(5)
        .get();

      if (snapshot.empty) return null;

      // Filter for active or pending status
      for (const doc of snapshot.docs) {
        const session = doc.data();
        if (ACTIVE_STATUSES.includes(session.status)) {
          return session;
        }
      }

      return null;
    } catch (error) {
      logger.error(`Error querying active session for user ${customerUid}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Start a new shopping session for a customer
   * Validates exclusivity (customer cannot have multiple concurrent active sessions)
   *
   * @param {Object} params
   * @param {string} params.customerUid - Shopper's Firebase UID
   * @param {string} [params.customerName] - Shopper's full name
   * @param {string} [params.storeId] - Physical store location ID (defaults to 'store_isb_f7')
   * @returns {Promise<Object>} Created session document
   */
  async startSession({ customerUid, customerName, storeId = 'store_isb_f7' }) {
    try {
      if (!customerUid) {
        throw new Error('customerUid is required to initiate a shopping session.');
      }

      // 1. Session Exclusivity Check: Reject if customer has an ongoing active session
      const existingSession = await this.getActiveSessionByCustomer(customerUid);
      if (existingSession) {
        logger.warn(
          `Session start rejected: Customer ${customerUid} already has active session ${existingSession.session_id} (${existingSession.status})`
        );
        const conflictError = new Error('Customer already has an active shopping session in progress.');
        conflictError.code = 'ACTIVE_SESSION_EXISTS';
        conflictError.status = 409;
        conflictError.details = {
          session_id: existingSession.session_id,
          status: existingSession.status,
          start_time: existingSession.start_time,
          store_id: existingSession.store_id,
        };
        throw conflictError;
      }

      const now = new Date().toISOString();

      // 3. Assemble Session Document Schema
      const sessionData = {
        customer_uid: customerUid,
        customer_name: customerName || 'Valued Customer',
        store_id: storeId || 'store_isb_f7',
        status: SESSION_STATUS.ACTIVE,
        subtotal: 0.0,
        tax_amount: 0.0,
        total_amount: 0.0,
        currency: 'PKR',
        items: [],
        cash_otp: null,
        payment: null,
        receipt: null,
        start_time: now,
        end_time: null,
        created_at: now,
        updated_at: now,
        is_locked: false,
      };

      // 4. Save to Cloud Firestore (use atomic create() when available to avoid extra tx.get round-trip)
      let sessionId = null;
      const sampleRef = db.collection('shopping_sessions').doc('_probe_');
      if (typeof sampleRef.create === 'function') {
        for (let attempt = 0; attempt < 8; attempt++) {
          const id = this._generateSessionId();
          try {
            await db.collection('shopping_sessions').doc(id).create({ ...sessionData, session_id: id });
            sessionId = id;
            break;
          } catch (err) {
            if (err.code === 6 || /already exists/i.test(err.message)) continue;
            throw err;
          }
        }
        if (!sessionId) throw new Error('Could not allocate a session ID. Please retry.');
      } else {
        sessionId = await db.runTransaction(async tx => {
          for (let attempt = 0; attempt < 8; attempt++) {
            const id = this._generateSessionId();
            const ref = db.collection('shopping_sessions').doc(id);
            if (!(await tx.get(ref)).exists) {
              tx.set(ref, { ...sessionData, session_id: id });
              return id;
            }
          }
          throw new Error('Could not allocate a session ID. Please retry.');
        });
      }
      sessionData.session_id = sessionId;

      logger.info(
        `Created shopping session [${sessionId}] for customer [${customerUid}] at store [${sessionData.store_id}]`
      );

      return sessionData;
    } catch (error) {
      if (!error.code) {
        logger.error(`Error starting shopping session: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Retrieve session document by ID
   * @param {string} sessionId
   * @returns {Promise<Object|null>}
   */
  async getSessionById(sessionId) {
    try {
      if (!sessionId) return null;
      const cleanId = String(sessionId).trim();
      const doc = await db.collection('shopping_sessions').doc(cleanId).get();
      if (!doc || !doc.exists) return null;
      return doc.data();
    } catch (error) {
      logger.error(`Error getting session ${sessionId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Cancel an active or pending shopping session
   * Reference: docs/PRD.md Section 7 & docs/SECURITY_AND_ACCESS.md Section 11
   *
   * @param {Object} params
   * @param {string} params.sessionId - Target session ID (SE-XXXXXX-AU)
   * @param {string} params.customerUid - Requesting user UID
   * @param {string} params.role - Requesting user role
   * @param {string} [params.reason] - Cancellation reason
   * @returns {Promise<Object>} Updated session document
   */
  async cancelSession({ sessionId, customerUid, role, reason }) {
    if (!sessionId) {
      const err = new Error('Session ID is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    const session = await this.getSessionById(sessionId);
    if (!session) {
      const err = new Error(`No session found matching ID "${sessionId}".`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    // Role check: Customer can only cancel their OWN session; ADMIN can override
    if (role === 'CUSTOMER' && session.customer_uid !== customerUid) {
      const err = new Error("Access forbidden: You cannot cancel another customer's session.");
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }

    // Status validation
    if (session.status === SESSION_STATUS.CANCELLED) {
      const err = new Error('Shopping session is already cancelled.');
      err.code = 'SESSION_ALREADY_CANCELLED';
      err.status = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.ABANDONED) {
      const err = new Error('Shopping session has already expired and was marked abandoned.');
      err.code = 'SESSION_ABANDONED';
      err.status = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED) {
      const err = new Error('Cannot cancel a shopping session that has already been paid or cleared for exit.');
      err.code = 'SESSION_CANNOT_BE_CANCELLED';
      err.status = 400;
      throw err;
    }

    const now = new Date().toISOString();
    const cancelReason = reason || (role === 'ADMIN' ? 'MANAGER_OVERRIDE_CANCEL' : 'USER_CANCELLED');

    // Security check: High value cart cancellation anomaly alert (BR / SECURITY_AND_ACCESS >= Rs. 10,000)
    if (session.total_amount && session.total_amount >= 10000) {
      logger.warn(
        `🚨 SECURITY ALERT [HIGH_VALUE_CART_CANCEL]: Session ${sessionId} with total PKR ${session.total_amount} was cancelled by ${customerUid}`
      );
      try {
        await anomalyService.recordHighValueCancel({
          sessionId,
          customerUid,
          totalAmount: session.total_amount,
          reason: cancelReason,
        });

        // Also record legacy direct audit log entry for backwards compatibility with session lifecycle tests
        await db.collection('audit_logs').add({
          event_type: 'HIGH_VALUE_CART_CANCEL',
          session_id: sessionId,
          actor_uid: customerUid,
          severity: 'HIGH',
          total_amount: session.total_amount,
          reason: cancelReason,
          timestamp: now,
          created_at: now,
        });
      } catch (logErr) {
        logger.error(`Failed to record HIGH_VALUE_CART_CANCEL audit log: ${logErr.message}`);
      }
    }

    // Record standard cancellation audit log
    try {
      await db.collection('audit_logs').add({
        event_type: 'SESSION_CANCELLED',
        session_id: sessionId,
        customer_uid: session.customer_uid,
        cancelled_by: customerUid,
        reason: cancelReason,
        timestamp: now,
        created_at: now,
      });
    } catch (logErr) {
      logger.error(`Failed to record SESSION_CANCELLED audit log: ${logErr.message}`);
    }

    // Update session record in Firestore
    const updatedFields = {
      status: SESSION_STATUS.CANCELLED,
      cancelled_at: now,
      cancelled_by: customerUid,
      cancel_reason: cancelReason,
      end_time: now,
      updated_at: now,
    };

    await db.collection('shopping_sessions').doc(sessionId).update(updatedFields);

    logger.info(`Session [${sessionId}] successfully cancelled by user [${customerUid}]. Reason: ${cancelReason}`);

    return {
      ...session,
      ...updatedFields,
    };
  }

  /**
   * Inactivity Sweeper: Detects and marks idle shopping sessions as ABANDONED
   * BR-07: Unpaid active sessions with zero scanning activity for > 90 minutes are marked ABANDONED
   * Reference: docs/PRD.md Section 7 & Section 27.2
   *
   * @param {Object} [options]
   * @param {number} [options.thresholdMinutes=90] - Minutes of inactivity before abandonment
   * @returns {Promise<Object>} Summary of swept sessions
   */
  async sweepAbandonedSessions({ thresholdMinutes = SESSION_IDLE_MINUTES } = {}) {
    try {
      const nowMs = Date.now();
      const cutoffMs = nowMs - thresholdMinutes * 60 * 1000;
      const nowIso = new Date(nowMs).toISOString();

      // Only open sessions can be abandoned; single-field index on status.
      const snapshot = await db.collection('shopping_sessions')
        .where('status', 'in', [...ACTIVE_STATUSES])
        .get();
      const abandonedList = [];

      for (const doc of snapshot.docs) {
        const session = doc.data();
        if (ACTIVE_STATUSES.includes(session.status)) {
          // Check last recorded activity timestamp
          const lastActivityIso = session.updated_at || session.start_time || session.created_at;
          const lastActivityMs = lastActivityIso ? new Date(lastActivityIso).getTime() : 0;

          if (lastActivityMs < cutoffMs) {
            const inactiveMinutes = Math.round((nowMs - lastActivityMs) / 60000);
            const updatedFields = {
              status: SESSION_STATUS.ABANDONED,
              abandoned_at: nowIso,
              updated_at: nowIso,
              end_time: nowIso,
            };

            await db.collection('shopping_sessions').doc(session.session_id).update(updatedFields);

            logger.info(
              `Session [${session.session_id}] marked ABANDONED (Inactive for ${inactiveMinutes}m > ${thresholdMinutes}m limit)`
            );

            try {
              await db.collection('audit_logs').add({
                event_type: 'SESSION_ABANDONED_TIMEOUT',
                session_id: session.session_id,
                customer_uid: session.customer_uid,
                inactive_minutes: inactiveMinutes,
                threshold_minutes: thresholdMinutes,
                timestamp: nowIso,
                created_at: nowIso,
              });
            } catch (auditErr) {
              logger.error(`Failed to record SESSION_ABANDONED_TIMEOUT audit log: ${auditErr.message}`);
            }

            abandonedList.push({
              session_id: session.session_id,
              customer_uid: session.customer_uid,
              inactive_minutes: inactiveMinutes,
            });
          }
        }
      }

      return {
        swept_count: abandonedList.length,
        threshold_minutes: thresholdMinutes,
        swept_sessions: abandonedList,
        timestamp: nowIso,
      };
    } catch (error) {
      logger.error(`Inactivity sweeper error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Start recurring background sweeper task
   * @param {Object} [options]
   * @param {number} [options.intervalMs] - Default 15 minutes
   * @param {number} [options.thresholdMinutes] - Default 90 minutes
   */
  startSweeper({ intervalMs = 15 * 60 * 1000, thresholdMinutes = SESSION_IDLE_MINUTES } = {}) {
    if (this._sweeperInterval) {
      clearInterval(this._sweeperInterval);
    }
    logger.info(`Starting session inactivity sweeper (interval: ${intervalMs / 60000}m, timeout: ${thresholdMinutes}m)`);
    this._sweeperInterval = setInterval(async () => {
      try {
        await this.sweepAbandonedSessions({ thresholdMinutes });
      } catch (err) {
        logger.error(`Recurring sweeper iteration failed: ${err.message}`);
      }
    }, intervalMs);
    if (this._sweeperInterval.unref) {
      this._sweeperInterval.unref();
    }
  }

  /**
   * Add a scanned or manually entered item to the active session cart
   * Authoritatively retrieves product details, checks stock and active status,
   * handles existing cart item increments, recalculates subtotal,
   * and total amount.
   *
   * @param {Object} params
   * @param {string} params.sessionId - Shopping session ID (SE-XXXXXX-AU)
   * @param {string} params.customerUid - Authenticated customer's UID
   * @param {string} params.role - Authenticated user's role
   * @param {string} params.barcode - EAN/UPC product barcode
   * @param {number} [params.quantity=1] - Quantity of product to add (positive integer)
   * @param {string} [params.notes=''] - Optional shopper notes
   * @returns {Promise<Object>} Updated session cart summary
   */
  async addItemToCart({ sessionId, customerUid, role, barcode, quantity = 1, notes = '', resumeShopping = false, expectedUnitPrice }) {
    if (!sessionId) {
      const err = new Error('Session ID is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    if (!barcode || String(barcode).trim() === '') {
      const err = new Error('Barcode is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    const cleanBarcode = String(barcode).trim();
    const numQty = parseInt(quantity, 10);
    if (isNaN(numQty) || numQty < 1) {
      const err = new Error('Quantity must be a positive integer greater than or equal to 1.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    // 1. Fetch Session Document
    const session = await this.getSessionById(sessionId);
    if (!session) {
      const err = new Error(`No session found matching ID "${sessionId}".`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    // 2. Ownership Validation: Customer can only modify their OWN session
    if (role === 'CUSTOMER' && session.customer_uid !== customerUid) {
      const err = new Error("Access forbidden: You cannot modify another customer's shopping cart.");
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }

    // 3. State & Immutability Validation (BR-03)
    editState(session, resumeShopping);

    // 4. Authoritative Product Resolution (BR-02)
    const product = await productService.getProductByBarcode(cleanBarcode);
    if (!product) {
      const err = new Error(`Product with barcode "${cleanBarcode}" was not found in store catalog.`);
      err.code = 'PRODUCT_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    if (product.isInactive || product.is_active === false) {
      const err = new Error(`Product "${product.name}" is discontinued or inactive.`);
      err.code = 'PRODUCT_INACTIVE';
      err.status = 400;
      throw err;
    }

    // 5. Stock Validation
    const availableStock = typeof product.stock_quantity === 'number' ? product.stock_quantity : 999;
    const items = Array.isArray(session.items) ? [...session.items] : [];
    const existingIndex = items.findIndex((it) => String(it.barcode).trim() === cleanBarcode);

    const currentQtyInCart = existingIndex >= 0 ? items[existingIndex].quantity : 0;
    const newTotalQty = currentQtyInCart + numQty;

    if (newTotalQty > availableStock) {
      const err = new Error(`Insufficient stock for "${product.name}". Only ${availableStock} units available.`);
      err.code = 'INSUFFICIENT_STOCK';
      err.status = 400;
      err.details = { available_stock: availableStock, requested_total: newTotalQty };
      throw err;
    }

    // 6. Update Items Array
    const unitPrice = Math.round(Number(product.price ?? product.unit_price ?? 0) * 100) / 100;
    if (expectedUnitPrice !== undefined) {
      if (!Number.isFinite(expectedUnitPrice) || expectedUnitPrice <= 0) {
        throw Object.assign(new Error('Invalid scanned unit price.'), { code: 'VALIDATION_FAILED', statusCode: 400 });
      }
      if (unitPrice !== expectedUnitPrice) {
        throw Object.assign(new Error('The price has changed. Close this product and scan again to review the new price.'),
          { code: 'PRODUCT_PRICE_CHANGED', statusCode: 409 });
      }
    }
    const cleanNotes = typeof notes === 'string' ? notes.trim() : '';

    let addedItem;
    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      items[existingIndex] = {
        ...items[existingIndex],
        quantity: newTotalQty,
        name: product.name,
        image_url: product.image_url || '',
        unit_price: unitPrice,
        tax_rate: product.tax_rate ?? 0,
        line_total: Math.round(newTotalQty * unitPrice * 100) / 100,
        notes: cleanNotes || items[existingIndex].notes || '',
        updated_at: now,
      };
      addedItem = items[existingIndex];
    } else {
      const lineTotal = Math.round(numQty * unitPrice * 100) / 100;
      const newItem = {
        barcode: cleanBarcode,
        name: product.name,
        category: product.category || 'General',
        unit_price: unitPrice,
        quantity: numQty,
        unit: product.unit || 'piece',
        image_url: product.image_url || '',
        tax_rate: product.tax_rate ?? 0,
        notes: cleanNotes,
        line_total: lineTotal,
        added_at: now,
      };
      items.push(newItem);
      addedItem = newItem;
    }

    // 7. Recalculate Cart Totals
    const totals = cartTotals(items);

    // 8. Update in Cloud Firestore
    const state = await saveCartEdit(session, resumeShopping, {
      items,
      ...totals,
      updated_at: now,
    }, expectedUnitPrice === undefined ? null : addedItem);

    logger.info(
      `Added item [${cleanBarcode}] x${numQty} to session [${sessionId}] (Total: PKR ${totals.total_amount})`
    );

    return {
      ...state,
      session_id: sessionId,
      items_count: items.reduce((acc, it) => acc + it.quantity, 0),
      ...totals,
      added_item: addedItem,
      items,
    };
  }

  /**
   * Modify quantity of an item in the active session cart or remove it completely
   *
   * @param {Object} params
   * @param {string} params.sessionId - Shopping session ID
   * @param {string} params.customerUid - Authenticated customer's UID
   * @param {string} params.role - Authenticated user's role
   * @param {string} params.barcode - EAN/UPC product barcode
   * @param {number} [params.quantity] - Explicit target quantity (0 to remove)
   * @param {number} [params.delta] - Delta change (+1 / -1)
   * @param {string} [params.notes] - Updated notes
   * @returns {Promise<Object>} Updated session cart summary
   */
  async updateItemQuantity({ sessionId, customerUid, role, barcode, quantity, delta, notes, resumeShopping = false }) {
    if (!sessionId) {
      const err = new Error('Session ID is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    if (!barcode || String(barcode).trim() === '') {
      const err = new Error('Barcode is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    const cleanBarcode = String(barcode).trim();

    // 1. Fetch Session Document
    const session = await this.getSessionById(sessionId);
    if (!session) {
      const err = new Error(`No session found matching ID "${sessionId}".`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    // 2. Ownership Validation
    if (role === 'CUSTOMER' && session.customer_uid !== customerUid) {
      const err = new Error("Access forbidden: You cannot modify another customer's shopping cart.");
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }

    // 3. State & Immutability Validation (BR-03)
    editState(session, resumeShopping);

    // 4. Find Item in Session Cart
    const items = Array.isArray(session.items) ? [...session.items] : [];
    const itemIndex = items.findIndex((it) => String(it.barcode).trim() === cleanBarcode);

    if (itemIndex === -1) {
      const err = new Error(`Item with barcode "${cleanBarcode}" was not found in this shopping cart.`);
      err.code = 'ITEM_NOT_IN_CART';
      err.status = 404;
      throw err;
    }

    const existingItem = items[itemIndex];
    let newQuantity;

    if (quantity !== undefined && quantity !== null) {
      const parsedQty = parseInt(quantity, 10);
      if (isNaN(parsedQty) || parsedQty < 0) {
        const err = new Error('Quantity must be a non-negative integer (0 to remove).');
        err.code = 'VALIDATION_FAILED';
        err.status = 400;
        throw err;
      }
      newQuantity = parsedQty;
    } else if (delta !== undefined && delta !== null) {
      const parsedDelta = parseInt(delta, 10);
      if (isNaN(parsedDelta)) {
        const err = new Error('Delta must be an integer.');
        err.code = 'VALIDATION_FAILED';
        err.status = 400;
        throw err;
      }
      newQuantity = Math.max(0, existingItem.quantity + parsedDelta);
    } else {
      const err = new Error('Either quantity or delta must be provided in request body.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    let action;
    let modifiedItem = null;
    const now = new Date().toISOString();

    if (newQuantity === 0) {
      // Remove item completely from cart
      items.splice(itemIndex, 1);
      action = 'REMOVED';
      logger.info(`Removed item [${cleanBarcode}] from session [${sessionId}]`);
    } else {
      // Check stock availability
      const product = await productService.getProductByBarcode(cleanBarcode);
      const availableStock = product && typeof product.stock_quantity === 'number' ? product.stock_quantity : 999;
      if (newQuantity > availableStock) {
        const err = new Error(`Insufficient stock for "${existingItem.name}". Only ${availableStock} units available.`);
        err.code = 'INSUFFICIENT_STOCK';
        err.status = 400;
        err.details = { available_stock: availableStock, requested_quantity: newQuantity };
        throw err;
      }

      const unitPrice = Number(existingItem.unit_price || (product ? product.price : 0));
      const lineTotal = Math.round(newQuantity * unitPrice * 100) / 100;

      items[itemIndex] = {
        ...existingItem,
        quantity: newQuantity,
        tax_rate: product?.tax_rate ?? existingItem.tax_rate ?? 0,
        line_total: lineTotal,
        notes: notes !== undefined ? String(notes).trim() : existingItem.notes,
        updated_at: now,
      };
      modifiedItem = items[itemIndex];
      action = 'UPDATED';
      logger.info(`Updated item [${cleanBarcode}] quantity to ${newQuantity} in session [${sessionId}]`);
    }

    // 5. Recalculate Totals
    const totals = cartTotals(items);

    // 6. Update Firestore Document
    const state = await saveCartEdit(session, resumeShopping, {
      items,
      ...totals,
      updated_at: now,
    });

    return {
      ...state,
      session_id: sessionId,
      items_count: items.reduce((acc, it) => acc + it.quantity, 0),
      ...totals,
      action,
      item: modifiedItem,
      items,
    };
  }

  /**
   * Clear all items from an active shopping cart (SG-027)
   *
   * @param {Object} params
   * @param {string} params.sessionId - Shopping session ID
   * @param {string} params.customerUid - Authenticated customer's UID
   * @param {string} params.role - Authenticated user's role
   * @returns {Promise<Object>} Cleared session cart summary
   */
  async clearCart({ sessionId, customerUid, role, resumeShopping = false }) {
    if (!sessionId) {
      const err = new Error('Session ID is required.');
      err.code = 'VALIDATION_FAILED';
      err.status = 400;
      throw err;
    }

    // 1. Fetch Session Document
    const session = await this.getSessionById(sessionId);
    if (!session) {
      const err = new Error(`No session found matching ID "${sessionId}".`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }

    // 2. Ownership Validation
    if (role === 'CUSTOMER' && session.customer_uid !== customerUid) {
      const err = new Error("Access forbidden: You cannot modify another customer's shopping cart.");
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }

    // 3. State & Immutability Validation (BR-03)
    editState(session, resumeShopping);

    const now = new Date().toISOString();

    // 4. Update Firestore Document with empty items and zeroed totals
    const state = await saveCartEdit(session, resumeShopping, {
      items: [],
      subtotal: 0.0,
      tax_amount: 0.0,
      total_amount: 0.0,
      updated_at: now,
    });

    logger.info(`Cleared all items in session [${sessionId}] by user [${customerUid}]`);

    return {
      ...state,
      session_id: sessionId,
      items_count: 0,
      subtotal: 0.0,
      tax_amount: 0.0,
      total_amount: 0.0,
      items: [],
    };
  }

  /**
   * Hide a past shopping session from the customer's session history
   */
  async hideFromHistory({ sessionId, customerUid }) {
    const ref = db.collection('shopping_sessions').doc(sessionId);
    const snap = await ref.get();
    if (!snap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found.`);
      err.code = 'SESSION_NOT_FOUND';
      err.status = 404;
      throw err;
    }
    const session = snap.data();
    if (session.customer_uid !== customerUid) {
      const err = new Error('Unauthorized: You can only remove your own session history.');
      err.code = 'FORBIDDEN';
      err.status = 403;
      throw err;
    }
    await ref.update({
      hidden_from_history: true,
      updated_at: new Date().toISOString(),
    });
    return { session_id: sessionId, hidden_from_history: true };
  }

  /**
   * Stop recurring background sweeper task
   */
  stopSweeper() {
    if (this._sweeperInterval) {
      clearInterval(this._sweeperInterval);
      this._sweeperInterval = null;
      logger.info('Session inactivity sweeper stopped.');
    }
  }
}

module.exports = new SessionService();
