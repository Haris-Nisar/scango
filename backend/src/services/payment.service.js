const cache = require('../utils/readCache');
const { db } = require('../config/firebase');
const { readStockDecrements, applyStockDecrements } = require('../utils/stock');
const logger = require('../config/logger');
const { getSecret } = require('../config/secrets');
const { SESSION_STATUS } = require('../constants/sessionStatus');
const receiptService = require('./receipt.service');
const {
  createHmacSha256,
  verifyHmacSha256,
  generateTxnRef,
  generate4DigitOtp,
  hashCashOtp,
} = require('../utils/cryptoHelper');

/**
 * Payment Service for Mobile Wallets (JazzCash / EasyPaisa), Direct Debit, and Cash OTP
 * Reference: docs/TECHNICAL_ARCHITECTURE.md Section 11, 14 & 22
 */
class PaymentService {
  // Secrets are resolved from env on each use (see config/secrets.js);
  // a missing secret outside NODE_ENV=test yields a 503 SECRET_NOT_CONFIGURED.
  get jazzcashSalt() { return getSecret('JAZZCASH_INTEGRITY_SALT'); }
  get easypaisaHashKey() { return getSecret('EASYPAISA_HASH_KEY'); }
  get cashOtpSalt() { return getSecret('CASH_OTP_SALT'); }

  /**
   * Resolves gateway-specific integrity secret
   * @param {string} gateway JAZZCASH | EASYPAISA | CARD
   * @returns {string} Secret key
   */
  _getGatewaySecret(gateway) {
    const gw = (gateway || '').toUpperCase();
    return gw === 'EASYPAISA' ? this.easypaisaHashKey : this.jazzcashSalt;
  }

  /**
   * PAYMENT_MODE=sandbox settles wallet payments with the built-in simulated gateway
   * (no real money moves). Anything else keeps the live behaviour: the transaction stays
   * INITIATED until the merchant gateway's signed IPN callback arrives. Live outbound
   * merchant authorization needs a provisioned JazzCash/EasyPaisa merchant account.
   */
  paymentMode() {
    return String(process.env.PAYMENT_MODE || 'live').toLowerCase() === 'sandbox' ? 'sandbox' : 'live';
  }

