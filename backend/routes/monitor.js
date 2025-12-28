const express = require('express');
const MonitorEvent = require('../models/MonitorEvent');
const Session = require('../models/Session');
const User = require('../models/User');

const router = express.Router();

// ingest an event
router.post('/event', async (req, res) => {
  try {
    const { userId, sessionId, type, meta } = req.body;
    const ev = await MonitorEvent.create({ userId, sessionId, type, meta });
    // simple scoring example
    let scoreInc = 0;
    if (type === 'PASTE') scoreInc = 20;
    else if (type === 'TAB_SWITCH') scoreInc = 5;
    else scoreInc = 1;
    if (sessionId) await Session.findByIdAndUpdate(sessionId, { $inc: { riskScore: scoreInc }});
    // emit to teacher room via socket
    const io = req.app.get('io');
    let userName = null;
    try {
      if (userId) {
        const u = await User.findById(userId, { name: 1 }).lean();
        userName = u?.name || null;
      }
    } catch (_) { /* ignore */ }
    io.to('teacher-room').emit('student-alert', { userId, userName, sessionId, type, meta, ts: new Date() });
    res.json({ ok: true, ev });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
