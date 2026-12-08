const { db } = require('../config/firebase');
const logger = require('../config/logger');
const paymentService = require('./payment.service');
const { createHmacSha256 } = require('../utils/cryptoHelper');

/**
 * Deterministic Payment Gateway Sandbox Adapter for Academic Testing & Demonstrations
 * Reference: docs/FEATURE_TICKETS.md SG-032 & PRD Section 20
 */
class SandboxPaymentAdapter {
  constructor() {
    this.supportedOutcomes = Object.freeze([
      'SUCCESS',
      'INSUFFICIENT_FUNDS',
      'INVALID_PIN',
      'USER_CANCELLED',
      'TIMEOUT',
    ]);
  }

  /**
   * Evaluates deterministic outcome based on test phone number pattern
   * @param {string} phone
   * @returns {string} Simulated outcome
   */
  evaluateMagicNumber(phone) {
    if (!phone) return 'SUCCESS';
    const clean = phone.replace(/[-\s]/g, '');
    if (clean.endsWith('999') || clean.endsWith('9999')) return 'INSUFFICIENT_FUNDS';
    if (clean.endsWith('888') || clean.endsWith('8888')) return 'TIMEOUT';
    if (clean.endsWith('777') || clean.endsWith('7777')) return 'INVALID_PIN';
    if (clean.endsWith('000') || clean.endsWith('0000')) return 'USER_CANCELLED';
    return 'SUCCESS';
  }

  /**
   * Simulates an asynchronous IPN callback from JazzCash or EasyPaisa
   * Computes a valid cryptographic HMAC signature and forwards to paymentService
   * @param {Object} params
   * @param {string} params.transactionId
   * @param {string} [params.outcome='SUCCESS']
   * @param {string} [params.gatewayRef]
   */
  async simulateWebhookCallback({ transactionId, outcome = 'SUCCESS', gatewayRef }) {
    if (!transactionId) {
      const err = new Error('transaction_id is required to simulate payment callback');
      err.code = 'VALIDATION_FAILED';
      err.statusCode = 400;
      throw err;
    }

    const normalizedOutcome = outcome.toUpperCase();
    if (!this.supportedOutcomes.includes(normalizedOutcome)) {
      const err = new Error(`Unsupported simulation outcome '${outcome}'. Must be one of: ${this.supportedOutcomes.join(', ')}`);
      err.code = 'INVALID_SIMULATION_OUTCOME';
      err.statusCode = 400;
      throw err;
    }

    // 1. Look up transaction
    const txnSnap = await db.collection('transactions').doc(transactionId).get();
    if (!txnSnap.exists) {
      const err = new Error(`Transaction [${transactionId}] not found`);
      err.code = 'TRANSACTION_NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const transaction = txnSnap.data();
    const sessionId = transaction.session_id;
    const gateway = transaction.gateway;
    const amount = transaction.amount;

    // 2. Compute authentic HMAC-SHA256 signature using internal gateway secret
    const secret = paymentService._getGatewaySecret(gateway);
    const isSuccess = normalizedOutcome === 'SUCCESS';
    const ref = gatewayRef || `SANDBOX-GW-REF-${Date.now()}`;
    const status = isSuccess ? 'SUCCESS' : 'FAILED';
    const signature = createHmacSha256(JSON.stringify([transactionId, sessionId, amount, gateway, status, ref]), secret);

    let errorMessage = null;
    if (!isSuccess) {
      switch (normalizedOutcome) {
        case 'INSUFFICIENT_FUNDS':
          errorMessage = 'Customer account has insufficient funds to complete transaction (Code: 112)';
          break;
        case 'INVALID_PIN':
          errorMessage = 'Customer entered an incorrect MPIN (Code: 121)';
          break;
        case 'TIMEOUT':
          errorMessage = 'Authorization request timed out on customer handset (Code: 130)';
          break;
        case 'USER_CANCELLED':
          errorMessage = 'Customer declined the USSD authorization prompt (Code: 140)';
          break;
        default:
          errorMessage = 'Transaction rejected by gateway simulation';
      }
    }

    logger.info(`[SandboxAdapter] Simulating ${gateway} IPN callback for [${transactionId}] with outcome: ${normalizedOutcome}`);

    // 3. Dispatch to standard production IPN webhook handler
    const webhookPayload = {
      transaction_id: transactionId,
      session_id: sessionId,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      amount: amount,
      signature: signature,
      gateway_ref: ref,
      error_message: errorMessage,
      simulated: true,
      simulated_outcome: normalizedOutcome,
    };

    const webhookResult = await paymentService.processPaymentWebhook(webhookPayload);

    return {
      simulation_outcome: normalizedOutcome,
      transaction_id: transactionId,
      session_id: sessionId,
      gateway: gateway,
      is_success: isSuccess,
      error_message: errorMessage,
      webhook_result: webhookResult,
    };
  }

  /**
   * One-Step Instant Pay for academic testing and committee demos
   * Automatically initiates and settles direct debit in a single atomic call
   * @param {Object} params
   * @param {string} params.sessionId
   * @param {string} params.customerUid
   * @param {string} [params.gateway='JAZZCASH']
   * @param {string} [params.mobileNumber='03221111111']
   * @param {string} [params.outcome='SUCCESS']
   */
  async instantPay({
    sessionId,
    customerUid,
    gateway = 'JAZZCASH',
    mobileNumber = '03221111111',
    outcome,
  }) {
    // 1. Determine outcome (use explicit outcome or evaluate magic test number)
    const simulatedOutcome = outcome || this.evaluateMagicNumber(mobileNumber);

    // 2. Initiate standard online payment
    const initiation = await paymentService.initiateOnlinePayment({
      sessionId,
      customerUid,
      gateway,
      mobileNumber,
    });

    // 3. Immediately settle via simulated HMAC webhook
    const simulationResult = await this.simulateWebhookCallback({
      transactionId: initiation.transaction_id,
      outcome: simulatedOutcome,
    });

    return {
      success: simulationResult.is_success,
      transaction_id: initiation.transaction_id,
      session_id: sessionId,
      gateway: initiation.gateway,
      amount: initiation.amount,
      outcome: simulatedOutcome,
      error_message: simulationResult.error_message,
      session_status: simulationResult.webhook_result.status,
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = new SandboxPaymentAdapter();
