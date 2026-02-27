const express = require('express');
const router = express.Router();
const axios = require('axios');

const HYBRID_GRAMMAR_SERVICE_URL = process.env.HYBRID_GRAMMAR_SERVICE_URL || 'http://localhost:8003';

/**
 * POST /api/hybrid-grammar/correct
 * Hybrid grammar correction with two-step pipeline:
 * 1. LanguageTool for spelling and grammar
 * 2. OpenAI for professional municipal rewriting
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

    console.log(`🔄 Processing hybrid correction for: "${text.substring(0, 50)}..."`);

    // Call Hybrid Grammar Correction Service
    const response = await axios.post(`${HYBRID_GRAMMAR_SERVICE_URL}/correct`, {
      text,
      preserve_intent
    }, {
      timeout: 15000 // 15 second timeout for OpenAI processing
    });

    console.log(`✅ Hybrid correction completed`);
    console.log(`   Language: ${response.data.language_detected}`);
    console.log(`   Translated: ${response.data.was_translated}`);
    console.log(`   Corrections: ${response.data.corrections_made}`);
    console.log(`   Confidence: ${response.data.confidence * 100}%`);

    res.json({
      success: true,
      data: response.data
    });

  } catch (error) {
    console.error('❌ Hybrid grammar correction error:', error.message);
    
    // Fallback to original grammar service if hybrid fails
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      console.log('⚠️ Falling back to basic grammar correction...');
      
      try {
        const fallbackResponse = await axios.post(`${process.env.GRAMMAR_SERVICE_URL || 'http://localhost:8002'}/correct-simple`, {
          text: req.body.text
        }, {
          timeout: 10000
        });

        return res.json({
          success: true,
          data: {
            original: req.body.text,
            languagetool_corrected: fallbackResponse.data.corrected,
            final_corrected: fallbackResponse.data.corrected,
            language_detected: 'en',
            was_translated: false,
            corrections_made: 0,
            confidence: 0.8
          },
          warning: 'Hybrid service unavailable, used basic correction'
        });
      } catch (fallbackError) {
        // If both services fail, return original text
        return res.json({
          success: true,
          data: {
            original: req.body.text,
            languagetool_corrected: req.body.text,
            final_corrected: req.body.text,
            language_detected: 'en',
            was_translated: false,
            corrections_made: 0,
            confidence: 1.0
          },
          warning: 'All grammar services unavailable, using original text'
        });
      }
    }

    res.status(500).json({
      success: false,
      message: 'Failed to correct text',
      error: error.message
    });
  }
});

/**
 * POST /api/hybrid-grammar/correct-simple
 * Simple hybrid correction endpoint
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

    const response = await axios.post(`${HYBRID_GRAMMAR_SERVICE_URL}/correct-simple`, {
      text
    }, {
      timeout: 15000
    });

    res.json({
      success: true,
      ...response.data
    });

  } catch (error) {
    console.error('Hybrid grammar correction error:', error.message);
    
    // Fallback to original text
    res.json({
      success: true,
      original: req.body.text,
      corrected: req.body.text,
      language_detected: 'en',
      was_translated: false,
      corrections_made: 0,
      confidence: 1.0,
      warning: 'Hybrid grammar service unavailable'
    });
  }
});

/**
 * GET /api/hybrid-grammar/health
 * Check hybrid grammar service health
 */
router.get('/health', async (req, res) => {
  try {
    const response = await axios.get(`${HYBRID_GRAMMAR_SERVICE_URL}/health`, {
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