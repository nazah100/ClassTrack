const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
  },
  { timestamps: true }
);

// Ek user ek subject-e ekbar-i rating dite pare (abar dile update hoy)
ratingSchema.index({ userId: 1, subjectId: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);