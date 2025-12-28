const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, unique: true, required: true },
  passwordHash: { type: String },
  role: { type: String, enum: ['student', 'teacher'], default: 'student' },
  faceDescriptor: { type: [Number], default: [] },
  lastLoginAt: { type: Date },
  loginCount: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
