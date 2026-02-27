const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Configure multer for temporary file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../temp_validation');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'validation-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files (JPEG, JPG, PNG, WEBP) are allowed'));
    }
  }
});

// AI Service configuration
const AI_SERVICE_URL = process.env.AI_VALIDATION_SERVICE_URL || 'http://localhost:5001';

/**
 * Validate image using AI service
 * @route POST /api/image-validation/validate
 * @param {file} image - Image file to validate
 * @param {string} required_class - Required object class (e.g., "garbage", "pothole")
 * @returns {object} Validation result
 */
router.post('/validate', upload.single('image'), async (req, res) => {
  let filePath = null;
  
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }
    
    filePath = req.file.path;
    
    // Get required class from request body
    const requiredClass = req.body.required_class || req.body.requiredClass;
    
    if (!requiredClass) {
      return res.status(400).json({
        success: false,
        message: 'Required object class not specified'
      });
    }
    
    // Prepare form data for AI service
    const formData = new FormData();
    formData.append('image', fs.createReadStream(filePath));
    formData.append('required_class', requiredClass.toLowerCase());
    
    // Call AI validation service
    const aiResponse = await axios.post(
      `${AI_SERVICE_URL}/validate-image`,
      formData,
      {
        headers: {
          ...formData.getHeaders()
        },
        timeout: 30000 // 30 second timeout
      }
    );
    
    // Process AI service response
    const { accepted, message, confidence, detected_class, detected_classes } = aiResponse.data;
    
    if (accepted) {
      return res.status(200).json({
        success: true,
        message: message || 'Valid image detected',
        data: {
          accepted: true,
          confidence: confidence,
          detected_class: detected_class
        }
      });
    } else {
      return res.status(200).json({
        success: false,
        message: message || 'Invalid image - required object not detected',
        data: {
          accepted: false,
          confidence: confidence || 0,
          detected_classes: detected_classes || []
        }
      });
    }
    
  } catch (error) {
    console.error('Image validation error:', error.message);
    
    // Handle specific error cases
    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'AI validation service is unavailable. Please try again later.'
      });
    }
    
    if (error.response) {
      // AI service returned an error
      return res.status(error.response.status).json({
        success: false,
        message: error.response.data.message || 'Validation failed',
        data: {
          accepted: false
        }
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'An error occurred during image validation'
    });
    
  } finally {
    // Clean up temporary file
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        console.error('Error cleaning up temporary file:', cleanupError);
      }
    }
  }
});

/**
 * Get supported object classes
 * @route GET /api/image-validation/supported-classes
 * @returns {array} List of supported classes
 */
router.get('/supported-classes', async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/supported-classes`, {
      timeout: 5000
    });
    
    return res.status(200).json({
      success: true,
      classes: response.data.classes
    });
    
  } catch (error) {
    console.error('Error fetching supported classes:', error.message);
    
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch supported classes'
    });
  }
});

/**
 * Health check for AI validation service
 * @route GET /api/image-validation/health
 * @returns {object} Service health status
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/health`, {
      timeout: 5000
    });
    
    return res.status(200).json({
      success: true,
      ai_service: response.data
    });
    
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'AI validation service is unavailable',
      error: error.message
    });
  }
});

module.exports = router;
