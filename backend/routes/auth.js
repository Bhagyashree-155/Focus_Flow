// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ ok: false, message: 'Email and password required' });
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash: hash, role });
    return res.json({ ok: true, userId: user._id, user: { id: user._id, name: user.name, role: user.role }});
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ ok: false, message: 'Email already registered' });
    }
    return res.status(400).json({ ok: false, message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ ok: false, message: 'Invalid credentials' });
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ ok: false, message: 'Invalid credentials' });
    await User.findByIdAndUpdate(user._id, { $inc: { loginCount: 1 }, lastLoginAt: new Date() });
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    return res.json({ ok: true, token, user: { id: user._id, name: user.name, role: user.role }});
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

// POST /api/auth/face - save face descriptor for user (enrollment)
router.post('/face', async (req, res) => {
  try {
    const { userId, descriptor } = req.body;
    if (!userId || !descriptor) return res.status(400).json({ ok:false, message: 'userId & descriptor required' });
    // Save descriptor array as-is
    const user = await User.findByIdAndUpdate(userId, { faceDescriptor: descriptor }, { new: true });
    if (!user) return res.status(404).json({ ok:false, message: 'User not found' });
    return res.json({ ok:true, userId: user._id });
  } catch (err) {
    return res.status(500).json({ ok:false, message: err.message });
  }
});

// GET /api/auth/descriptor/:userId - return stored descriptor
router.get('/descriptor/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).lean();
    if (!user) return res.status(404).json({ ok:false, message: 'User not found' });
    return res.json({ ok:true, descriptor: user.faceDescriptor || [] });
  } catch (err) {
    return res.status(500).json({ ok:false, message: err.message });
  }
});

// GET /api/auth/user/:id - fetch basic user info
router.get('/user/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id, { passwordHash: 0 }).lean();
    if (!user) return res.status(404).json({ ok:false, message: 'User not found' });
    return res.json({ ok:true, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    return res.status(500).json({ ok:false, message: err.message });
  }
});

// POST /api/auth/update-name - update display name
router.post('/update-name', async (req, res) => {
  try {
    const { userId, name } = req.body;
    if (!userId || !name) return res.status(400).json({ ok:false, message: 'userId & name required' });
    const user = await User.findByIdAndUpdate(userId, { name }, { new: true });
    if (!user) return res.status(404).json({ ok:false, message: 'User not found' });
    return res.json({ ok:true, user: { id: user._id, name: user.name } });
  } catch (err) {
    return res.status(500).json({ ok:false, message: err.message });
  }
});

// List users (basic admin/diagnostic)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 }).lean();
    return res.json({ ok: true, users });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

// Temporary admin: promote/demote role by email
router.get('/promote', async (req, res) => {
  try {
    const { email, role } = req.query;
    if (!email || !role) return res.status(400).json({ ok: false, message: 'email and role required' });
    if (!['student','teacher'].includes(role)) return res.status(400).json({ ok: false, message: 'invalid role' });
    const user = await User.findOneAndUpdate({ email }, { role }, { new: true });
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    return res.json({ ok: true, user: { id: user._id, email: user.email, role: user.role } });
  } catch (err) {
    return res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
