/**
 * User Mongoose Model
 * Stores user credentials for JWT authentication
 */


const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // Username must be unique across all users
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
    },

    // Email must be unique and is stored in lowercase
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Hashed password — never store plain text passwords!
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
    },
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
