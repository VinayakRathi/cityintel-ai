from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
import cv2
import numpy as np
import os
from werkzeug.utils import secure_filename
import logging

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration
UPLOAD_FOLDER = 'temp_uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}
MIN_CONFIDENCE = 0.75
MIN_RESOLUTION = 300
BLUR_THRESHOLD = 100

# Ensure upload folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Load YOLOv8 model
try:
    model = YOLO('yolov8n.pt')  # Using nano model for speed, can use yolov8s.pt or yolov8m.pt for better accuracy
    logger.info("YOLOv8 model loaded successfully")
except Exception as e:
    logger.error(f"Failed to load YOLOv8 model: {str(e)}")
    model = None

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def check_image_blur(image):
    """
    Check if image is blurry using Laplacian variance
    Returns: (is_clear, variance)
    """
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    return laplacian_var >= BLUR_THRESHOLD, laplacian_var

def check_image_resolution(image):
    """
    Check if image meets minimum resolution requirements
    Returns: (is_valid, height, width)
    """
    height, width = image.shape[:2]
    is_valid = height >= MIN_RESOLUTION and width >= MIN_RESOLUTION
    return is_valid, height, width

def validate_image_quality(image_path):
    """
    Perform quality checks on the image
    Returns: (is_valid, error_message)
    """
    try:
        # Read image
        image = cv2.imread(image_path)
        if image is None:
            return False, "Failed to read image file"
        
        # Check resolution
        is_valid_res, height, width = check_image_resolution(image)
        if not is_valid_res:
            return False, f"Image resolution too low ({width}x{height}). Minimum required: {MIN_RESOLUTION}x{MIN_RESOLUTION}"
        
        # Check blur
        is_clear, blur_score = check_image_blur(image)
        if not is_clear:
            return False, f"Image is too blurry (score: {blur_score:.2f}). Minimum required: {BLUR_THRESHOLD}"
        
        return True, None
        
    except Exception as e:
        return False, f"Error during quality check: {str(e)}"

def detect_objects(image_path, required_class):
    """
    Perform object detection using YOLOv8
    Returns: (is_valid, confidence, detected_classes, message)
    """
    try:
        if model is None:
            return False, 0.0, [], "YOLOv8 model not loaded"
        
        # Run inference
        results = model(image_path, conf=MIN_CONFIDENCE)
        
        if len(results) == 0:
            return False, 0.0, [], "No objects detected in image"
        
        # Extract detections
        detections = results[0]
        
        if len(detections.boxes) == 0:
            return False, 0.0, [], f"No objects detected with confidence >= {MIN_CONFIDENCE}"
        
        # Get class names and confidences
        detected_objects = []
        required_object_found = False
        max_confidence = 0.0
        
        for box in detections.boxes:
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            class_name = model.names[class_id].lower()
            
            detected_objects.append({
                'class': class_name,
                'confidence': confidence
            })
            
            # Check if required class is detected
            if class_name == required_class.lower():
                required_object_found = True
                max_confidence = max(max_confidence, confidence)
        
        if not required_object_found:
            detected_classes = [obj['class'] for obj in detected_objects]
            return False, 0.0, detected_classes, f"Required object '{required_class}' not detected. Found: {', '.join(detected_classes)}"
        
        if max_confidence < MIN_CONFIDENCE:
            return False, max_confidence, [required_class], f"Confidence too low ({max_confidence:.2f}). Minimum required: {MIN_CONFIDENCE}"
        
        return True, max_confidence, [required_class], f"Valid {required_class} detected with confidence {max_confidence:.2f}"
        
    except Exception as e:
        logger.error(f"Error during object detection: {str(e)}")
        return False, 0.0, [], f"Error during detection: {str(e)}"

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None
    }), 200

@app.route('/validate-image', methods=['POST'])
def validate_image():
    """
    Main endpoint for image validation
    Expected form data:
    - image: image file
    - required_class: string (e.g., "garbage", "pothole", "person", etc.)
    """
    try:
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
                'message': 'Required object class not specified'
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
            # Step 1: Quality validation
            is_quality_valid, quality_error = validate_image_quality(filepath)
            if not is_quality_valid:
                return jsonify({
                    'accepted': False,
                    'message': quality_error
                }), 200
            
            # Step 2: Object detection
            is_detected, confidence, detected_classes, detection_message = detect_objects(filepath, required_class)
            
            if is_detected:
                return jsonify({
                    'accepted': True,
                    'message': detection_message,
                    'confidence': confidence,
                    'detected_class': required_class
                }), 200
            else:
                return jsonify({
                    'accepted': False,
                    'message': detection_message,
                    'confidence': confidence,
                    'detected_classes': detected_classes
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
    """Return list of classes that YOLOv8 can detect"""
    if model is None:
        return jsonify({
            'error': 'Model not loaded'
        }), 500
    
    return jsonify({
        'classes': list(model.names.values())
    }), 200

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=False)
