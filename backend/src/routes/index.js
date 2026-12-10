const express = require('express');
const router = express.Router();
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const productRoutes = require('./product.routes');
const sessionRoutes = require('./session.routes');
const checkoutRoutes = require('./checkout.routes');
const paymentRoutes = require('./payment.routes');
const cashierRoutes = require('./cashier.routes');
const receiptRoutes = require('./receipt.routes');
const gateRoutes = require('./gate.routes');
const managerRoutes = require('./manager.routes');

// Mount sub-routers
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/tax-rates', require('./tax.routes'));
router.use('/sessions', sessionRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/payments', paymentRoutes);
router.use('/cashier', cashierRoutes);
router.use('/receipts', receiptRoutes);
router.use('/gate', gateRoutes);
router.use('/manager', managerRoutes);

module.exports = router;
