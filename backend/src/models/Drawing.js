/**
 * Drawing Mongoose Model
 * Stores hand-gesture drawings as base64-encoded PNG images
 */

const mongoose = require('mongoose');

const drawingSchema = new mongoose.Schema(
  {
    // Reference to the User who created this drawing
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Store username directly (denormalized) for easy display without joins
    username: {
      type: String,
      required: true,
    },

    // The actual drawing stored as a base64 PNG data URI
    // e.g. "data:image/png;base64,iVBORw0KGgo..."
    imageData: {
      type: String,
      required: [true, 'Image data is required'],
    },

    // Optional user-provided title for the drawing
    title: {
      type: String,
      default: 'Untitled Drawing',
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    // Whether this drawing appears in the public gallery
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  {
    // createdAt = when drawing was saved, updatedAt = last modification
    timestamps: true,
  }
);


// Index for fast queries by user
drawingSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Drawing', drawingSchema);
