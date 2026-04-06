/**
 * Drawing Routes
 * /api/drawings/*
 */

const express = require('express');
const router = express.Router();
const {
  saveDrawing,
  getMyDrawings,
  getPublicDrawings,
  deleteDrawing,
} = require('../controllers/drawingController');
const authMiddleware = require('../middleware/authMiddleware');

// GET /api/drawings/public — Public gallery (no auth needed)
router.get('/public', getPublicDrawings);

// GET /api/drawings/my — Get logged-in user's drawings (protected)
router.get('/my', authMiddleware, getMyDrawings);

// POST /api/drawings — Save a new drawing (protected)
router.post('/', authMiddleware, saveDrawing);

// DELETE /api/drawings/:id — Delete a drawing (protected, owner only)
router.delete('/:id', authMiddleware, deleteDrawing);

module.exports = router;
