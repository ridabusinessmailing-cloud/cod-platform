const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Log = require('../models/Log');
const { sendWhatsApp, THANK_YOU_MESSAGE } = require('../services/whatsapp');

// Rate limiter for WhatsApp sends (30 messages per minute max)
const sendQueue = { count: 0, resetAt: Date.now() + 60000 };
function checkRateLimit() {
  if (Date.now() > sendQueue.resetAt) {
    sendQueue.count = 0;
    sendQueue.resetAt = Date.now() + 60000;
  }
  const limit = parseInt(process.env.RATE_LIMIT_MAX || '30');
  if (sendQueue.count >= limit) return false;
  sendQueue.count++;
  return true;
}

// ── GET /api/orders ──────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { status, search, from, to, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (status && status !== 'all') filter.status = status;
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) filter.createdAt.$lte = new Date(new Date(to).setHours(23, 59, 59));
    }
    if (search) {
      filter.$or = [
        { full_name: { $regex: search, $options: 'i' } },
        { phone_number: { $regex: search, $options: 'i' } },
        { order_id: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Order.countDocuments(filter),
    ]);

    res.json({ orders, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    console.error('[Orders] GET error:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// ── GET /api/orders/stats ──────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [total, confirmed, pending, delivered, sentToday] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'confirmed' }),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({
        message_sent: true,
        message_sent_at: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
    ]);
    res.json({ total, confirmed, pending, delivered, sentToday });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ── POST /api/orders/send-whatsapp ───────────────────────────
router.post('/send-whatsapp', async (req, res) => {
  const { orderIds } = req.body;
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return res.status(400).json({ error: 'orderIds must be a non-empty array.' });
  }

  const results = { sent: [], failed: [], skipped: [] };

  for (const id of orderIds) {
    const order = await Order.findById(id);
    if (!order) { results.skipped.push(id); continue; }
    if (order.message_sent) { results.skipped.push(id); continue; }
    if (order.status !== 'confirmed') { results.skipped.push(id); continue; }

    if (!checkRateLimit()) {
      results.failed.push({ id, reason: 'Rate limit reached — try again in a minute.' });
      continue;
    }

    // Small delay between sends (500ms) to avoid spam detection
    await new Promise((r) => setTimeout(r, 500));

    const result = await sendWhatsApp(order.phone_number, THANK_YOU_MESSAGE);

    if (result.success) {
      await Order.findByIdAndUpdate(id, { message_sent: true, message_sent_at: new Date() });
      await Log.create({
        event: 'whatsapp_sent',
        order_id: order.order_id,
        phone_number: order.phone_number,
        status: 'success',
        message: `WhatsApp sent to ${order.full_name}`,
        details: result,
      });
      results.sent.push(id);
    } else {
      await Log.create({
        event: 'whatsapp_failed',
        order_id: order.order_id,
        phone_number: order.phone_number,
        status: 'error',
        message: result.error || 'Send failed',
        details: result,
      });
      results.failed.push({ id, reason: result.error });
    }
  }

  res.json({ success: true, results });
});

// ── PATCH /api/orders/:id/status ─────────────────────────────
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['pending', 'confirmed', 'delivered', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

module.exports = router;
