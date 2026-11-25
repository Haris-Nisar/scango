const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

// Register / Initialize user profile
router.post('/register-profile', (req, res, next) => authController.registerProfile(req, res, next));

// Staff / Admin Login Endpoint
router.post('/login', (req, res, next) => authController.login(req, res, next));
router.post('/staff-login', (req, res, next) => authController.login(req, res, next));

// Fetch profile by UID
router.get('/profile/:uid', (req, res, next) => authController.getProfile(req, res, next));

module.exports = router;
