/**
 * WhatsApp Service
 * Supports: MOCK (dev/testing), TWILIO, WATI
 * Set WHATSAPP_PROVIDER in your .env file.
 */

const THANK_YOU_MESSAGE =
  'هلا والله 👋 طلبك تم تأكيده بنجاح ✅ جاري تجهيز الطلب وراح يوصلك قريب إن شاء الله 🚚 شكراً لثقتك فينا ❤️';

/**
 * Send a WhatsApp message to one phone number.
 * @param {string} phone  - with country code e.g. +966501234567
 * @param {string} message
 * @returns {{ success: boolean, provider: string, response?: any, error?: string }}
 */
async function sendWhatsApp(phone, message = THANK_YOU_MESSAGE) {
  const provider = (process.env.WHATSAPP_PROVIDER || 'MOCK').toUpperCase();

  switch (provider) {
    case 'MOCK':
      return mockSend(phone, message);
    case 'TWILIO':
      return twilioSend(phone, message);
    case 'WATI':
      return watiSend(phone, message);
    default:
      return { success: false, provider, error: `Unknown provider: ${provider}` };
  }
}

// ─── MOCK ────────────────────────────────────────────────────
function mockSend(phone, message) {
  console.log(`[WhatsApp MOCK] → ${phone}: "${message}"`);
  // Simulate occasional failure for testing
  const shouldFail = Math.random() < 0.05;
  if (shouldFail) {
    return { success: false, provider: 'MOCK', error: 'Simulated random failure' };
  }
  return { success: true, provider: 'MOCK', response: { sid: `MOCK_${Date.now()}` } };
}

// ─── TWILIO ──────────────────────────────────────────────────
async function twilioSend(phone, message) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!accountSid || !authToken || !from) {
    return { success: false, provider: 'TWILIO', error: 'Missing Twilio credentials in .env' };
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({
    From: from,
    To: `whatsapp:${phone}`,
    Body: message,
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    return { success: false, provider: 'TWILIO', error: data.message || 'Twilio error', response: data };
  }
  return { success: true, provider: 'TWILIO', response: data };
}

// ─── WATI ─────────────────────────────────────────────────────
async function watiSend(phone, message) {
  const apiUrl = process.env.WATI_API_URL;
  const token = process.env.WATI_API_TOKEN;
  const cleanPhone = phone.replace(/^\+/, '');

  if (!apiUrl || !token) {
    return { success: false, provider: 'WATI', error: 'Missing WATI credentials in .env' };
  }

  const response = await fetch(`${apiUrl}/api/v1/sendSessionMessage/${cleanPhone}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messageText: message }),
  });

  const data = await response.json();
  if (!response.ok || !data.result) {
    return { success: false, provider: 'WATI', error: data.info || 'WATI error', response: data };
  }
  return { success: true, provider: 'WATI', response: data };
}

module.exports = { sendWhatsApp, THANK_YOU_MESSAGE };
