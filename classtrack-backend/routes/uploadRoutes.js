const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Upload = require('../models/Upload');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

const streamUpload = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      err ? reject(err) : resolve(result)
    );
    stream.end(buffer);
  });

// Upload file to Cloudinary
router.post('/', protect, upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file received' });
    }
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return res.status(500).json({ message: 'Cloudinary is not configured' });
    }

    const result = await streamUpload(req.file.buffer, {
      folder: `classtrack/${req.user._id}`,
      resource_type: 'auto',
    });

    const doc = await Upload.create({
      userId: req.user._id,
      originalName: req.file.originalname,
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });

    res.status(201).json(doc);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: 'Upload failed' });
  }
});

// My uploaded files
router.get('/', protect, async (req, res) => {
  try {
    const docs = await Upload.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete file (Cloudinary + DB)
router.delete('/:id', protect, async (req, res) => {
  try {
    const doc = await Upload.findOne({ _id: req.params.id, userId: req.user._id });
    if (!doc) return res.status(404).json({ message: 'File not found' });

    try {
      await cloudinary.uploader.destroy(doc.publicId, { resource_type: doc.resourceType || 'image' });
    } catch (e) {
      console.log('Cloudinary delete warning:', e.message);
    }

    await doc.deleteOne();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;