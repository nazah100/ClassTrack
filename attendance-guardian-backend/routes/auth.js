
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const router = express.Router();

// Gmail transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD
  }
});

// Real-time username availability check
router.get('/check-username', async (req, res) => {
  try {
    const u = String(req.query.u || '').trim();

    if (u.length < 3) {
      return res.json({ available: false, message: 'Atleast 3 characters required' });
    }

    const escaped = u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await User.findOne({
      username: new RegExp('^' + escaped + '$', 'i'),
    }).select('_id');

    res.json({
      available: !existing,
      message: existing ? 'Username is not available' : 'Username is available',
    });
  } catch (err) {
    res.status(500).json({ available: false, message: 'Impossible to check username availability' });
  }
});

// Register Route
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: 'Username, email and password are required.'
      });
    }

    if (!process.env.EMAIL_USER ||
        !process.env.EMAIL_APP_PASSWORD ||
        !process.env.BACKEND_PUBLIC_URL) {
      return res.status(500).json({
        message: 'Email verification is not configured on the server.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'User already exists!'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const verificationTokenHash = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    const newUser = new User({
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: role || 'Student',
      isVerified: false,
      verificationTokenHash,
      verificationTokenExpires: Date.now() + 30 * 60 * 1000
    });

    await newUser.save();

    // Create verification link
    const baseUrl = process.env.BACKEND_PUBLIC_URL.replace(/\/+$/, '');

    const verificationLink =
      `${baseUrl}/api/auth/verify-email?token=${verificationToken}`;

    try {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: normalizedEmail,
        subject: 'Verify Your Attendance Guardian Account',
        html: `
          <h2>Welcome to Attendance Guardian!</h2>
          <p>Please click the button below to verify your email address.</p>
          <a href="${verificationLink}"
             style="background:#0284c7;color:white;padding:12px 20px;
             text-decoration:none;border-radius:5px;">
             Verify Email
          </a>
          <p>This link will expire in 30 minutes.</p>
        `
      });
    } catch (emailError) {
      await User.deleteOne({ _id: newUser._id });
      throw emailError;
    }

    res.status(201).json({
      message: 'Registration successful! Please check your email to verify your account.'
    });

  } catch (err) {
    console.error('Registration error:', err);

    res.status(500).json({
      message: 'Registration failed. Please try again.'
    });
  }
});

// Verify Email Route
router.get('/verify-email', async (req, res) => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      return res.status(400).send('Invalid verification link.');
    }

    const verificationTokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      verificationTokenHash,
      verificationTokenExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).send(
        'Verification link is invalid or expired.'
      );
    }

    user.isVerified = true;
    user.verificationTokenHash = null;
    user.verificationTokenExpires = null;

    await user.save();

    res.send(`
      <h2>Email Verified Successfully!</h2>
      <p>Your Attendance Guardian account is now verified.</p>
      <p>You can return to the app and log in.</p>
    `);

  } catch (err) {
    console.error('Email verification error:', err);
    res.status(500).send('Something went wrong. Please try again.');
  }
});

// Login Route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user) {
      return res.status(400).json({
        message: 'User not found!'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: 'Invalid credentials!'
      });
    }

    // Block new accounts until email verification
    // Old accounts without this field remain accessible.
    if (user.isVerified === false) {
      return res.status(403).json({
        message: 'Please verify your email before logging in.'
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login error:', err);

    res.status(500).json({
      message: 'Login failed.'
    });
  }
});

// Get Logged-in User Profile
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'secretkey'
    );

    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    res.json(user);

  } catch (error) {
    res.status(401).json({
      message: 'Invalid or expired token'
    });
  }
});

module.exports = router;
