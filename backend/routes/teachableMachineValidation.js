/**
 * Teachable Machine Image Validation Routes
 * Validates civic issue images using custom Teachable Machine model
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for temporary file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/temp');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'temp_' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, PNG, WEBP) are allowed'));
    }
  }
});

// Teachable Machine service URL
const TM_SERVICE_URL = process.env.TM_SERVICE_URL || 'http://localhost:5002';

/**
 * Validate image using Teachable Machine model
 * @route POST /api/tm-validation/validate
 */
router.post('/validate', upload.single('image'), async (req, res) => {
  let tempFilePath = null;
  
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }
    
    tempFilePath = req.file.path;
    
    // Get required class from request
    const requiredClass = req.body.required_class || req.body.issueType;
    
    if (!requiredClass) {
      return res.status(400).json({
        success: false,
        message: 'Problem type (required_class) not specified'
      });
    }
    
    console.log(`[TM Validation] Validating image for class: ${requiredClass}`);
    
    // Create form data for TM service
    const formData = new FormData();
    formData.append('image', fs.createReadStream(tempFilePath));
    formData.append('required_class', requiredClass);
    
    // Call Teachable Machine validation service
    const response = await axios.post(
      `${TM_SERVICE_URL}/validate-image`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: 30000 // 30 second timeout
      }
    );
    
    const validationResult = response.data;
    
    console.log(`[TM Validation] Result: ${validationResult.accepted ? 'ACCEPTED' : 'REJECTED'}`);
    console.log(`[TM Validation] Predicted: ${validationResult.predicted_class} (${(validationResult.confidence * 100).toFixed(1)}%)`);
    
    // Return validation result
    return res.status(200).json({
      success: true,
      data: {
        accepted: validationResult.accepted,
        message: validationResult.message,
        confidence: validationResult.confidence,
        predictedClass: validationResult.predicted_class,
        requiredClass: validationResult.required_class,
        allPredictions: validationResult.all_predictions,
        threshold: validationResult.threshold
      }
    });
    
  } catch (error) {
    console.error('[TM Validation] Error:', error.message);
    
    // Handle specific error cases
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'AI validation service is currently unavailable. Please try again later.',
        serviceDown: true
      });
    }
    
    if (error.response?.status === 500) {
      return res.status(500).json({
        success: false,
        message: error.response.data?.message || 'AI model error. Please contact administrator.'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Failed to validate image',
      error: error.message
    });
    
  } finally {
    // Clean up temporary file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.error('[TM Validation] Failed to cleanup temp file:', cleanupError);
      }
    }
  }
});

/**
 * Get supported problem types
 * @route GET /api/tm-validation/classes
 */
router.get('/classes', async (req, res) => {
  try {
    const response = await axios.get(
      `${TM_SERVICE_URL}/supported-classes`,
      { timeout: 5000 }
    );
    
    return res.status(200).json({
      success: true,
      data: {
        classes: response.data.classes,
        minConfidence: response.data.min_confidence
      }
    });
    
  } catch (error) {
    console.error('[TM Validation] Error fetching classes:', error.message);
    
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch supported classes'
    });
  }
});

/**
 * Health check for TM service
 * @route GET /api/tm-validation/health
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(
      `${TM_SERVICE_URL}/health`,
      { timeout: 5000 }
    );
    
    return res.status(200).json({
      success: true,
      data: response.data
    });
    
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'TM validation service is down',
      error: error.message
    });
  }
});

module.exports = router;
