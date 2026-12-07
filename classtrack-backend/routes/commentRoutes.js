const express = require('express');
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(protect);

const uid = (req) => req.user._id || req.user.id;

// GET latest comments + replies of a post (oldest first)
router.get('/:postId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.postId)) {
      return res.status(400).json({ success: false, message: 'Invalid post id' });
    }
    const comments = await Comment.find({ postId: req.params.postId })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, comments: comments.reverse() });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// POST new comment or reply -> save -> broadcast live
router.post('/:postId', async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ success: false, message: 'Comment is empty' });
    if (!mongoose.isValidObjectId(req.params.postId)) {
      return res.status(400).json({ success: false, message: 'Invalid post id' });
    }

    let parentId = null;
    if (req.body.parentId) {
      if (!mongoose.isValidObjectId(req.body.parentId)) {
        return res.status(400).json({ success: false, message: 'Invalid parent id' });
      }
      const parent = await Comment.findById(req.body.parentId);
      if (!parent || String(parent.postId) !== String(req.params.postId)) {
        return res.status(404).json({ success: false, message: 'Parent comment not found' });
      }
      // only one level: reply to a reply goes under the top comment
      parentId = parent.parentId || parent._id;
    }

    const comment = await Comment.create({
      postId: req.params.postId,
      parentId,
      userId: uid(req),
      username: req.user.username || req.user.name || 'User',
      text,
    });

    const io = req.app.get('io');
    if (io) io.to(String(req.params.postId)).emit('comment:new', comment);

    res.status(201).json({ success: true, comment });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// DELETE own comment (and its replies) -> broadcast
router.delete('/:id', async (req, res) => {
  try {
    const c = await Comment.findById(req.params.id);
    if (!c) return res.status(404).json({ success: false, message: 'Not found' });
    if (String(c.userId) !== String(uid(req))) {
      return res.status(403).json({ success: false, message: 'Not your comment' });
    }

    const replies = await Comment.find({ parentId: c._id }).select('_id').lean();
    await Comment.deleteMany({ parentId: c._id });
    await c.deleteOne();

    const io = req.app.get('io');
    if (io) {
      const room = String(c.postId);
      replies.forEach((r) => io.to(room).emit('comment:deleted', { _id: String(r._id) }));
      io.to(room).emit('comment:deleted', { _id: String(c._id) });
    }

    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;