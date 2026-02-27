const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const FormData = require('form-data');

const SMART_VALIDATION_SERVICE_URL = process.env.SMART_VALIDATION_SERVICE_URL || 'http://localhost:8002';

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

/**
 * POST /api/smart-validation/validate
 * Validate image using CityIntel model
 */
router.post('/validate', upload.single('image'), async (req, res) => {
  try {
    const { required_class } = req.body;

    // Validation
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    if (!required_class) {
      return res.status(400).json({
        success: false,
        message: 'Required category not specified'
      });
    }

    console.log(`🔍 Smart validation request - Category: ${required_class}, File: ${req.file.originalname}`);

    // Create form data for AI service
    const formData = new FormData();
    formData.append('image', req.file.buffer, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });
    formData.append('required_class', required_class);

    // Call smart validation service
    const response = await axios.post(
      `${SMART_VALIDATION_SERVICE_URL}/validate`,
      formData,
      {
        headers: {
          ...formData.getHeaders()
        },
        timeout: 15000 // 15 second timeout
      }
    );

    // Forward response from AI service
    if (response.data.success) {
      console.log(`✅ Image validated successfully - ${response.data.message}`);
    } else {
      console.log(`❌ Image validation failed - ${response.data.message}`);
    }

    return res.json(response.data);

  } catch (error) {
    console.error('❌ Smart validation error:', error.message);

    // Handle AI service errors
    if (error.response) {
      return res.status(error.response.status).json(error.response.data);
    }

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        message: 'Image validation service is not available. Please try again later.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Image validation failed. Please try again.'
    });
  }
});

/**
 * GET /api/smart-validation/health
 * Check if smart validation service is available
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${SMART_VALIDATION_SERVICE_URL}/health`, {
      timeout: 5000
    });

    return res.json(response.data);
  } catch (error) {
    return res.status(503).json({
      status: 'unavailable',
      message: 'Smart validation service is not responding'
    });
  }
});

/**
 * GET /api/smart-validation/categories
 * Get supported categories
 */
router.get('/categories', async (req, res) => {
  try {
    const response = await axios.get(`${SMART_VALIDATION_SERVICE_URL}/supported-categories`, {
      timeout: 5000
    });

    return res.json(response.data);
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: 'Could not fetch supported categories'
    });
  }
});

module.exports = router;
