const crypto = require('crypto');

/**
 * Validates incoming webhook requests from COD Network.
 *
 * HOW IT WORKS:
 * COD Network signs each request by computing HMAC-SHA256 over the raw
 * request body using the shared secret, then sends the result in the
 * "x-webhook-signature" header. We recompute the same hash and compare.
 * If they match → request is authentic. If not → reject with 401.
 *
 * WHERE TO SET YOUR SECRET:
 * Open backend/.env and set:
 *   WEBHOOK_SECRET=your_secret_here
 * Never hardcode the secret in source code.
 */
function validateWebhookSignature(req, res, next) {
  const secret = process.env.WEBHOOK_SECRET;

  if (!secret) {
    console.error('[Webhook] WEBHOOK_SECRET is not set in environment variables.');
    return res.status(500).json({ error: 'Server misconfiguration: missing webhook secret.' });
  }

  // Accept signature from multiple common header names
  const receivedSig =
    req.headers['x-webhook-signature'] ||
    req.headers['x-signature'] ||
    req.headers['x-hub-signature-256'] ||
    req.headers['x-codnetwork-signature'] ||
    '';

  if (!receivedSig) {
    return res.status(401).json({ error: 'Missing webhook signature header.' });
  }

  // rawBody is populated by express.json({ verify: ... }) in index.js
  const rawBody = req.rawBody;
  if (!rawBody) {
    return res.status(400).json({ error: 'Empty request body.' });
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  // Normalize: some providers prefix with "sha256="
  const normalized = receivedSig.replace(/^sha256=/, '');

  const sigValid = crypto.timingSafeEqual(
    Buffer.from(normalized, 'hex'),
    Buffer.from(expected, 'hex')
  );

  if (!sigValid) {
    console.warn('[Webhook] Signature mismatch — request rejected.');
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  next();
}

module.exports = { validateWebhookSignature };
