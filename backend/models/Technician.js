const mongoose = require('mongoose');

const technicianSchema = new mongoose.Schema({
  technicianId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  department: {
    type: String,
    enum: ['road', 'water', 'electricity', 'sanitation', 'finance'],
    required: true
  },
  phone: {
    type: String,
    default: '+91 98765 43210'
  },
  email: {
    type: String,
    default: ''
  },
  activeAssignments: {
    type: Number,
    default: 0,
    min: 0
  },
  maxCapacity: {
    type: Number,
    default: 5,
    min: 1
  },
  status: {
    type: String,
    enum: ['available', 'busy', 'overloaded'],
    default: 'available'
  }
}, {
  timestamps: true
});

// Index for faster queries
technicianSchema.index({ department: 1, status: 1 });
technicianSchema.index({ activeAssignments: 1 });

// Method to update status based on activeAssignments
technicianSchema.methods.updateStatus = function() {
  if (this.activeAssignments === 0) {
    this.status = 'available';
  } else if (this.activeAssignments >= 3) {
    this.status = 'overloaded';
  } else {
    this.status = 'busy';
  }
  return this.status;
};

// Method to safely increment assignments
technicianSchema.methods.incrementAssignments = function() {
  this.activeAssignments += 1;
  this.updateStatus();
  return this;
};

// Method to safely decrement assignments
technicianSchema.methods.decrementAssignments = function() {
  // Prevent negative values
  this.activeAssignments = Math.max(0, this.activeAssignments - 1);
  this.updateStatus();
  return this;
};

// Check if technician can accept more assignments
technicianSchema.methods.canAcceptAssignment = function() {
  return this.activeAssignments < this.maxCapacity;
};

// Pre-save hook to ensure status is always correct
technicianSchema.pre('save', function(next) {
  this.updateStatus();
  next();
});

module.exports = mongoose.model('Technician', technicianSchema);
