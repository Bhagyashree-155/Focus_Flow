const mongoose = require('mongoose');

const MonitorEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
  type: { type: String, required: true }, // e.g., TAB_SWITCH, PASTE, COPY, FACE_MISSING
  ts: { type: Date, default: Date.now },
  meta: { type: Object, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('MonitorEvent', MonitorEventSchema);
