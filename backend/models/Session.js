const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  testId: { type: String },
  startTime: { type: Date },
  endTime: { type: Date },
  status: { type: String, enum: ['running','finished'], default: 'running' },
  riskScore: { type: Number, default: 0 },
  meta: { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('Session', SessionSchema);
