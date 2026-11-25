const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    periods: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    totalClasses: {
      type: Number,
      default: 0,
    },
    attendedClasses: {
      type: Number,
      default: 0,
    },

    // Old fields kept for backward compatibility
    classTime: {
      type: String,
      default: '10:40 AM',
    },
    routineDays: [
      {
        type: String,
      },
    ],
    duration: {
      type: Number,
      default: 45,
    },

    // New day-wise weekly routine
    routine: {
      type: [routineSchema],
      default: [],
    },

    // Teacher name (typed by student)
    teacher: {
      type: String,
      trim: true,
      default: '',
    },

    // New fields
    classType: {
      type: String,
      default: 'Theory',
    },
    semester: {
      type: String,
      default: '',
    },
    targetPercentage: {
      type: Number,
      default: 75,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subject', subjectSchema);