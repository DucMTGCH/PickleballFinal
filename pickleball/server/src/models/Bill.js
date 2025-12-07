const mongoose = require('mongoose');
const { Schema } = mongoose;

const billSchema = new Schema({
  apptransid: {
    type: String,
    unique: true,
  },
  field_availability_id: { 
    type: Schema.Types.ObjectId, // Tham chiếu đến FieldAvailability
    ref: 'FieldAvailability',
  },
  user_id: { 
    type: Schema.Types.ObjectId, // Tham chiếu đến User
    ref: 'User',
  },
  owner_id: { 
    type: Schema.Types.ObjectId, // Tham chiếu đến User
    ref: 'Owner',
  },
  user_name: {
    type: String, 
  },
  user_email: {
    type: String, 
  },
  description: {
    type: String,
  },
  amount: {
    type: Number,
  },
 
  order_time: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    default: 'pending',
    enum: ['pending', 'complete', 'failed'],
  },
  reminder_sent: {
    type: Map,
    of: Boolean,
    default: new Map(), // Lưu các lần has been Send nhắc: { "60": true, "30": true }
  },
});

const Bill = mongoose.model('Bill', billSchema);
module.exports = Bill;
