/**
 * CityIntel AI - Department Prediction Helper
 * Integrates TensorFlow/Keras model for automatic department classification
 * 
 * This module communicates with the Python AI service that loads the
 * cityintel_model.h5 model for image-based department prediction.
 */

const axios = require('axios');
const path = require('path');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const CONFIDENCE_THRESHOLD = 60; // Minimum confidence percentage for auto-assignment

/**
 * Predict department from uploaded image
 * @param {string} imagePath - Absolute or relative path to the uploaded image
 * @returns {Promise<Object>} Prediction result with department, confidence, and status
 */
async function predictDepartment(imagePath) {
  try {
    // Convert local path to accessible URL for AI service
    // Assuming images are served from /uploads endpoint
    const imageUrl = imagePath.startsWith('http') 
      ? imagePath 
      : `http://localhost:${process.env.PORT || 3000}${imagePath.replace(/\\/g, '/')}`;

    console.log(`🔍 Predicting department for image: ${imageUrl}`);

    // Call Python AI service for department prediction
    const response = await axios.post(
      `${AI_SERVICE_URL}/predict-department-from-image`,
      { image_url: imageUrl },
      { 
        timeout: 15000, // 15 second timeout for model inference
        headers: { 'Content-Type': 'application/json' }
      }
    );

    const { department, confidence, all_predictions } = response.data;
    
    // Convert confidence to percentage
    const confidencePercentage = Math.round(confidence * 100);
    
    // Determine if manual review is required
    const requiresManualReview = confidencePercentage < CONFIDENCE_THRESHOLD;
    const status = requiresManualReview 
      ? 'Manual Review Required' 
      : 'Auto-Assigned';

    const result = {
      department,
      confidence: confidencePercentage,
      status,
      requiresManualReview,
      allPredictions: all_predictions,
      timestamp: new Date().toISOString()
    };

    console.log(`✅ Department predicted: ${department} (${confidencePercentage}% confidence) - ${status}`);
    
    return result;

  } catch (error) {
    console.error('❌ Department prediction failed:', error.message);
    
    // Return fallback result on error
    return {
      department: 'road', // Default fallback department
      confidence: 0,
      status: 'Manual Review Required',
      requiresManualReview: true,
      error: error.message,
      fallback: true,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Batch predict departments for multiple images
 * @param {Array<string>} imagePaths - Array of image paths
 * @returns {Promise<Array<Object>>} Array of prediction results
 */
async function predictDepartmentBatch(imagePaths) {
  try {
    const predictions = await Promise.all(
      imagePaths.map(imagePath => predictDepartment(imagePath))
    );
    
    return predictions;
  } catch (error) {
    console.error('❌ Batch prediction failed:', error.message);
    throw error;
  }
}

/**
 * Get the most confident prediction from multiple images
 * @param {Array<string>} imagePaths - Array of image paths
 * @returns {Promise<Object>} Best prediction result
 */
async function predictDepartmentFromMultipleImages(imagePaths) {
  try {
    if (!imagePaths || imagePaths.length === 0) {
      throw new Error('No images provided for prediction');
    }

    // Get predictions for all images
    const predictions = await predictDepartmentBatch(imagePaths);
    
    // Find prediction with highest confidence
    const bestPrediction = predictions.reduce((best, current) => {
      return current.confidence > best.confidence ? current : best;
    }, predictions[0]);

    console.log(`✅ Best prediction from ${imagePaths.length} images: ${bestPrediction.department} (${bestPrediction.confidence}%)`);
    
    return bestPrediction;

  } catch (error) {
    console.error('❌ Multi-image prediction failed:', error.message);
    throw error;
  }
}

/**
 * Check if AI service is available
 * @returns {Promise<boolean>} True if service is healthy
 */
async function checkAIServiceHealth() {
  try {
    const response = await axios.get(`${AI_SERVICE_URL}/health`, { timeout: 5000 });
    return response.status === 200 && response.data.model_loaded === true;
  } catch (error) {
    console.error('⚠️ AI service health check failed:', error.message);
    return false;
  }
}

module.exports = {
  predictDepartment,
  predictDepartmentBatch,
  predictDepartmentFromMultipleImages,
  checkAIServiceHealth,
  CONFIDENCE_THRESHOLD
};
