const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Rating = require('../models/Rating');
const { protect } = require('../middleware/authMiddleware');

// Rating dao / update koro
router.post('/', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { subjectId, stars } = req.body;
    const s = Number(stars);

    if (!mongoose.isValidObjectId(subjectId) || !Number.isInteger(s) || s < 1 || s > 5) {
      return res.status(400).json({ message: 'subjectId and stars (1-5) required' });
    }

    await Rating.findOneAndUpdate(
      { userId, subjectId },
      { $set: { stars: s } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ message: 'Rating saved' });
  } catch (error) {
    console.error('Rating Save Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Average + count + amar rating
router.get('/:subjectId', protect, async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;
    const { subjectId } = req.params;

    if (!mongoose.isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Invalid subject id' });
    }

    const [agg] = await Rating.aggregate([
      { $match: { subjectId: new mongoose.Types.ObjectId(subjectId) } },
      { $group: { _id: null, average: { $avg: '$stars' }, count: { $sum: 1 } } },
    ]);

    const mine = await Rating.findOne({ userId, subjectId }).select('stars');

    res.status(200).json({
      average: agg ? Number(agg.average.toFixed(1)) : 0,
      count: agg ? agg.count : 0,
      mine: mine ? mine.stars : 0,
    });
  } catch (error) {
    console.error('Rating Fetch Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;