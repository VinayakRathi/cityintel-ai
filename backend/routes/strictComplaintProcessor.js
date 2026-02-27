const express = require('express');
const router = express.Router();
const axios = require('axios');

const STRICT_PROCESSOR_URL = process.env.STRICT_PROCESSOR_URL || 'http://localhost:8006';

/**
 * POST /api/strict-complaint-processor/process
 * Strictly process and clean complaint text
 * Follows all 14 rules for municipal records
 */
router.post('/process', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text is required'
      });
    }

    // Call the strict processor service
    const response = await axios.post(
      `${STRICT_PROCESSOR_URL}/process`,
      { text },
      {
        timeout: 15000,
        headers: { 'Content-Type': 'application/json' }
      }
    );

    return res.json({
      success: true,
      original: text,
      cleaned: response.data.cleaned
    });

  } catch (error) {
    console.error('Strict processor error:', error.message);

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        error: 'Strict complaint processor service is not available',
        details: 'Please ensure the Python service is running on port 8006'
      });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        error: error.response.data.detail || 'Processing failed'
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to process complaint',
      details: error.message
    });
  }
});

/**
 * GET /api/strict-complaint-processor/health
 * Check if the strict processor service is available
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${STRICT_PROCESSOR_URL}/`, {
      timeout: 5000
    });

    return res.json({
      success: true,
      service: 'Strict Municipal Complaint Processor',
      status: 'available',
      details: response.data
    });

  } catch (error) {
    return res.status(503).json({
      success: false,
      service: 'Strict Municipal Complaint Processor',
      status: 'unavailable',
      error: error.message
    });
  }
});

module.exports = router;
