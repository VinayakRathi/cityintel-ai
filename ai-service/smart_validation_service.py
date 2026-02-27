"""
Smart Image Validation Service
Uses the cityintel_model.h5 to validate if uploaded image matches selected category
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from tensorflow import keras
import cv2
import numpy as np
from PIL import Image
import io
import os
from datetime import datetime
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Configuration
MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'cityintel_model.h5')
INPUT_SIZE = (224, 224)
CLASS_LABELS = ['road', 'water', 'electricity', 'sanitation']
MIN_CONFIDENCE = 0.40  # Minimum 40% confidence for the selected category
MIN_RESOLUTION = 300
MIN_BLUR_THRESHOLD = 50.0
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# Category mapping (handle variations)
CATEGORY_MAPPING = {
    'road': 'road',
    'pothole': 'road',
    'crack': 'road',
    'street': 'road',
    
    'water': 'water',
    'pipeline': 'water',
    'leak': 'water',
    'flood': 'water',
    'flooding': 'water',
    'drainage': 'water',
    
    'electricity': 'electricity',
    'streetlight': 'electricity',
    'light': 'electricity',
    'pole': 'electricity',
    'wire': 'electricity',
    'power': 'electricity',
    
    'garbage': 'sanitation',
    'waste': 'sanitation',
    'trash': 'sanitation',
    'litter': 'sanitation',
    'sanitation': 'sanitation'
}

# Global model variable
model = None

def load_model():
    """Load CityIntel model once at startup"""
    global model
    
    try:
        if not os.path.exists(MODEL_PATH):
            logger.error(f"❌ Model not found at: {MODEL_PATH}")
            return False
        
        logger.info(f"📦 Loading CityIntel model from: {MODEL_PATH}")
        model = keras.models.load_model(MODEL_PATH)
        logger.info(f"✅ Model loaded successfully!")
        logger.info(f"📊 Input shape: {model.input_shape}")
        logger.info(f"📊 Output shape: {model.output_shape}")
        logger.info(f"🏷️ Classes: {CLASS_LABELS}")
        
        return True
        
    except Exception as e:
        logger.error(f"❌ Failed to load model: {str(e)}")
        model = None
        return False

def validate_image_quality(image_array):
    """Validate image quality"""
    try:
        # Check resolution
        height, width = image_array.shape[:2]
        if height < MIN_RESOLUTION or width < MIN_RESOLUTION:
            return False, f"Image resolution too low: {width}x{height}. Minimum: {MIN_RESOLUTION}x{MIN_RESOLUTION}"
        
        # Check blur
        gray = cv2.cvtColor(image_array, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        
        if laplacian_var < MIN_BLUR_THRESHOLD:
            return False, f"Image is too blurry. Please take a clearer photo."
        
        # Check brightness
        mean_brightness = np.mean(gray)
        if mean_brightness < 20:
            return False, "Image is too dark. Please take photo in better lighting."
        if mean_brightness > 235:
            return False, "Image is overexposed. Please adjust camera settings."
        
        logger.info(f"✅ Quality OK - {width}x{height}, Blur: {laplacian_var:.2f}, Brightness: {mean_brightness:.2f}")
        return True, None
        
    except Exception as e:
        logger.error(f"❌ Quality validation error: {e}")
        return False, f"Image quality check failed: {str(e)}"

def preprocess_image(image_array):
    """Preprocess image for model"""
    try:
        # Resize
        resized = cv2.resize(image_array, INPUT_SIZE, interpolation=cv2.INTER_AREA)
        
        # Convert BGR to RGB
        rgb_image = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
        
        # Normalize
        normalized = rgb_image.astype(np.float32) / 255.0
        
        # Expand dimensions
        batch = np.expand_dims(normalized, axis=0)
        
        return batch
        
    except Exception as e:
        raise Exception(f"Preprocessing failed: {str(e)}")

def map_category(user_category):
    """Map user category to model class"""
    return CATEGORY_MAPPING.get(user_category.lower(), user_category.lower())

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy' if model is not None else 'model_not_loaded',
        'service': 'Smart Image Validation Service',
        'model_loaded': model is not None,
        'model_path': MODEL_PATH,
        'classes': CLASS_LABELS,
        'min_confidence': MIN_CONFIDENCE
    }), 200

@app.route('/validate', methods=['POST'])
def validate_image():
    """
    Smart validation endpoint using cityintel_model.h5
    
    Expected form data:
        - image: Image file
        - required_class: Required category (e.g., 'water', 'road', 'electricity', 'sanitation')
    
    Returns:
        JSON response with validation result
    """
    start_time = datetime.now()
    
    try:
        # Check if model is loaded
        if model is None:
            logger.error("❌ Model not loaded")
            return jsonify({
                'success': False,
                'message': 'Validation service not ready. Model not loaded.'
            }), 503
        
        # Check image file
        if 'image' not in request.files:
            return jsonify({
                'success': False,
                'message': 'No image file provided'
            }), 400
        
        image_file = request.files['image']
        
        if image_file.filename == '':
            return jsonify({
                'success': False,
                'message': 'No image file selected'
            }), 400
        
        # Check required_class
        required_class = request.form.get('required_class', '').strip()
        if not required_class:
            return jsonify({
                'success': False,
                'message': 'Required category not specified'
            }), 400
        
        # Map to model class
        mapped_class = map_category(required_class)
        
        if mapped_class not in CLASS_LABELS:
            return jsonify({
                'success': False,
                'message': f'Unsupported category: {required_class}'
            }), 400
        
        # Check file size
        image_file.seek(0, os.SEEK_END)
        file_size = image_file.tell()
        image_file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            return jsonify({
                'success': False,
                'message': f'File size exceeds {MAX_FILE_SIZE / (1024*1024)}MB limit'
            }), 400
        
        # Read and decode image
        try:
            image_bytes = image_file.read()
            image = Image.open(io.BytesIO(image_bytes))
            image_array = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        except Exception as e:
            logger.error(f"❌ Failed to decode image: {e}")
            return jsonify({
                'success': False,
                'message': 'Invalid image format or corrupted file'
            }), 400
        
        logger.info(f"🔍 Validating image for category: '{required_class}' (mapped to '{mapped_class}')")
        
        # Step 1: Quality validation
        is_quality_valid, quality_error = validate_image_quality(image_array)
        if not is_quality_valid:
            logger.warning(f"❌ Quality check failed: {quality_error}")
            return jsonify({
                'success': False,
                'message': quality_error,
                'data': {
                    'accepted': False,
                    'reason': quality_error,
                    'validation_stage': 'quality_check'
                }
            }), 200
        
        # Step 2: AI model prediction
        preprocessed = preprocess_image(image_array)
        predictions = model.predict(preprocessed, verbose=0)
        probabilities = predictions[0]
        
        # Get predicted class
        predicted_class_index = np.argmax(probabilities)
        predicted_class = CLASS_LABELS[predicted_class_index]
        predicted_confidence = float(probabilities[predicted_class_index])
        
        # Get confidence for required class
        required_class_index = CLASS_LABELS.index(mapped_class)
        required_class_confidence = float(probabilities[required_class_index])
        
        # All predictions
        all_predictions = {
            CLASS_LABELS[i]: float(probabilities[i])
            for i in range(len(CLASS_LABELS))
        }
        
        # Calculate processing time
        processing_time = (datetime.now() - start_time).total_seconds()
        
        # Validation logic
        if predicted_class == mapped_class and required_class_confidence >= MIN_CONFIDENCE:
            # Image matches selected category with good confidence
            logger.info(f"✅ Image ACCEPTED - Predicted: {predicted_class} ({predicted_confidence*100:.1f}%), Required: {mapped_class} ({required_class_confidence*100:.1f}%)")
            return jsonify({
                'success': True,
                'message': f"Valid {mapped_class} image detected with {required_class_confidence*100:.1f}% confidence",
                'data': {
                    'accepted': True,
                    'predicted_class': predicted_class,
                    'predicted_confidence': round(predicted_confidence, 3),
                    'required_class': mapped_class,
                    'required_class_confidence': round(required_class_confidence, 3),
                    'all_predictions': all_predictions,
                    'processing_time': round(processing_time, 3)
                }
            }), 200
        
        elif required_class_confidence >= MIN_CONFIDENCE:
            # Required class has good confidence but not the top prediction
            logger.info(f"✅ Image ACCEPTED - Required class '{mapped_class}' has {required_class_confidence*100:.1f}% confidence (Top: {predicted_class} {predicted_confidence*100:.1f}%)")
            return jsonify({
                'success': True,
                'message': f"Image shows {mapped_class} content with {required_class_confidence*100:.1f}% confidence",
                'data': {
                    'accepted': True,
                    'predicted_class': predicted_class,
                    'predicted_confidence': round(predicted_confidence, 3),
                    'required_class': mapped_class,
                    'required_class_confidence': round(required_class_confidence, 3),
                    'all_predictions': all_predictions,
                    'processing_time': round(processing_time, 3)
                }
            }), 200
        
        else:
            # Image doesn't match selected category
            logger.warning(f"❌ Image REJECTED - Predicted: {predicted_class} ({predicted_confidence*100:.1f}%), Required: {mapped_class} ({required_class_confidence*100:.1f}%)")
            return jsonify({
                'success': False,
                'message': f"Image does not match '{required_class}' category. Detected: {predicted_class} ({predicted_confidence*100:.1f}%). Please upload a relevant image.",
                'data': {
                    'accepted': False,
                    'reason': f"Image shows '{predicted_class}' content, not '{mapped_class}'",
                    'predicted_class': predicted_class,
                    'predicted_confidence': round(predicted_confidence, 3),
                    'required_class': mapped_class,
                    'required_class_confidence': round(required_class_confidence, 3),
                    'all_predictions': all_predictions,
                    'processing_time': round(processing_time, 3)
                }
            }), 200
        
    except Exception as e:
        logger.error(f"❌ Validation error: {e}", exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Validation failed: {str(e)}'
        }), 500

@app.route('/supported-categories', methods=['GET'])
def get_supported_categories():
    """Get list of supported categories"""
    return jsonify({
        'success': True,
        'categories': CLASS_LABELS,
        'category_mapping': CATEGORY_MAPPING
    }), 200

# Load model at startup
if __name__ == '__main__':
    port = int(os.getenv('PORT', 8002))
    
    logger.info("=" * 60)
    logger.info("🚀 Starting Smart Image Validation Service")
    logger.info("=" * 60)
    
    # Load model
    if load_model():
        logger.info("=" * 60)
        logger.info("✅ Service ready to validate images")
        logger.info(f"📋 Supported categories: {CLASS_LABELS}")
        logger.info(f"📋 Min confidence: {MIN_CONFIDENCE*100}%")
        logger.info("=" * 60)
    else:
        logger.error("=" * 60)
        logger.error("⚠️ Service started but model not loaded")
        logger.error("=" * 60)
    
    app.run(host='0.0.0.0', port=port, debug=False)
