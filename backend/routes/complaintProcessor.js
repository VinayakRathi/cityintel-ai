const express = require('express');
const router = express.Router();
const axios = require('axios');

const AI_COMPLAINT_SERVICE_URL = process.env.AI_COMPLAINT_SERVICE_URL || 'http://localhost:8002';

/**
 * POST /api/ai/process-complaint
 * AI-powered complaint processor with:
 * - Language detection (Hindi/English)
 * - Translation to English
 * - Grammar & spelling correction
 * - Profanity filtering
 * - Professional formatting
 */
router.post('/process-complaint', async (req, res) => {
  try {
    const { description } = req.body;

    // Validation
    if (!description || !description.trim()) {
      return res.status(400).json({ 
        error: 'Description is required',
        success: false
      });
    }

    if (description.trim().length < 10) {
      return res.status(400).json({ 
        error: 'Description too short. Please provide at least 10 characters.',
        success: false
      });
    }

    console.log(`📝 Processing complaint: "${description.substring(0, 50)}..."`);

    try {
      // Call AI Complaint Processor Service
      const aiResponse = await axios.post(
        `${AI_COMPLAINT_SERVICE_URL}/process-complaint`,
        { description },
        { timeout: 10000 } // 10 second timeout
      );

      const result = aiResponse.data;

      console.log(`✅ Complaint processed successfully`);
      console.log(`   Language: ${result.languageDetected}`);
      console.log(`   Translated: ${result.wasTranslated}`);
      console.log(`   Grammar Corrected: ${result.grammarCorrected}`);
      console.log(`   Profanity Removed: ${result.profanityRemoved}`);
      console.log(`   Confidence: ${result.confidence * 100}%`);

      return res.json({
        success: true,
        ...result,
        aiProcessed: true,
        timestamp: new Date().toISOString()
      });

    } catch (aiError) {
      console.error('❌ AI Complaint Service error:', aiError.message);

      // Fallback: Basic processing if AI service is unavailable
      console.log('⚠️ Falling back to basic processing...');

      const fallbackProcessed = basicProcessing(description);

      return res.json({
        success: true,
        originalDescription: description,
        processedDescription: fallbackProcessed,
        languageDetected: 'en',
        containsProfanity: false,
        wasTranslated: false,
        grammarCorrected: false,
        profanityRemoved: false,
        confidence: 0.6,
        aiProcessed: false,
        fallbackUsed: true,
        message: 'AI service unavailable. Basic processing applied.',
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Error in complaint processor route:', error);
    return res.status(500).json({ 
      error: 'Failed to process complaint',
      success: false,
      details: error.message
    });
  }
});

/**
 * Basic fallback processing when AI service is unavailable
 */
function basicProcessing(text) {
  // Remove extra whitespace
  let processed = text.replace(/\s+/g, ' ').trim();

  // Capitalize first letter
  if (processed) {
    processed = processed.charAt(0).toUpperCase() + processed.slice(1);
  }

  // Ensure proper sentence ending
  if (processed && !processed.match(/[.!?]$/)) {
    processed += '.';
  }

  // Basic replacements
  processed = processed
    .replace(/\bplz\b/gi, 'please')
    .replace(/\bpls\b/gi, 'please')
    .replace(/\bu\b/gi, 'you')
    .replace(/\bur\b/gi, 'your')
    .replace(/\basap\b/gi, 'as soon as possible')
    .replace(/\bim\b/gi, "I'm")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bcant\b/gi, "can't");

  return processed;
}

/**
 * GET /api/ai/complaint-processor/health
 * Check if AI Complaint Processor service is available
 */
router.get('/complaint-processor/health', async (req, res) => {
  try {
    const response = await axios.get(`${AI_COMPLAINT_SERVICE_URL}/health`, {
      timeout: 5000
    });

    res.json({
      available: true,
      service: response.data,
      url: AI_COMPLAINT_SERVICE_URL
    });
  } catch (error) {
    res.json({
      available: false,
      error: error.message,
      url: AI_COMPLAINT_SERVICE_URL,
      message: 'AI Complaint Processor service is not available. Fallback processing will be used.'
    });
  }
});

module.exports = router;
