const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

const { verifyAuth } = require('../middlewares/auth.middleware');

// Register / Initialize user profile
router.post('/register-profile', verifyAuth, (req, res, next) => authController.registerProfile(req, res, next));

// Staff / Admin Login Endpoint
router.post('/login', (req, res, next) => authController.login(req, res, next));
router.post('/staff-login', (req, res, next) => authController.login(req, res, next));

// Fetch profile by UID
router.get('/profile/:uid', verifyAuth, (req, res, next) => authController.getProfile(req, res, next));

// In-App OTP Password Recovery (FR01-08 to FR01-11)
router.post('/password-reset/request-otp', (req, res, next) => authController.requestPasswordResetOtp(req, res, next));
router.post('/password-reset/verify-otp', (req, res, next) => authController.verifyPasswordResetOtp(req, res, next));
router.post('/password-reset/confirm', (req, res, next) => authController.confirmPasswordReset(req, res, next));

module.exports = router;
