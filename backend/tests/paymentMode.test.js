process.env.NODE_ENV = 'test';
process.env.USE_MOCK_DB = 'true';
const assert = require('node:assert/strict');
const paymentService = require('../src/services/payment.service');

delete process.env.PAYMENT_MODE;
assert.equal(paymentService.paymentMode(), 'live', 'defaults to live (wait for signed IPN)');
process.env.PAYMENT_MODE = 'Sandbox';
assert.equal(paymentService.paymentMode(), 'sandbox');
process.env.PAYMENT_MODE = 'anything-else';
assert.equal(paymentService.paymentMode(), 'live', 'unknown values never enable the simulated gateway');
console.log('✅ PAYMENT_MODE selection tests passed');
