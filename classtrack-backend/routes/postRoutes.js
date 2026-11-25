const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
// আপনার অথেন্টিকেশন মিডলওয়্যার এখানে ইনক্লুড করবেন (যেমন: req.user._id পাওয়ার জন্য)

// Like Route
router.post('/:id/like', async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user._id; // অথেন্টিকেটেড ইউজারের আইডি

    const post = await Post.findById(postId);
    
    // যদি অলরেডি ডিসলাইক করা থাকে, তা সরিয়ে দেবো
    post.dislikes = post.dislikes.filter(id => id.toString() !== userId.toString());

    // লাইক দেওয়া না থাকলে লাইক দেবো, আর করা থাকলে টগল করে সরিয়ে দেবো
    const index = post.likes.indexOf(userId);
    if (index === -1) {
      post.likes.push(userId);
    } else {
      post.likes.splice(index, 1);
    }

    await post.save();
    res.json({ success: true, likes: post.likes.length, dislikes: post.dislikes.length });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Dislike Route
router.post('/:id/dislike', async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user._id;

    const post = await Post.findById(postId);
    
    // যদি লাইক করা থাকে, তা সরিয়ে দেবো
    post.likes = post.likes.filter(id => id.toString() !== userId.toString());

    // ডিসলাইক দেওয়া না থাকলে দেবো, আর করা থাকলে সরিয়ে দেবো
    const index = post.dislikes.indexOf(userId);
    if (index === -1) {
      post.dislikes.push(userId);
    } else {
      post.dislikes.splice(index, 1);
    }

    await post.save();
    res.json({ success: true, likes: post.likes.length, dislikes: post.dislikes.length });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;