const express = require('express');
const router = express.Router();
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');

// Mount sub-routers
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);

module.exports = router;
