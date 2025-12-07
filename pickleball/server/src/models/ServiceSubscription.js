const mongoose = require('mongoose');

const ServiceSubscriptionSchema = new mongoose.Schema({
  owner_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Owner',
    required: true,
  },
  package_name: {
    type: String,
    enum: ['basic', 'premium'],
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  start_date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  end_date: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'expired', 'cancelled'],
    default: 'pending',
  },
  payment_transaction_id: {
    type: String, // transaction code từ PayOS (orderCode)
  },
  auto_renew: {
    type: Boolean,
    default: false,
  },
}, { timestamps: true });

module.exports = mongoose.model('ServiceSubscription', ServiceSubscriptionSchema);