  /**
   * Initiates direct debit payment with mobile wallet gateway
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.customerUid
   * @param {string} params.gateway 'JAZZCASH' | 'EASYPAISA' | 'CARD' | 'HBL'
   * @param {string} params.mobileNumber Customer wallet phone number
   * @param {string} [params.cnicLast4] Optional CNIC reference
   */
  async initiateOnlinePayment({ sessionId, customerUid, gateway, mobileNumber, cnicLast4 }) {
    if (!sessionId || !gateway) {
      const err = new Error('Session ID and payment gateway are required');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const normalizedGateway = gateway.toUpperCase();
    if (!['JAZZCASH', 'EASYPAISA', 'CARD', 'HBL'].includes(normalizedGateway)) {
      const err = new Error(`Unsupported payment gateway '${gateway}'. Choose JAZZCASH, EASYPAISA, CARD or HBL`);
      err.code = 'INVALID_GATEWAY';
      err.statusCode = 400;
      throw err;
    }

    // Card and bank transfers have no merchant integration yet: they are available in the simulated (sandbox) gateway only.
    if (['CARD', 'HBL'].includes(normalizedGateway) && this.paymentMode() !== 'sandbox') {
      const err = new Error('Card and bank payments are not enabled yet. Please use JazzCash, EasyPaisa or pay cash at the counter.');
      err.code = 'GATEWAY_NOT_ENABLED';
      err.statusCode = 400;
      throw err;
    }

    if (['JAZZCASH', 'EASYPAISA'].includes(normalizedGateway)) {
      if (typeof mobileNumber !== 'string' || !/^(?:\+92|0)3[0-9]{9}$/.test(mobileNumber.replace(/[-\s]/g, ''))) {
        const err = new Error('Valid Pakistani mobile wallet number is required (03XXXXXXXXX)');
        err.code = 'INVALID_PHONE_NUMBER';
        err.statusCode = 400;
        throw err;
      }
    }

    // 1. Fetch and validate shopping session
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = sessionSnap.data();

    // 2. Validate session customer ownership
    if (session.customer_uid !== customerUid) {
      const err = new Error('Unauthorized: You can only initiate payment for your own shopping session');
      err.code = 'FORBIDDEN_SESSION_ACCESS';
      err.statusCode = 403;
      throw err;
    }

    // 3. Validate session state
    if (session.status === SESSION_STATUS.PAID) {
      const err = new Error(`Session [${sessionId}] is already marked PAID`);
      err.code = 'SESSION_ALREADY_PAID';
      err.statusCode = 400;
      throw err;
    }

    if ([SESSION_STATUS.CANCELLED, SESSION_STATUS.ABANDONED, SESSION_STATUS.EXIT_CLEARED].includes(session.status)) {
      const err = new Error(`Cannot pay for session in [${session.status}] state`);
      err.code = 'INVALID_SESSION_STATE';
      err.statusCode = 400;
      throw err;
    }

    if (session.status === SESSION_STATUS.ACTIVE) {
      const err = new Error('Cart must be frozen and validated prior to payment initiation (POST /checkout/validate)');
      err.code = 'CART_NOT_FROZEN';
      err.statusCode = 400;
      throw err;
    }

    if (!session.items || session.items.length === 0) {
      const err = new Error('Cannot initiate payment for an empty shopping basket');
      err.code = 'CART_EMPTY';
      err.statusCode = 400;
      throw err;
    }

    if (session.total_amount <= 0) {
      const err = new Error('Total payable amount must be greater than zero');
      err.code = 'INVALID_TOTAL_AMOUNT';
      err.statusCode = 400;
      throw err;
    }

    // 4. Generate unique transaction reference
    const prefix = { EASYPAISA: 'EP', CARD: 'CD', HBL: 'HB' }[normalizedGateway] || 'JC';
    const transactionId = generateTxnRef(prefix);

    // 5. Generate secure integrity hash signature
    const secret = this._getGatewaySecret(normalizedGateway);
    const signPayload = `${transactionId}&${sessionId}&${session.total_amount}&${normalizedGateway}`;
    const signature = createHmacSha256(signPayload, secret);

    const now = new Date().toISOString();

    // 6. Persist transaction record in Firestore /transactions collection
    const transactionDoc = {
      transaction_id: transactionId,
      session_id: sessionId,
      customer_uid: customerUid,
      gateway: normalizedGateway,
      amount: session.total_amount,
      currency: session.currency || 'PKR',
      status: 'INITIATED',
      mode: this.paymentMode(),
      mobile_number: mobileNumber ? mobileNumber.replace(/[-\s]/g, '') : null,
      cnic_last4: cnicLast4 || null,
      signature: signature,
      gateway_ref: null,
      created_at: now,
      updated_at: now,
    };

    await db.runTransaction(async tx => {
      const current = (await tx.get(sessionRef)).data();
      if (current?.status !== SESSION_STATUS.PENDING_PAYMENT || current.frozen_at !== session.frozen_at ||
          current.total_amount !== session.total_amount) {
        throw Object.assign(new Error('Session is no longer available for payment.'), { code: 'PAYMENT_IN_PROGRESS', statusCode: 409 });
      }
      tx.set(db.collection('transactions').doc(transactionId), transactionDoc);
      tx.update(sessionRef, { transaction_id: transactionId, payment_gateway: normalizedGateway,
        payment_status: 'INITIATED', updated_at: now });
    });

    // 8. Record audit log entry
    await db.collection('audit_logs').add({
      log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      actor_uid: customerUid,
      actor_role: 'CUSTOMER',
      event_type: 'PAYMENT_INITIATED',
      details: {
        transaction_id: transactionId,
        gateway: normalizedGateway,
        amount: session.total_amount,
        mobile_number: mobileNumber ? mobileNumber.replace(/[-\s]/g, '') : null,
      },
      timestamp: now,
    });

    logger.info(`[PaymentService] Initiated ${normalizedGateway} payment [${transactionId}] for session [${sessionId}] amount PKR ${session.total_amount}`);

    const instructions = 'Awaiting wallet provider confirmation. Check your payment status before leaving the store.';

    return {
      transaction_id: transactionId,
      session_id: sessionId,
      gateway: normalizedGateway,
      amount: session.total_amount,
      currency: session.currency || 'PKR',
      status: 'INITIATED',
      mode: this.paymentMode(),
      signature: signature,
      instructions: instructions,
    };
  }

  /**
   * Processes gateway IPN / Webhook callback notification
   * Transitions session to PAID and records transaction audit
   * @param {Object} webhookData
   */
  async processPaymentWebhook(webhookData) {
    const transactionId = webhookData.transaction_id || webhookData.pp_TxnRefNo;
    const sessionId = webhookData.session_id || webhookData.pp_BillReference;
    const rawStatus = (webhookData.status || webhookData.pp_ResponseCode || '').toString().toUpperCase();
    const gatewayRef = webhookData.gateway_ref || webhookData.pp_RetrnRefNo || transactionId;
    const incomingSignature = webhookData.signature || webhookData.pp_SecureHash;

    if (!transactionId || !sessionId) {
      const err = new Error('Invalid IPN payload: transaction_id and session_id are required');
      err.code = 'INVALID_IPN_PAYLOAD';
      err.statusCode = 400;
      throw err;
    }

    const txnRef = db.collection('transactions').doc(transactionId);
    let committedStock;
    const result = await db.runTransaction(async tx => {
      committedStock = null;
      const snapshot = await tx.get(txnRef);
      if (!snapshot.exists) {
        throw Object.assign(new Error('Unknown payment transaction'), { code: 'TRANSACTION_NOT_FOUND', statusCode: 404 });
      }
      const transaction = snapshot.data();
      const { amount, gateway } = transaction;
      const signedFields = JSON.stringify([transactionId, sessionId, amount, gateway, rawStatus, gatewayRef]);
      if (transaction.session_id !== sessionId || Number(webhookData.amount) !== amount ||
          !verifyHmacSha256(signedFields, this._getGatewaySecret(gateway), incomingSignature)) {
        throw Object.assign(new Error('Invalid callback authentication'), { code: 'INVALID_SIGNATURE', statusCode: 401 });
      }
      const successful = ['SUCCESS', '000', 'PAID', 'COMPLETED'].includes(rawStatus);
      const status = successful ? 'PAID' : 'FAILED';
      const terminal = successful ? 'COMPLETED' : 'FAILED';
      const response = { transaction_id: transactionId, session_id: sessionId, status, amount, gateway };
      if (transaction.status === terminal) return { ...response, is_idempotent: true };
      if (transaction.status !== 'INITIATED') {
        throw Object.assign(new Error('Transaction has already settled'), { code: 'PAYMENT_STATE_CONFLICT', statusCode: 409 });
      }
      const sessionRef = db.collection('shopping_sessions').doc(sessionId);
      const session = (await tx.get(sessionRef)).data();
      if (!session || session.total_amount !== amount || session.customer_uid !== transaction.customer_uid) {
        throw Object.assign(new Error('Checkout does not match transaction'), { code: 'INVALID_SESSION_STATE', statusCode: 409 });
      }
      const now = new Date().toISOString();
      if (successful) {
        if (session.status !== SESSION_STATUS.PENDING_PAYMENT || !session.is_locked) {
          throw Object.assign(new Error('Checkout cannot be settled'), { code: 'INVALID_SESSION_STATE', statusCode: 409 });
        }
        committedStock = await readStockDecrements(tx, session.items);
        applyStockDecrements(tx, committedStock, now);
        tx.update(sessionRef, { status, payment_status: status, payment_method: gateway, paid_at: now,
          transaction_id: transactionId, gateway_ref: gatewayRef, updated_at: now });
      } else if (session.status === SESSION_STATUS.PENDING_PAYMENT && session.transaction_id === transactionId) {
        tx.update(sessionRef, { payment_status: status, updated_at: now });
      }
      tx.update(txnRef, { status: terminal, gateway_ref: gatewayRef, updated_at: now, completed_at: now,
        ...(!successful && { error_message: webhookData.error_message || 'Payment declined' }) });
      tx.set(db.collection('audit_logs').doc(), { session_id: sessionId, actor_uid: session.customer_uid,
        actor_role: 'SYSTEM_GATEWAY', event_type: successful ? 'PAYMENT_SUCCESS' : 'PAYMENT_FAILED',
        details: { transaction_id: transactionId, gateway, amount, gateway_ref: gatewayRef }, timestamp: now });
      return successful ? { ...response, paid_at: now } : response;
    });
    if (result.status === 'PAID' && !result.is_idempotent) {
      cache.settled(committedStock);
      try {
        await receiptService.generateReceipt(sessionId);
      } catch (err) {
        logger.warn('Receipt generation deferred: ' + err.message);
      }
    }
    return result;
  }

  /**
   * Retrieves status of transaction and associated session
   * @param {string} transactionId
   * @param {Object} user Current authenticated user
   */
  async getPaymentStatus(transactionId, user) {
    const txnSnap = await db.collection('transactions').doc(transactionId).get();
    if (!txnSnap.exists) {
      const err = new Error(`Transaction [${transactionId}] not found`);
      err.code = 'TRANSACTION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const transaction = txnSnap.data();

    // Check customer access boundary
    if (user.role === 'CUSTOMER' && transaction.customer_uid !== user.uid) {
      const err = new Error('Unauthorized to view this transaction');
      err.code = 'FORBIDDEN_TRANSACTION_ACCESS';
      err.statusCode = 403;
      throw err;
    }

    const sessionSnap = await db.collection('shopping_sessions').doc(transaction.session_id).get();
    const session = sessionSnap.exists ? sessionSnap.data() : null;

    return {
      transaction_id: transaction.transaction_id,
      session_id: transaction.session_id,
      gateway: transaction.gateway,
      amount: transaction.amount,
      currency: transaction.currency,
      transaction_status: transaction.status,
      session_status: session ? session.status : null,
      paid_at: session ? session.paid_at : null,
      updated_at: transaction.updated_at,
    };
  }

  /**
   * Generates a secure, salted 4-digit Cash OTP for checkout counter settlement
   * Reference: docs/FEATURE_TICKETS.md SG-033 & SECURITY_AND_ACCESS.md Section 12
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.customerUid
   * @returns {Object} { session_id, otp_code, expires_at, expires_in_seconds, total_payable, instructions }
   */
  async requestCashOtp({ sessionId, customerUid }) {
    if (!sessionId) {
      const err = new Error('session_id is required to request Cash OTP');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    // 1. Fetch shopping session
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const sessionSnap = await sessionRef.get();
    if (!sessionSnap.exists) {
      const err = new Error(`Shopping session [${sessionId}] not found`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = sessionSnap.data();

    // 2. Validate customer session ownership
    if (session.customer_uid !== customerUid) {
      const err = new Error('Unauthorized to request Cash OTP for this shopping session');
      err.code = 'FORBIDDEN_SESSION_ACCESS';
      err.statusCode = 403;
      throw err;
    }

    // 3. Enforce session state boundaries
    if (session.status === SESSION_STATUS.PAID || session.status === SESSION_STATUS.EXIT_CLEARED) {
      const err = new Error(`Session [${sessionId}] is already marked PAID`);
      err.code = 'SESSION_ALREADY_PAID';
      err.statusCode = 400;
      throw err;
    }

    // Must be in PENDING_PAYMENT with frozen cart (BR-03)
    if (session.status !== SESSION_STATUS.PENDING_PAYMENT || !session.is_locked) {
      const err = new Error('Cart must be frozen and validated prior to requesting Cash OTP (POST /checkout/validate)');
      err.code = 'CART_NOT_FROZEN';
      err.statusCode = 400;
      throw err;
    }

    if (!session.items || session.items.length === 0) {
      const err = new Error('Cannot request Cash OTP for an empty cart');
      err.code = 'CART_EMPTY';
      err.statusCode = 400;
      throw err;
    }

    // 4. Generate cryptographically secure 4-digit numeric OTP code
    const otpCode = generate4DigitOtp();
    const otpHash = hashCashOtp(otpCode, this.cashOtpSalt);
    const ttlSeconds = 600; // 10 minutes
    const now = Date.now();
    const expiresAt = new Date(now + ttlSeconds * 1000).toISOString();
    const nowIso = new Date(now).toISOString();

    // 5. Store hash and metadata in session document (RAW OTP is NEVER persisted)
    const cashOtpData = {
      otp_hash: otpHash,
      expires_at: expiresAt,
      expires_in_seconds: ttlSeconds,
      attempts: 0,
      max_attempts: 3,
      is_locked: false,
      is_redeemed: false,
      generated_at: nowIso,
    };

    await sessionRef.update({
      cash_otp: cashOtpData,
      payment_method_selected: 'CASH',
      updated_at: nowIso,
    });

    // 6. Record audit log (raw OTP strictly omitted)
    await db.collection('audit_logs').add({
      log_id: `log_${now}_${Math.random().toString(36).substr(2, 6)}`,
      session_id: sessionId,
      action: 'CASH_OTP_GENERATED',
      performed_by: customerUid,
      user_role: 'CUSTOMER',
      details: {
        expires_at: expiresAt,
        total_payable: session.total_amount,
      },
      timestamp: nowIso,
    });

    logger.info(`[PaymentService] Cash OTP generated for session [${sessionId}] (TTL: 10m, Total: PKR ${session.total_amount})`);

    // 7. Return plaintext OTP to customer screen
    return {
      session_id: sessionId,
      otp_code: otpCode,
      expires_at: expiresAt,
      expires_in_seconds: ttlSeconds,
      total_payable: session.total_amount,
      instructions: `Present code ${otpCode} and cash to any fast-track cashier counter.`,
    };
  }
}

module.exports = new PaymentService();
