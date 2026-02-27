const mongoose = require('mongoose');

const wardSchema = new mongoose.Schema({
  wardId: {
    type: String,
    required: true,
    unique: true
  },
  wardName: {
    type: String,
    required: true
  },
  wardNumber: {
    type: Number,
    required: true
  },
  area: {
    type: String,
    default: ''
  },
  boundary: {
    type: {
      type: String,
      enum: ['Polygon'],
      default: 'Polygon'
    },
    coordinates: {
      type: [[[Number]]], // Array of arrays of coordinate pairs
      default: []
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Create 2dsphere index for geospatial queries
wardSchema.index({ boundary: '2dsphere' });

module.exports = mongoose.model('Ward', wardSchema);
