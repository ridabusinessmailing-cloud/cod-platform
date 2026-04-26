const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('crypto');
const Order = require('../models/Order');
const Log = require('../models/Log');
const { getSetting } = require('../models/Settings');
const { sendWhatsApp, THANK_YOU_MESSAGE } = require('../services/whatsapp');
const { validateWebhookSignature } = require('../middleware/webhookAuth');

/**
 * POST /webhook/orders
 *
 * Receives order data from COD Network.
 * Protected by HMAC signature validation.
 */
router.post('/orders', validateWebhookSignature, async (req, res) => {
  const payload = req.body;

  // ── Log receipt ────────────────────────────────────────────
  await Log.create({
    event: 'webhook_received',
    order_id: payload.order_id || null,
    status: 'info',
    message: 'Webhook received from COD Network',
    details: { ip: req.ip, payload },
  });

  // ── Validate required fields ───────────────────────────────
  const required = ['order_id', 'full_name', 'phone_number', 'product_name', 'status'];
  const missing = required.filter((f) => !payload[f]);
  if (missing.length > 0) {
    return res.status(422).json({ error: `Missing required fields: ${missing.join(', ')}` });
  }

  // ── Upsert order (idempotent) ──────────────────────────────
  let order;
  try {
    order = await Order.findOneAndUpdate(
      { order_id: payload.order_id },
      {
        $set: {
          full_name: payload.full_name,
          phone_number: payload.phone_number,
          product_name: payload.product_name,
          city: payload.city || '',
          status: payload.status,
          raw_payload: payload,
        },
        $setOnInsert: {
          message_sent: false,
        },
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    console.error('[Webhook] DB error:', err);
    return res.status(500).json({ error: 'Database error saving order.' });
  }

  // ── Auto-send if enabled ───────────────────────────────────
  if (order.status === 'confirmed' && !order.message_sent) {
    const autoSendEnabled = await getSetting('auto_send', false);

    if (autoSendEnabled) {
      try {
        const result = await sendWhatsApp(order.phone_number, THANK_YOU_MESSAGE);

        if (result.success) {
          await Order.findByIdAndUpdate(order._id, {
            message_sent: true,
            message_sent_at: new Date(),
          });
          await Log.create({
            event: 'auto_send',
            order_id: order.order_id,
            phone_number: order.phone_number,
            status: 'success',
            message: 'Auto-send: WhatsApp sent successfully',
            details: result,
          });
        } else {
          await Log.create({
            event: 'auto_send',
            order_id: order.order_id,
            phone_number: order.phone_number,
            status: 'error',
            message: 'Auto-send: WhatsApp failed',
            details: result,
          });
        }
      } catch (err) {
        console.error('[Auto-send] Error:', err);
      }
    }
  }

  return res.status(200).json({
    success: true,
    order_id: order.order_id,
    message: 'Order received and stored.',
  });
});

module.exports = router;
