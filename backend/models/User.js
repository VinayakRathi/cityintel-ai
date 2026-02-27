const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  name: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  password: {
    type: String,
    required: function() {
      return !this.googleId;
    }
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: true
  },
  dob: {
    type: Date,
    required: true
  },
  age: {
    type: Number,
    required: true
  },
  permanentAddress: {
    type: String,
    required: true,
    trim: true
  },
  wardId: {
    type: String,
    required: false,
    default: null
  },
  role: {
    type: String,
    enum: ['citizen', 'admin', 'department', 'ward-officer', 'commissioner', 'technician'],
    default: 'citizen'
  },
  active_task_count: {
    type: Number,
    default: 0,
    min: 0
  },
  department: {
    type: String,
    enum: ['road', 'water', 'electricity', 'sanitation', 'finance', null],
    default: null
  },
  address: {
    type: String,
    default: ''
  },
  profilePicture: {
    type: String,
    default: ''
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  hasCompletedTour: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Create indexes for unique fields
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ phone: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
