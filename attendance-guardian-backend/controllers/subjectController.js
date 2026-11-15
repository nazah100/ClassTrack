
const Subject = require('../models/Subject');

// 1. Create a new subject
exports.createSubject = async (req, res) => {
  try {
    const {
      name,
      code,
      totalClasses,
      attendedClasses,
      classTime,
      routineDays,
      duration,
      routine,
    } = req.body;

    const userId = req.user ? req.user._id || req.user.id : null;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User unauthorized',
      });
    }

    const newSubject = new Subject({
      userId,
      name,
      code,
      totalClasses: Number(totalClasses) || 0,
      attendedClasses: Number(attendedClasses) || 0,
      classTime: classTime || '10:00 AM',
      routineDays: routineDays || [],
      duration: Number(duration) || 45,
      routine: Array.isArray(routine) ? routine : [],
    });

    const savedSubject = await newSubject.save();

    res.status(201).json({
      success: true,
      message: 'Subject added successfully!',
      subject: savedSubject,
    });
  } catch (error) {
    console.error('Create Subject Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// 2. Get all subjects of the logged-in user
exports.getSubjects = async (req, res) => {
  try {
    const userId = req.user ? req.user._id || req.user.id : null;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User unauthorized',
      });
    }

    const subjects = await Subject.find({ userId });

    res.status(200).json(subjects);
  } catch (error) {
    console.error('Get Subjects Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};
