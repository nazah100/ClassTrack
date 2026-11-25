const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true },

  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },

  password: { type: String, required: true },

  role: {
    type: String,
    enum: ['Student', 'Teacher'],
    default: 'Student'
  },

  // New fields for email verification
  isVerified: { type: Boolean, default: false },
  verificationTokenHash: { type: String, default: null },
  verificationTokenExpires: { type: Date, default: null }
});

module.exports = mongoose.model('User', userSchema);