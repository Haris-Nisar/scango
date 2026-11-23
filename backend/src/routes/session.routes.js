/**
 * Shopping Session Routes
 * Base path: /api/v1/sessions
 * All session operations require valid JWT Bearer token authentication.
 */

const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/session.controller');
const { verifyAuth } = require('../middlewares/auth.middleware');

// Protect all session endpoints with Firebase ID token verification
router.use(verifyAuth);

// POST /api/v1/sessions/start - Initialize shopping session
router.post('/start', (req, res, next) => sessionController.startSession(req, res, next));

// GET /api/v1/sessions/active - Get authenticated customer's ongoing session
router.get('/active', (req, res, next) => sessionController.getActiveSession(req, res, next));

// GET /api/v1/sessions/:id - Get session details by ID
router.get('/:id', (req, res, next) => sessionController.getSessionById(req, res, next));

module.exports = router;
