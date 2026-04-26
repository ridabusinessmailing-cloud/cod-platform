const mongoose = require('mongoose');

const logSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      enum: ['whatsapp_sent', 'whatsapp_failed', 'webhook_received', 'webhook_rejected', 'auto_send'],
      required: true,
    },
    order_id: {
      type: String,
      default: null,
    },
    phone_number: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['success', 'error', 'info'],
      default: 'info',
    },
    message: {
      type: String,
      default: '',
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

logSchema.index({ createdAt: -1 });
logSchema.index({ event: 1 });

module.exports = mongoose.model('Log', logSchema);
