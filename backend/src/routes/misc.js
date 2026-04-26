const express = require('express');
const router = express.Router();
const Log = require('../models/Log');
const { getSetting, setSetting } = require('../models/Settings');

// ── GET /api/logs ─────────────────────────────────────────────
router.get('/logs', async (req, res) => {
  try {
    const { event, status, page = 1, limit = 100 } = req.query;
    const filter = {};
    if (event && event !== 'all') filter.event = event;
    if (status && status !== 'all') filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      Log.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Log.countDocuments(filter),
    ]);
    res.json({ logs, total });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

// ── GET /api/settings ─────────────────────────────────────────
router.get('/settings', async (req, res) => {
  const autoSend = await getSetting('auto_send', false);
  res.json({ auto_send: autoSend });
});

// ── POST /api/settings ────────────────────────────────────────
router.post('/settings', async (req, res) => {
  const { auto_send } = req.body;
  if (typeof auto_send !== 'boolean') {
    return res.status(400).json({ error: 'auto_send must be boolean' });
  }
  await setSetting('auto_send', auto_send);
  res.json({ success: true, auto_send });
});

module.exports = router;
