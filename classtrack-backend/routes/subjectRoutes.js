
const express = require('express');
const router = express.Router();

const {
  createSubject,
  getSubjects,
} = require('../controllers/subjectController');

const { protect } = require('../middleware/authMiddleware');
const Subject = require('../models/Subject');

// Create subject
router.post('/', protect, createSubject);

// Get logged-in user's subjects
router.get('/', protect, getSubjects);

// Update subject, attendance and weekly routine
router.put('/update/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const userId = req.user ? req.user._id || req.user.id : null;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User unauthorized',
      });
    }

  const allowedFields = [
  'totalClasses',
  'attendedClasses',
  'routineDays',
  'classTime',
  'duration',
  'routine',
  'teacher',
  'classType',
  'semester',
  'targetPercentage',
];
    const updateData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (
      updateData.routine !== undefined &&
      !Array.isArray(updateData.routine)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Routine must be an array',
      });
    }

    const updatedSubject = await Subject.findOneAndUpdate(
      { _id: id, userId },
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedSubject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      data: updatedSubject,
    });
  } catch (error) {
    console.error('Subject Update Error:', error);

    res.status(500).json({
      success: false,
      message: 'Server error during update',
      error: error.message,
    });
  }
});

module.exports = router;
