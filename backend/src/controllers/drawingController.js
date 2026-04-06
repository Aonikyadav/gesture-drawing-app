/**
 * Drawing Controller
 * Handles saving, retrieving, and deleting gesture drawings
 */

const Drawing = require('../models/Drawing');

// ─── POST /api/drawings ───────────────────────────────────────────────────────
// Save a new drawing (base64 PNG from canvas)
const saveDrawing = async (req, res) => {
  try {
    const { imageData, title, isPublic } = req.body;

    // Validate that image data was provided
    if (!imageData) {
      return res.status(400).json({ message: 'Image data is required.' });
    }

    // Basic check that it's a valid data URI
    if (!imageData.startsWith('data:image/')) {
      return res.status(400).json({ message: 'Invalid image format.' });
    }

    const drawing = await Drawing.create({
      userId: req.user.id,           // from authMiddleware
      username: req.user.username,   // denormalized for display
      imageData,
      title: title || 'Untitled Drawing',
      isPublic: isPublic !== undefined ? isPublic : true,
    });

    res.status(201).json({
      message: 'Drawing saved! 🎨',
      drawing: {
        id: drawing._id,
        title: drawing.title,
        createdAt: drawing.createdAt,
        isPublic: drawing.isPublic,
      },
    });
  } catch (err) {
    console.error('Save drawing error:', err.message);
    res.status(500).json({ message: 'Failed to save drawing.' });
  }
};

// ─── GET /api/drawings/my ─────────────────────────────────────────────────────
// Get all drawings for the logged-in user
const getMyDrawings = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const drawings = await Drawing
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 }) // newest first
      .skip(skip)
      .limit(limit)
      .select('title imageData createdAt isPublic'); // select relevant fields

    const total = await Drawing.countDocuments({ userId: req.user.id });

    res.json({
      drawings,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('Get drawings error:', err.message);
    res.status(500).json({ message: 'Failed to fetch drawings.' });
  }
};

// ─── GET /api/drawings/public ─────────────────────────────────────────────────
// Get all public drawings for the gallery (no auth required)
const getPublicDrawings = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const drawings = await Drawing
      .find({ isPublic: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('title imageData createdAt username');

    const total = await Drawing.countDocuments({ isPublic: true });

    res.json({
      drawings,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('Get public drawings error:', err.message);
    res.status(500).json({ message: 'Failed to fetch public drawings.' });
  }
};

// ─── DELETE /api/drawings/:id ─────────────────────────────────────────────────
// Delete a specific drawing (only the owner can delete)
const deleteDrawing = async (req, res) => {
  try {
    const drawing = await Drawing.findById(req.params.id);

    if (!drawing) {
      return res.status(404).json({ message: 'Drawing not found.' });
    }

    // Only the owner can delete their drawing
    if (drawing.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this drawing.' });
    }

    await Drawing.findByIdAndDelete(req.params.id);
    res.json({ message: 'Drawing deleted.' });
  } catch (err) {
    console.error('Delete drawing error:', err.message);
    res.status(500).json({ message: 'Failed to delete drawing.' });
  }
};

module.exports = { saveDrawing, getMyDrawings, getPublicDrawings, deleteDrawing };
