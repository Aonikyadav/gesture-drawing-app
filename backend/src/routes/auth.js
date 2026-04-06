/**
 * Auth Routes
 * /api/auth/*
 */

const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// POST /api/auth/register — Create new account
router.post('/register', register);

// POST /api/auth/login — Login and receive JWT
router.post('/login', login);

// GET /api/auth/me — Get currently logged-in user (protected)
router.get('/me', authMiddleware, getMe);

module.exports = router;
