"""
Teachable Machine Image Validation Service
Validates civic issue images using custom Teachable Machine model
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
from tensorflow import keras
from PIL import Image
import numpy as np
import os
import logging
from werkzeug.utils import secure_filename
import requests
from io import BytesIO

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
UPLOAD_FOLDER = 'temp_uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}
MIN_CONFIDENCE = 0.80  # 80% confidence threshold
MODEL_URL = 'https://teachablemachine.withgoogle.com/models/Q1rPR67bI/'

# Ensure upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Class labels mapping (update based on your TM model classes)
CLASS_LABELS = {
    'pothole': 'pothole',
    'garbage': 'garbage', 
    'water_leakage': 'water_leakage',
    'streetlight': 'streetlight',
    'drainage': 'drainage',
    'road_damage': 'road_damage'
}

# Load Teachable Machine model
model = None
class_names = []

def load_teachable_machine_model():
    """Load model from Teachable Machine"""
    global model, class_names
    try:
        # Download model files
        model_json_url = MODEL_URL + 'model.json'
        metadata_url = MODEL_URL + 'metadata.json'
        
        logger.info(f"Loading Teachable Machine model from {MODEL_URL}")
        
        # Load model using TensorFlow.js format
        model = keras.models.load_model(
            MODEL_URL.rstrip('/'),
            compile=False
        )
        
        # Load class names from metadata
        metadata_response = requests.get(metadata_url)
        if metadata_response.status_code == 200:
            metadata = metadata_response.json()
            class_names = [label['name'] for label in metadata.get('labels', [])]
            logger.info(f"Loaded {len(class_names)} classes: {class_names}")
        else:
            logger.warning("Could not load metadata, using default class names")
            class_names = list(CLASS_LABELS.keys())
        
        logger.info("Teachable Machine model loaded successfully")
        return True
        
    except Exception as e:
        logger.error(f"Failed to load Teachable Machine model: {str(e)}")
        logger.info("Attempting to load from local keras_model.h5...")
        
        # Fallback: try loading local model
        try:
            model_path = os.path.join(os.path.dirname(__file__), 'keras_model.h5')
            labels_path = os.path.join(os.path.dirname(__file__), 'labels.txt')
            
            if os.path.exists(model_path):
                model = keras.models.load_model(model_path, compile=False)
                
                # Load labels
                if os.path.exists(labels_path):
                    with open(labels_path, 'r') as f:
                        class_names = [line.strip().split(' ', 1)[1] for line in f.readlines()]
                else:
                    class_names = list(CLASS_LABELS.keys())
                
                logger.info(f"Loaded local model with {len(class_names)} classes")
                return True
            else:
                logger.error("No local model found. Please download model files.")
                return False
                
        except Exception as local_error:
            logger.error(f"Failed to load local model: {str(local_error)}")
            return False

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def preprocess_image(image_path):
    """
    Preprocess image for Teachable Machine model
    TM models expect 224x224 RGB images normalized to [0, 1]
    """
    try:
        # Load image
        img = Image.open(image_path).convert('RGB')
        
        # Resize to 224x224 (Teachable Machine standard)
        img = img.resize((224, 224), Image.LANCZOS)
        
        # Convert to numpy array
        img_array = np.array(img, dtype=np.float32)
        
        # Normalize to [0, 1]
        img_array = img_array / 255.0
        
        # Add batch dimension
        img_array = np.expand_dims(img_array, axis=0)
        
        return img_array
        
    except Exception as e:
        logger.error(f"Error preprocessing image: {str(e)}")
        raise

def predict_image_class(image_path):
    """
    Run prediction on image using Teachable Machine model
    Returns: (predicted_class, confidence, all_predictions)
    """
    try:
        if model is None:
            raise Exception("Model not loaded")
        
        # Preprocess image
        processed_image = preprocess_image(image_path)
        
        # Run prediction
        predictions = model.predict(processed_image, verbose=0)[0]
        
        # Get top prediction
        top_index = np.argmax(predictions)
        top_confidence = float(predictions[top_index])
        predicted_class = class_names[top_index] if top_index < len(class_names) else f"class_{top_index}"
        
        # Get all predictions
        all_predictions = [
            {
                'class': class_names[i] if i < len(class_names) else f"class_{i}",
                'confidence': float(predictions[i])
            }
            for i in range(len(predictions))
        ]
        
        # Sort by confidence
        all_predictions.sort(key=lambda x: x['confidence'], reverse=True)
        
        logger.info(f"Prediction: {predicted_class} ({top_confidence:.2%})")
        
        return predicted_class, top_confidence, all_predictions
        
    except Exception as e:
        logger.error(f"Error during prediction: {str(e)}")
        raise

def normalize_class_name(class_name):
    """Normalize class names for comparison"""
    return class_name.lower().replace(' ', '_').replace('-', '_')

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'classes': class_names,
        'min_confidence': MIN_CONFIDENCE
    }), 200

@app.route('/validate-image', methods=['POST'])
def validate_image():
    """
    Main endpoint for Teachable Machine image validation
    
    Expected form data:
    - image: image file
    - required_class: string (e.g., "pothole", "garbage", "water_leakage")
    
    Returns:
    - accepted: boolean (true if validation passed)
    - message: string (validation result message)
    - confidence: float (prediction confidence)
    - predicted_class: string (what the model detected)
    - all_predictions: array (all class predictions)
    """
    try:
        # Check if model is loaded
        if model is None:
            return jsonify({
                'accepted': False,
                'message': 'AI model not loaded. Please contact administrator.'
            }), 500
        
        # Check if image file is present
        if 'image' not in request.files:
            return jsonify({
                'accepted': False,
                'message': 'No image file provided'
            }), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({
                'accepted': False,
                'message': 'No image file selected'
            }), 400
        
        # Check if required_class is provided
        required_class = request.form.get('required_class', '').strip()
        if not required_class:
            return jsonify({
                'accepted': False,
                'message': 'Required problem type not specified'
            }), 400
        
        # Validate file extension
        if not allowed_file(file.filename):
            return jsonify({
                'accepted': False,
                'message': f'Invalid file type. Allowed: {", ".join(ALLOWED_EXTENSIONS)}'
            }), 400
        
        # Save file temporarily
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        file.save(filepath)
        
        try:
            # Run prediction
            predicted_class, confidence, all_predictions = predict_image_class(filepath)
            
            # Normalize class names for comparison
            predicted_normalized = normalize_class_name(predicted_class)
            required_normalized = normalize_class_name(required_class)
            
            # Check if prediction matches required class
            is_match = predicted_normalized == required_normalized
            
            # Check if confidence meets threshold
            meets_threshold = confidence >= MIN_CONFIDENCE
            
            # Validation passes if both conditions are met
            validation_passed = is_match and meets_threshold
            
            # Prepare response message
            if validation_passed:
                message = f"✓ Image validated: {predicted_class} detected with {confidence:.1%} confidence"
            elif not is_match:
                message = f"✗ Image mismatch: Expected '{required_class}' but detected '{predicted_class}' ({confidence:.1%})"
            else:
                message = f"✗ Low confidence: Detected '{predicted_class}' with only {confidence:.1%} confidence (minimum {MIN_CONFIDENCE:.0%} required)"
            
            logger.info(f"Validation result: {message}")
            
            return jsonify({
                'accepted': validation_passed,
                'message': message,
                'confidence': confidence,
                'predicted_class': predicted_class,
                'required_class': required_class,
                'all_predictions': all_predictions[:3],  # Top 3 predictions
                'threshold': MIN_CONFIDENCE
            }), 200
        
        finally:
            # Clean up temporary file
            if os.path.exists(filepath):
                os.remove(filepath)
    
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        return jsonify({
            'accepted': False,
            'message': f'Server error: {str(e)}'
        }), 500

@app.route('/supported-classes', methods=['GET'])
def get_supported_classes():
    """Return list of classes that the model can detect"""
    if model is None:
        return jsonify({
            'error': 'Model not loaded'
        }), 500
    
    return jsonify({
        'classes': class_names,
        'min_confidence': MIN_CONFIDENCE
    }), 200

if __name__ == '__main__':
    # Load model on startup
    load_teachable_machine_model()
    
    # Start server
    port = int(os.environ.get('PORT', 5002))
    app.run(host='0.0.0.0', port=port, debug=False)
