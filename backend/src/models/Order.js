const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    order_id: {
      type: String,
      unique: true,
      required: true,
    },
    full_name: {
      type: String,
      required: true,
      trim: true,
    },
    phone_number: {
      type: String,
      required: true,
      trim: true,
    },
    product_name: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'delivered', 'cancelled'],
      default: 'pending',
    },
    message_sent: {
      type: Boolean,
      default: false,
    },
    message_sent_at: {
      type: Date,
      default: null,
    },
    raw_payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ status: 1, message_sent: 1 });
orderSchema.index({ phone_number: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ full_name: 'text', phone_number: 'text' });

module.exports = mongoose.model('Order', orderSchema);
