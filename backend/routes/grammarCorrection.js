const express = require('express');
const router = express.Router();
const axios = require('axios');

const GRAMMAR_SERVICE_URL = process.env.GRAMMAR_SERVICE_URL || 'http://localhost:8002';

/**
 * POST /api/grammar/correct
 * Correct grammar and spelling in complaint text
 */
router.post('/correct', async (req, res) => {
  try {
    const { text, preserve_intent = true } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Text is required'
      });
    }

    // Call AI grammar correction service
    const response = await axios.post(`${GRAMMAR_SERVICE_URL}/correct`, {
      text,
      preserve_intent
    }, {
      timeout: 10000 // 10 second timeout
    });

    res.json({
      success: true,
      data: response.data
    });

  } catch (error) {
    console.error('Grammar correction error:', error.message);
    
    // If AI service is down, return original text
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      return res.json({
        success: true,
        data: {
          original: req.body.text,
          corrected: req.body.text,
          corrections: [],
          confidence: 1.0
        },
        warning: 'Grammar service unavailable, using original text'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to correct text',
      error: error.message
    });
  }
});

/**
 * POST /api/grammar/correct-simple
 * Simple correction endpoint
 */
router.post('/correct-simple', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Text is required'
      });
    }

    const response = await axios.post(`${GRAMMAR_SERVICE_URL}/correct-simple`, {
      text
    }, {
      timeout: 10000
    });

    res.json({
      success: true,
      ...response.data
    });

  } catch (error) {
    console.error('Grammar correction error:', error.message);
    
    // Fallback to original text
    res.json({
      success: true,
      original: req.body.text,
      corrected: req.body.text,
      explanation: 'Grammar service unavailable'
    });
  }
});

/**
 * GET /api/grammar/health
 * Check grammar service health
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${GRAMMAR_SERVICE_URL}/`, {
      timeout: 5000
    });
    
    res.json({
      success: true,
      service: 'available',
      details: response.data
    });
  } catch (error) {
    res.json({
      success: false,
      service: 'unavailable',
      message: error.message
    });
  }
});

module.exports = router;
