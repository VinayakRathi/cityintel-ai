/**
 * Strict Image Validation Route
 * Integrates with Python YOLOv8 microservice for strict validation
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

// Configuration
const AI_VALIDATION_SERVICE_URL = process.env.AI_VALIDATION_SERVICE_URL || 'http://localhost:8001';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/temp';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'validation-' + uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`));
    }
  }
});

/**
 * POST /api/strict-validation/validate
 * Strict image validation endpoint
 * 
 * Body (multipart/form-data):
 *   - image: Image file
 *   - required_class: Required object class (e.g., 'garbage', 'pothole', 'dog')
 * 
 * Response:
 *   - success: boolean
 *   - message: string
 *   - data: { accepted, confidence, detected_objects, processing_time }
 */
router.post('/validate', upload.single('image'), async (req, res) => {
  let tempFilePath = null;
  
  try {
    // Validation 1: Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }
    
    tempFilePath = req.file.path;
    
    // Validation 2: Check required_class parameter
    const requiredClass = req.body.required_class || req.body.requiredClass;
    if (!requiredClass) {
      return res.status(400).json({
        success: false,
        message: 'Required object class not specified. Use "required_class" parameter.'
      });
    }
    
    console.log(`🔍 Strict validation request - Class: ${requiredClass}, File: ${req.file.originalname}`);
    
    // Prepare form data for Python service
    const formData = new FormData();
    formData.append('image', fs.createReadStream(tempFilePath));
    formData.append('required_class', requiredClass);
    
    // Call Python validation service
    try {
      const response = await axios.post(
        `${AI_VALIDATION_SERVICE_URL}/validate-image`,
        formData,
        {
          headers: {
            ...formData.getHeaders()
          },
          timeout: 30000, // 30 second timeout
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );
      
      // Clean up temp file
      if (fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      
      // Return validation result
      const validationData = response.data;
      
      if (validationData.success && validationData.data?.accepted) {
        console.log(`✅ Image ACCEPTED - ${validationData.message}`);
        return res.status(200).json({
          success: true,
          message: validationData.message,
          data: validationData.data
        });
      } else {
        console.log(`❌ Image REJECTED - ${validationData.message}`);
        return res.status(200).json({
          success: false,
          message: validationData.message,
          data: validationData.data
        });
      }
      
    } catch (aiServiceError) {
      console.error('❌ AI validation service error:', aiServiceError.message);
      
      // Clean up temp file
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlinkSync(tempFilePath);
      }
      
      // Check if service is unavailable
      if (aiServiceError.code === 'ECONNREFUSED') {
        return res.status(503).json({
          success: false,
          message: 'AI validation service is currently unavailable. Please try again later.'
        });
      }
      
      // Check for timeout
      if (aiServiceError.code === 'ECONNABORTED') {
        return res.status(504).json({
          success: false,
          message: 'Validation request timed out. Please try with a smaller image.'
        });
      }
      
      // Return AI service error
      return res.status(500).json({
        success: false,
        message: aiServiceError.response?.data?.message || 'AI validation service error'
      });
    }
    
  } catch (error) {
    console.error('❌ Validation endpoint error:', error);
    
    // Clean up temp file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
    
    // Handle multer errors
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: `File size exceeds maximum limit of ${MAX_FILE_SIZE / (1024 * 1024)}MB`
        });
      }
      return res.status(400).json({
        success: false,
        message: `File upload error: ${error.message}`
      });
    }
    
    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error'
    });
  }
});

/**
 * GET /api/strict-validation/health
 * Check if validation service is available
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${AI_VALIDATION_SERVICE_URL}/health`, {
      timeout: 5000
    });
    
    return res.status(200).json({
      success: true,
      message: 'Validation service is healthy',
      service: response.data
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'Validation service is unavailable',
      error: error.message
    });
  }
});

/**
 * GET /api/strict-validation/supported-classes
 * Get list of supported object classes
 */
router.get('/supported-classes', async (req, res) => {
  try {
    const response = await axios.get(`${AI_VALIDATION_SERVICE_URL}/supported-classes`, {
      timeout: 5000
    });
    
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'Could not fetch supported classes',
      error: error.message
    });
  }
});

module.exports = router;
