const mongoose = require('mongoose');

const ServicePackageSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    enum: ['basic', 'premium'] // 'basic' = simple, 'premium' = premium
  },
  price: { 
    type: Number, 
    required: true 
  }, // Giá theo Month (VND)
  max_fields: { 
    type: Number, 
    required: true 
  }, // Maximum number of yards: basic = 3, premium = unlimited
  description: { 
    type: String 
  },
  features: [{ 
    type: String 
  }], // list Features
}, { timestamps: true });

module.exports = mongoose.model('ServicePackage', ServicePackageSchema);

