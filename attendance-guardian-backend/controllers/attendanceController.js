const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');

// Geofence Attendance Mark Controller
exports.markAttendance = async (req, res) => {
  try {
    const { subjectId, latitude, longitude, duration } = req.body;
    const userId = req.user._id || req.user.id;

    if (!subjectId) {
      return res.status(400).json({
        success: false,
        message: 'Subject ID is required',
      });
    }

    // Check whether the subject belongs to this user
    const subject = await Subject.findOne({
      _id: subjectId,
      userId,
    });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
      });
    }

    // Validate duration
    const durationMinutes = duration === undefined
  ? 45
  : Number(duration);

if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
  return res.status(400).json({
    success: false,
    message: 'Invalid class duration',
  });
}

    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid class duration',
      });
    }

    // Calculate period count (1 period = 45 minutes)
    const incrementValue = Math.max(
      1,
      Math.round(durationMinutes / 45)
    );

    // Today's start and end
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Check duplicate attendance
    const existingAttendance = await Attendance.findOne({
      userId,
      subjectId,
      date: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    });

    if (existingAttendance) {
      return res.status(400).json({
        success: false,
        message: 'Attendance already recorded for today!',
      });
    }

    // Create attendance record
    const newAttendance = new Attendance({
      userId,
      subjectId,
      latitude,
      longitude,
      status: 'Present',
      weight: incrementValue,
      date: new Date(),
    });

    await newAttendance.save();

    // Update subject attendance statistics
    const updatedSubject = await Subject.findOneAndUpdate(
      {
        _id: subjectId,
        userId,
      },
      {
        $inc: {
          attendedClasses: incrementValue,
          totalClasses: incrementValue,
        },
      },
      { new: true }
    );

    if (!updatedSubject) {
      await Attendance.findByIdAndDelete(newAttendance._id);

      return res.status(404).json({
        success: false,
        message: 'Subject not found during attendance update',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Attendance recorded successfully! (+${incrementValue} period${incrementValue > 1 ? 's' : ''})`,
      attendance: newAttendance,
      subject: updatedSubject,
    });

  } catch (error) {
    console.error('Mark Attendance Error:', error);

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};


// Attendance History বের করার কন্ট্রোলার
exports.getAttendanceHistory = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const history = await Attendance.find({ userId })
      .populate('subjectId', 'name code') // Subject-এর নাম ও কোড আনার জন্য
      .sort({ createdAt: -1 }); // নতুনগুলো আগে দেখাবে

    res.status(200).json(history);
  } catch (error) {
    console.error('Fetch History Error:', error);
    res.status(500).json({ message: 'Error fetching history', error: error.message });
  }
};