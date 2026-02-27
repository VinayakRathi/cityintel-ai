const mongoose = require('mongoose');

const grievanceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  // New fields for AI-powered system
  originalDescription: {
    type: String,
    default: null
  },
  refinedDescription: {
    type: String,
    default: null
  },
  // AI Complaint Normalizer fields
  processedDescription: {
    type: String,
    default: null
  },
  languageDetected: {
    type: String,
    default: 'en'
  },
  containsProfanity: {
    type: Boolean,
    default: false
  },
  wasTranslated: {
    type: Boolean,
    default: false
  },
  grammarCorrected: {
    type: Boolean,
    default: false
  },
  issueType: {
    type: String,
    default: null
  },
  wardId: {
    type: String,
    default: null
  },
  wardNumber: {
    type: Number,
    default: null
  },
  wardName: {
    type: String,
    default: null
  },
  locationSource: {
    type: String,
    enum: ['auto', 'manual'],
    default: 'manual'
  },
  reportCount: {
    type: Number,
    default: 1
  },
  reportHistory: [{
    userId: String,
    description: String,
    images: [String],
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  // AI Analysis fields
  aiSummary: {
    type: String,
    default: null
  },
  aiDescription: {
    type: String,
    default: null
  },
  aiRecommendation: {
    type: String,
    default: null
  },
  category: {
    type: String,
    enum: ['pothole', 'streetlight', 'garbage', 'water', 'electricity', 'other'],
    default: 'other'
  },
  aiDetectedCategory: {
    type: String,
    default: null
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    }
  },
  address: {
    type: String,
    required: true
  },
  department: {
    type: String,
    enum: ['road', 'water', 'electricity', 'sanitation', 'finance'],
    required: true
  },
  images: [{
    url: String,
    publicId: String
  }],
  severity: {
    type: Number,
    min: 1,
    max: 5,
    default: 3
  },
  frequency: {
    type: Number,
    default: 1
  },
  priorityScore: {
    type: Number,
    default: 4
  },
  status: {
    type: String,
    enum: ['pending', 'assigned', 'in-progress', 'resolved', 'escalated', 'overdue'],
    default: 'pending'
  },
  assignedTo: {
    type: String,
    default: null
  },
  slaDeadline: {
    type: Date,
    required: true
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  citizenId: {
    type: String,
    required: true
  },
  citizenName: {
    type: String,
    default: 'Anonymous'
  },
  citizenEmail: {
    type: String,
    default: ''
  },
  assignmentDetails: {
    technicianId: String,
    technicianName: String,
    technicianStatus: String,
    priority: String,
    slaDeadline: Number,
    requiredResources: [String],
    specialInstructions: String,
    assignedAt: Date,
    assignedBy: String
  },
  // Technician Resolution Photos (Temporary - visible only to JE/Admin)
  temp_resolved_photos: [{
    url: String,
    publicId: String,
    uploaded_by: String,
    uploaded_at: {
      type: Date,
      default: Date.now
    }
  }],
  // Final Approved Resolution Photos (visible to citizens)
  final_resolved_photos: [{
    url: String,
    publicId: String,
    approved_by: String,
    approved_at: Date
  }],
  hotspotId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  // Multi-Level Escalation Fields
  currentLevel: {
    type: String,
    enum: ['citizen', 'admin', 'ward-officer', 'commissioner'],
    default: 'admin' // All new tickets start at admin level
  },
  escalationDeadline: {
    type: Date,
    default: null
  },
  escalatedFrom: {
    userId: String,
    userName: String,
    userRole: String,
    timestamp: Date
  },
  escalatedTo: {
    userId: String,
    userName: String,
    userRole: String,
    timestamp: Date
  },
  escalationType: {
    type: String,
    enum: ['manual', 'auto-sla', 'critical', null],
    default: null
  },
  escalationReason: {
    type: String,
    default: null
  },
  // Accountability & Audit Trail
  handledBy: [{
    userId: String,
    userName: String,
    userRole: String,
    action: String,
    reason: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  statusHistory: [{
    previousStatus: String,
    newStatus: String,
    changedBy: String,
    changedByRole: String,
    reason: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  // AI Image Validation
  aiValidation: {
    validated: {
      type: Boolean,
      default: false
    },
    confidence: {
      type: Number,
      default: 0
    },
    detectedClass: String,
    message: String,
    timestamp: Date
  },
  // AI Department Prediction (from cityintel_model.h5)
  aiDepartmentPrediction: {
    predicted: {
      type: Boolean,
      default: false
    },
    department: String,
    confidence: {
      type: Number,
      default: 0
    },
    requiresManualReview: {
      type: Boolean,
      default: false
    },
    allPredictions: {
      type: Map,
      of: Number,
      default: {}
    },
    timestamp: Date,
    modelUsed: {
      type: String,
      default: 'cityintel_model.h5'
    }
  },
  // Citizen Feedback
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comment: String,
    wouldRecommend: Boolean,
    submittedAt: Date
  },
  // Resolution Confirmation
  resolutionProof: {
    images: [{
      url: String,
      publicId: String,
      uploadedAt: Date,
      uploadedBy: String
    }],
    description: String,
    resolvedBy: String,
    resolvedByRole: String,
    submittedAt: Date
  },
  confirmationStatus: {
    wardOfficerConfirmed: {
      type: Boolean,
      default: false
    },
    wardOfficerConfirmedBy: String,
    wardOfficerConfirmedAt: Date,
    commissionerConfirmed: {
      type: Boolean,
      default: false
    },
    commissionerConfirmedBy: String,
    commissionerConfirmedAt: Date,
    citizenNotified: {
      type: Boolean,
      default: false
    },
    citizenNotifiedAt: Date
  }
}, {
  timestamps: true
});

grievanceSchema.index({ location: '2dsphere' });
grievanceSchema.index({ status: 1, priorityScore: -1 });
grievanceSchema.index({ slaDeadline: 1 });
grievanceSchema.index({ department: 1, currentLevel: 1 });
grievanceSchema.index({ escalationDeadline: 1 });
grievanceSchema.index({ citizenId: 1 }); // Add index for faster citizen ticket queries

grievanceSchema.methods.calculatePriority = function() {
  this.priorityScore = this.severity + this.frequency;
  return this.priorityScore;
};

grievanceSchema.methods.checkSLA = function() {
  if (this.status !== 'resolved' && new Date() > this.slaDeadline) {
    this.status = 'escalated';
    return true;
  }
  return false;
};

// Add action to audit trail
grievanceSchema.methods.addAuditEntry = function(userId, userName, userRole, action, reason = '') {
  this.handledBy.push({
    userId,
    userName,
    userRole,
    action,
    reason,
    timestamp: new Date()
  });
};

// Add status change to history
grievanceSchema.methods.addStatusHistory = function(previousStatus, newStatus, changedBy, changedByRole, reason = '') {
  this.statusHistory.push({
    previousStatus,
    newStatus,
    changedBy,
    changedByRole,
    reason,
    timestamp: new Date()
  });
};

// Escalate to next level
grievanceSchema.methods.escalateToNextLevel = function(fromUser, escalationType, reason) {
  const levelHierarchy = {
    'admin': 'ward-officer',
    'ward-officer': 'commissioner'
  };

  const nextLevel = levelHierarchy[this.currentLevel];
  
  if (nextLevel) {
    this.escalatedFrom = {
      userId: fromUser.id,
      userName: fromUser.name,
      userRole: fromUser.role,
      timestamp: new Date()
    };
    
    this.currentLevel = nextLevel;
    this.escalationType = escalationType;
    this.escalationReason = reason;
    this.status = escalationType === 'auto-sla' ? 'overdue' : 'escalated';
    
    // Set new escalation deadline based on level
    const deadlineHours = nextLevel === 'commissioner' ? 12 : 24;
    this.escalationDeadline = new Date(Date.now() + deadlineHours * 60 * 60 * 1000);
    
    // Add audit entry
    this.addAuditEntry(
      fromUser.id,
      fromUser.name,
      fromUser.role,
      `Escalated to ${nextLevel}`,
      reason
    );
  }
  
  return nextLevel;
};

module.exports = mongoose.model('Grievance', grievanceSchema);
