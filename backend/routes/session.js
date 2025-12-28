const express = require('express');
const Session = require('../models/Session');
const router = express.Router();

// start a session
router.post('/start', async (req, res) => {
  try {
    const { userId, testId } = req.body;
    const session = await Session.create({ userId, testId, startTime: new Date(), status: 'running' });
    res.json({ ok: true, session });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// finish a session
router.post('/:id/finish', async (req, res) => {
  try {
    const s = await Session.findByIdAndUpdate(req.params.id, { status: 'finished', endTime: new Date() }, { new: true });
    res.json({ ok: true, session: s });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

module.exports = router;
