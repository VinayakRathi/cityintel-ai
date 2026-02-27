const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const Grievance = require('../models/Grievance');
const { authenticateToken } = require('../middleware/auth');

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'evidence_' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const AI_VALIDATION_SERVICE_URL = process.env.AI_VALIDATION_SERVICE_URL || 'http://localhost:5001';

// Mapping of issue types to required object classes
const ISSUE_TYPE_TO_CLASS = {
  'garbage': 'garbage',
  'pothole': 'pothole',
  'streetlight': 'traffic light',
  'water': 'bottle',
  'drainage': 'bottle',
  'road': 'car',
  'parking': 'car',
  'traffic': 'car',
  'animal': 'dog',
  'tree': 'potted plant',
  'other': null // Skip validation for 'other'
};

/**
 * Validate image using AI service
 */
async function validateImageWithAI(filePath, requiredClass) {
  try {
    const formData = new FormData();
    formData.append('image', fs.createReadStream(filePath));
    formData.append('required_class', requiredClass);
    
    const response = await axios.post(
      `${AI_VALIDATION_SERVICE_URL}/validate-image`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 30000
      }
    );
    
    return {
      success: response.data.accepted,
      message: response.data.message,
      confidence: response.data.confidence,
      detectedClass: response.data.detected_class
    };
    
  } catch (error) {
    console.error('AI validation error:', error.message);
    
    // If AI service is down, log warning but don't block submission
    if (error.code === 'ECONNREFUSED') {
      console.warn('AI validation service unavailable - allowing submission');
      return {
        success: true,
        message: 'AI validation service unavailable - manual review required',
        confidence: 0,
        skipValidation: true
      };
    }
    
    throw error;
  }
}

/**
 * Report city issue with AI image validation
 * @route POST /api/city-issues-validated/report
 */
router.post('/report', authenticateToken, upload.single('evidence'), async (req, res) => {
  let uploadedFilePath = null;
  
  try {
    const { issueType, description, location, latitude, longitude } = req.body;
    
    // Validate required fields
    if (!issueType || !description || !location) {
      return res.status(400).json({
        success: false,
        message: 'Issue type, description, and location are required'
      });
    }
    
    // Check if image is required for this issue type
    const requiresImage = ['garbage', 'pothole', 'drainage', 'water'].includes(issueType);
    
    if (requiresImage && !req.file) {
      return res.status(400).json({
        success: false,
        message: `Image evidence is required for ${issueType} complaints`
      });
    }
    
    let validationResult = null;
    let evidenceUrl = null;
    
    // Perform AI validation if image is provided
    if (req.file) {
      uploadedFilePath = req.file.path;
      evidenceUrl = `/uploads/${req.file.filename}`;
      
      // Get required class for this issue type
      const requiredClass = ISSUE_TYPE_TO_CLASS[issueType];
      
      // Validate image if required class is defined
      if (requiredClass) {
        console.log(`Validating ${issueType} image for class: ${requiredClass}`);
        
        validationResult = await validateImageWithAI(uploadedFilePath, requiredClass);
        
        // Reject if validation failed (unless AI service is down)
        if (!validationResult.success && !validationResult.skipValidation) {
          // Delete uploaded file
          if (fs.existsSync(uploadedFilePath)) {
            fs.unlinkSync(uploadedFilePath);
          }
          
          return res.status(400).json({
            success: false,
            message: validationResult.message,
            validationFailed: true,
            details: {
              issueType: issueType,
              requiredClass: requiredClass,
              confidence: validationResult.confidence
            }
          });
        }
        
        console.log(`Image validation passed: ${validationResult.message}`);
      }
    }
    
    // Create grievance
    const grievance = new Grievance({
      userId: req.user.userId,
      issueType: issueType,
      description: description,
      location: location,
      coordinates: {
        latitude: parseFloat(latitude) || 0,
        longitude: parseFloat(longitude) || 0
      },
      evidence: evidenceUrl,
      status: 'pending',
      priority: determinePriority(issueType),
      aiValidation: validationResult ? {
        validated: true,
        confidence: validationResult.confidence,
        detectedClass: validationResult.detectedClass,
        message: validationResult.message,
        timestamp: new Date()
      } : null,
      createdAt: new Date()
    });
    
    await grievance.save();
    
    return res.status(201).json({
      success: true,
      message: 'Issue reported successfully',
      data: {
        grievanceId: grievance._id,
        ticketNumber: grievance.ticketNumber,
        status: grievance.status,
        aiValidated: validationResult?.validated || false,
        confidence: validationResult?.confidence || 0
      }
    });
    
  } catch (error) {
    console.error('Error reporting issue:', error);
    
    // Clean up uploaded file on error
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      try {
        fs.unlinkSync(uploadedFilePath);
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError);
      }
    }
    
    return res.status(500).json({
      success: false,
      message: 'Failed to report issue',
      error: error.message
    });
  }
});

/**
 * Determine priority based on issue type
 */
function determinePriority(issueType) {
  const highPriority = ['water', 'drainage', 'streetlight'];
  const mediumPriority = ['garbage', 'pothole', 'road'];
  
  if (highPriority.includes(issueType)) return 'high';
  if (mediumPriority.includes(issueType)) return 'medium';
  return 'low';
}

/**
 * Get all issues (with AI validation info)
 * @route GET /api/city-issues-validated
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, issueType, aiValidated } = req.query;
    
    const filter = {};
    
    if (status) filter.status = status;
    if (issueType) filter.issueType = issueType;
    if (aiValidated === 'true') filter['aiValidation.validated'] = true;
    if (aiValidated === 'false') filter['aiValidation.validated'] = { $ne: true };
    
    const issues = await Grievance.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);
    
    return res.status(200).json({
      success: true,
      count: issues.length,
      data: issues
    });
    
  } catch (error) {
    console.error('Error fetching issues:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch issues'
    });
  }
});

/**
 * Get validation statistics
 * @route GET /api/city-issues-validated/stats
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const totalIssues = await Grievance.countDocuments();
    const validatedIssues = await Grievance.countDocuments({ 'aiValidation.validated': true });
    const rejectedAttempts = await Grievance.countDocuments({ 'aiValidation.validated': false });
    
    const avgConfidence = await Grievance.aggregate([
      { $match: { 'aiValidation.validated': true } },
      { $group: { _id: null, avgConf: { $avg: '$aiValidation.confidence' } } }
    ]);
    
    return res.status(200).json({
      success: true,
      stats: {
        totalIssues: totalIssues,
        aiValidatedIssues: validatedIssues,
        validationRate: totalIssues > 0 ? (validatedIssues / totalIssues * 100).toFixed(2) : 0,
        averageConfidence: avgConfidence.length > 0 ? avgConfidence[0].avgConf.toFixed(2) : 0
      }
    });
    
  } catch (error) {
    console.error('Error fetching stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics'
    });
  }
});

module.exports = router;
