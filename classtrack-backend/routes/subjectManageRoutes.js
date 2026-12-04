const express = require('express');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Rating = require('../models/Rating');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Edit subject details
router.put('/:id', protect, async (req, res) => {
  try {
    const { name, code, teacher, classType, semester, targetPercentage } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ message: 'Subject name cannot be empty' });
      }
      updates.name = String(name).trim();
    }

    if (code !== undefined) {
      if (!String(code).trim()) {
        return res.status(400).json({ message: 'Subject code cannot be empty' });
      }
      updates.code = String(code).trim();
    }

    if (teacher !== undefined) updates.teacher = String(teacher).trim();
    if (classType !== undefined) updates.classType = classType;
    if (semester !== undefined) updates.semester = semester;

    if (targetPercentage !== undefined) {
      const t = Number(targetPercentage);
      if (!Number.isFinite(t) || t < 1 || t > 100) {
        return res.status(400).json({ message: 'Target must be between 1 and 100' });
      }
      updates.targetPercentage = t;
    }

    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      updates,
      { returnDocument: 'after' }
    );

    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    res.json({ success: true, subject });
  } catch (err) {
    console.error('Edit subject error:', err);
    res.status(400).json({ message: 'Could not update subject' });
  }
});

// Delete subject (and its attendance history + ratings)
router.delete('/:id', protect, async (req, res) => {
  try {
    const subject = await Subject.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    await Attendance.deleteMany({ subjectId: subject._id });
    await Rating.deleteMany({ subjectId: subject._id });

    res.json({ success: true, message: 'Subject deleted' });
  } catch (err) {
    console.error('Delete subject error:', err);
    res.status(400).json({ message: 'Could not delete subject' });
  }
});

module.exports = router;