const mongoose = require('mongoose');

const uploadSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: String,
    url: String,
    publicId: String,
    resourceType: String,
    mimeType: String,
    size: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Upload', uploadSchema);