const mongoose = require('mongoose');

const priceSchema = new mongoose.Schema({
  startHour: { type: String, required: true },
  endHour: { type: String, required: true },
  price: { type: Number, required: true },
  is_weekend: { type: Boolean, required: true }
});

const GeoLocationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [lng, lat]
    },
  },
  { _id: false }
);

const FieldSchema = new mongoose.Schema(
  {
    owner_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Owner', 
      required: true,
    },
    name: { type: String, required: true },
    location: { type: String, required: true },
    geo_location: {
      type: GeoLocationSchema,
      default: null,
    },
    type: { type: String, required: true },
    description: { type: String },
    availability_status: { type: Boolean, default: true },
    images: { type: [String] },
    price: [priceSchema],
    max_slots: { type: Number, default: 8, min: 1 } // Số slot tối đa cho yard này
  },
  { timestamps: true }
);

FieldSchema.index({ geo_location: "2dsphere" });

module.exports = mongoose.model('Field', FieldSchema);