const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  grievanceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Grievance',
    required: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  userName: {
    type: String,
    required: true
  },
  officerId: {
    type: String,
    default: null
  },
  officerName: {
    type: String,
    default: null
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    trim: true
  },
  originalComment: {
    type: String,
    default: null
  },
  aiRefinedComment: {
    type: String,
    default: null
  },
  wasRefined: {
    type: Boolean,
    default: false
  },
  category: {
    type: String,
    enum: ['service', 'resolution', 'communication', 'timeliness', 'quality'],
    default: 'service'
  },
  wouldRecommend: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for performance
feedbackSchema.index({ grievanceId: 1 });
feedbackSchema.index({ userId: 1 });
feedbackSchema.index({ officerId: 1 });
feedbackSchema.index({ rating: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
