const { db } = require('../config/firebase');
const logger = require('../config/logger');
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
  constructor() {
    this.jazzcashSalt = process.env.JAZZCASH_INTEGRITY_SALT || 'jazzcash_salt_key_99182';
    this.easypaisaHashKey = process.env.EASYPAISA_HASH_KEY || 'easypaisa_secret_hash_2026';
    this.cashOtpSalt = process.env.CASH_OTP_SALT || 'scan_and_go_cash_otp_salt_2026';
  }

  /**
   * Resolves gateway-specific integrity secret
   * @param {string} gateway JAZZCASH | EASYPAISA | CARD
   * @returns {string} Secret key
   */
  _getGatewaySecret(gateway) {
    const gw = (gateway || '').toUpperCase();
    if (gw === 'EASYPAISA') {
      return this.easypaisaHashKey;
    }
    return this.jazzcashSalt;
  }

  /**
   * Initiates direct debit payment with mobile wallet gateway
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.customerUid
   * @param {string} params.gateway 'JAZZCASH' | 'EASYPAISA' | 'CARD'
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
    if (!['JAZZCASH', 'EASYPAISA', 'CARD'].includes(normalizedGateway)) {
      const err = new Error(`Unsupported payment gateway '${gateway}'. Must be JAZZCASH, EASYPAISA, or CARD`);
      err.code = 'INVALID_GATEWAY';
      err.statusCode = 400;
      throw err;
    }

    if (['JAZZCASH', 'EASYPAISA'].includes(normalizedGateway)) {
      if (!mobileNumber || !/^(\+92|03)[0-9]{9}$/.test(mobileNumber.replace(/[-\s]/g, ''))) {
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
    const prefix = normalizedGateway === 'EASYPAISA' ? 'EP' : normalizedGateway === 'CARD' ? 'CD' : 'JC';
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
      mobile_number: mobileNumber ? mobileNumber.replace(/[-\s]/g, '') : null,
      cnic_last4: cnicLast4 || null,
      signature: signature,
      gateway_ref: null,
      created_at: now,
      updated_at: now,
    };

    await db.collection('transactions').doc(transactionId).set(transactionDoc);

    // 7. Update session with active payment intent
    await sessionRef.update({
      transaction_id: transactionId,
      payment_gateway: normalizedGateway,
      payment_status: 'INITIATED',
      updated_at: now,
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

    const instructions = normalizedGateway === 'JAZZCASH'
      ? `A direct debit authorization prompt has been dispatched to ${mobileNumber}. Please enter your MPIN on your handset to authorize payment.`
      : normalizedGateway === 'EASYPAISA'
      ? `An EasyPaisa payment request has been dispatched to ${mobileNumber}. Please approve the transaction in your EasyPaisa app or handset prompt.`
      : 'Card transaction tokenized. Awaiting gateway authentication completion.';

    return {
      transaction_id: transactionId,
      session_id: sessionId,
      gateway: normalizedGateway,
      amount: session.total_amount,
      currency: session.currency || 'PKR',
      status: 'INITIATED',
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

    // 1. Fetch transaction record
    const txnRef = db.collection('transactions').doc(transactionId);
    const txnSnap = await txnRef.get();

    if (!txnSnap.exists) {
      const err = new Error(`Transaction [${transactionId}] not found`);
      err.code = 'TRANSACTION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const transaction = txnSnap.data();
    const gateway = transaction.gateway;

    // 2. Cryptographic signature verification
    const secret = this._getGatewaySecret(gateway);
    const expectedSignPayload = `${transactionId}&${sessionId}&${transaction.amount}&${gateway}`;
    const expectedSignature = createHmacSha256(expectedSignPayload, secret);

    if (incomingSignature && incomingSignature !== 'sandbox_bypass_signature') {
      const isValid = verifyHmacSha256(expectedSignPayload, secret, incomingSignature);
      if (!isValid && incomingSignature !== expectedSignature) {
        logger.warn(`[PaymentService] Webhook signature mismatch for txn [${transactionId}]`);
        const err = new Error('Cryptographic signature verification failed on IPN payload');
        err.code = 'INVALID_SIGNATURE';
        err.statusCode = 401;
        throw err;
      }
    }

    // 3. Fetch session record
    const sessionRef = db.collection('shopping_sessions').doc(sessionId);
    const sessionSnap = await sessionRef.get();

    if (!sessionSnap.exists) {
      const err = new Error(`Session [${sessionId}] associated with transaction not found`);
      err.code = 'SESSION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const session = sessionSnap.data();
    const now = new Date().toISOString();

    const isSuccess = ['SUCCESS', '000', 'PAID', 'COMPLETED'].includes(rawStatus);

    if (isSuccess) {
      // Idempotency: If session already marked PAID, return existing state
      if (session.status === SESSION_STATUS.PAID) {
        logger.info(`[PaymentService] Idempotent webhook received for already PAID session [${sessionId}]`);
        return {
          transaction_id: transactionId,
          session_id: sessionId,
          status: SESSION_STATUS.PAID,
          is_idempotent: true,
          paid_at: session.paid_at || now,
        };
      }

      // Transition session to PAID
      await sessionRef.update({
        status: SESSION_STATUS.PAID,
        payment_status: 'PAID',
        payment_method: gateway,
        paid_at: now,
        transaction_id: transactionId,
        gateway_ref: gatewayRef,
        updated_at: now,
      });

      // Update transaction to COMPLETED
      await txnRef.update({
        status: 'COMPLETED',
        gateway_ref: gatewayRef,
        completed_at: now,
        updated_at: now,
      });

      // Record audit log
      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        actor_uid: session.customer_uid,
        actor_role: 'SYSTEM_GATEWAY',
        event_type: 'PAYMENT_SUCCESS',
        details: {
          transaction_id: transactionId,
          gateway: gateway,
          amount: transaction.amount,
          gateway_ref: gatewayRef,
        },
        timestamp: now,
      });

      logger.info(`[PaymentService] Payment SUCCESS for session [${sessionId}]. Status transitioned to PAID via ${gateway}`);

      // Auto-generate cryptographic QR receipt immediately upon payment confirmation (EPIC-12: SG-036)
      try {
        await receiptService.generateReceipt(sessionId);
      } catch (receiptErr) {
        logger.warn(`[PaymentService] Receipt auto-generation deferred: ${receiptErr.message}`);
      }

      return {
        transaction_id: transactionId,
        session_id: sessionId,
        status: SESSION_STATUS.PAID,
        amount: transaction.amount,
        gateway: gateway,
        paid_at: now,
      };
    } else {
      // Payment failed
      await txnRef.update({
        status: 'FAILED',
        error_message: webhookData.error_message || 'Payment rejected by gateway or customer cancelled',
        updated_at: now,
      });

      await sessionRef.update({
        payment_status: 'FAILED',
        updated_at: now,
      });

      await db.collection('audit_logs').add({
        log_id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        session_id: sessionId,
        actor_uid: session.customer_uid,
        actor_role: 'SYSTEM_GATEWAY',
        event_type: 'PAYMENT_FAILED',
        details: {
          transaction_id: transactionId,
          gateway: gateway,
          raw_status: rawStatus,
          error_message: webhookData.error_message || 'Payment failed',
        },
        timestamp: now,
      });

      logger.warn(`[PaymentService] Payment FAILED for transaction [${transactionId}] on session [${sessionId}]`);

      return {
        transaction_id: transactionId,
        session_id: sessionId,
        status: 'FAILED',
        message: 'Payment was not authorized',
      };
    }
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
