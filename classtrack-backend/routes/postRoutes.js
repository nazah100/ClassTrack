const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const { protect } = require('../middleware/authMiddleware'); // <-- Step 0 er path onujayi milao

const summary = (post, userId) => {
  const uid = String(userId);
  const liked = post.likes.some((id) => String(id) === uid);
  const disliked = post.dislikes.some((id) => String(id) === uid);
  return {
    success: true,
    postId: post._id,
    likes: post.likes.length,
    dislikes: post.dislikes.length,
    myVote: liked ? 'like' : disliked ? 'dislike' : null,
  };
};

// Default post khuje ba toiri kore (app er jonno)
router.get('/default', protect, async (req, res) => {
  try {
    let post = await Post.findOne({ title: 'Class Discussion' });
    if (!post) {
      post = await Post.create({
        title: 'Class Discussion',
        content: 'General class discussion post',
        likes: [],
        dislikes: [],
      });
    }
    res.json(summary(post, req.user._id));
  } catch (err) {
    console.error('Default post error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Post er current like/dislike (live refresh er jonno)
router.get('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(summary(post, req.user._id));
  } catch (err) {
    res.status(400).json({ message: 'Invalid post id' });
  }
});

// Like (toggle)
router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const uid = String(req.user._id);
    post.dislikes = post.dislikes.filter((id) => String(id) !== uid);

    const has = post.likes.some((id) => String(id) === uid);
    post.likes = has
      ? post.likes.filter((id) => String(id) !== uid)
      : [...post.likes, req.user._id];

    await post.save();
    res.json(summary(post, req.user._id));
  } catch (err) {
    console.error('Like error:', err);
    res.status(400).json({ message: 'Invalid request' });
  }
});

// Dislike (toggle)
router.post('/:id/dislike', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const uid = String(req.user._id);
    post.likes = post.likes.filter((id) => String(id) !== uid);

    const has = post.dislikes.some((id) => String(id) === uid);
    post.dislikes = has
      ? post.dislikes.filter((id) => String(id) !== uid)
      : [...post.dislikes, req.user._id];

    await post.save();
    res.json(summary(post, req.user._id));
  } catch (err) {
    console.error('Dislike error:', err);
    res.status(400).json({ message: 'Invalid request' });
  }
});

module.exports = router;