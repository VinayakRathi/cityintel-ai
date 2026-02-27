"""
Strict AI-Based Image Validation Service using YOLOv8
Production-ready implementation with comprehensive validation rules
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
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
MIN_CONFIDENCE = 0.75
MIN_RESOLUTION = 300
MIN_BLUR_THRESHOLD = 100.0
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# Load YOLOv8 model
MODEL_PATH = os.getenv('YOLO_MODEL_PATH', 'yolov8n.pt')
try:
    model = YOLO(MODEL_PATH)
    logger.info(f"✅ YOLOv8 model loaded successfully: {MODEL_PATH}")
except Exception as e:
    logger.error(f"❌ Failed to load YOLOv8 model: {e}")
    raise

# COCO class names mapping for common city issues
# Maps issue categories to detectable YOLO objects
CLASS_MAPPING = {
    # Garbage/Waste related
    'garbage': ['bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 
                'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake',
                'backpack', 'handbag', 'suitcase'],
    'waste': ['bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl'],
    'trash': ['bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl'],
    'litter': ['bottle', 'cup', 'fork', 'knife', 'spoon', 'bowl'],
    
    # Road/Infrastructure issues - detect vehicles as context
    'pothole': ['car', 'truck', 'bus', 'motorcycle', 'bicycle'],
    'road': ['car', 'truck', 'bus', 'motorcycle', 'bicycle'],
    'crack': ['car', 'truck', 'bus', 'motorcycle'],
    
    # Water issues - STRICT: Reject if no water-related context
    # For water issues, we need to see outdoor/infrastructure context
    # Buildings alone should be rejected
    'water': ['fire hydrant', 'umbrella', 'backpack'],  # Very specific water-related objects
    'pipeline': ['fire hydrant'],
    'leak': ['fire hydrant', 'umbrella'],
    'flood': ['umbrella', 'boat'],
    'flooding': ['umbrella', 'boat'],
    
    # Electrical/Street light - detect poles/lights as context
    'electricity': ['traffic light', 'person', 'car'],
    'streetlight': ['traffic light', 'person', 'car'],
    'light': ['traffic light', 'person'],
    'pole': ['traffic light', 'person'],
    'wire': ['person', 'car', 'traffic light'],
    
    # Animals
    'dog': ['dog'],
    'stray dog': ['dog'],
    'dead dog': ['dog'],
    'cat': ['cat'],
    'stray cat': ['cat'],
    'cow': ['cow'],
    'cattle': ['cow'],
    'animal': ['dog', 'cat', 'cow', 'horse', 'sheep', 'bird'],
    
    # Vehicles
    'car': ['car'],
    'vehicle': ['car', 'truck', 'bus', 'motorcycle'],
    'parking': ['car', 'truck', 'bus', 'motorcycle'],
    'accident': ['car', 'truck', 'bus', 'motorcycle', 'person'],
    
    # People/Crowd
    'person': ['person'],
    'people': ['person'],
    'crowd': ['person'],
    'encroachment': ['person', 'chair', 'bench'],
    
    # Traffic
    'traffic': ['car', 'truck', 'bus', 'motorcycle', 'traffic light'],
    'traffic light': ['traffic light'],
    'signal': ['traffic light'],
    
    # Furniture/Objects
    'bench': ['bench'],
    'chair': ['chair'],
    'bicycle': ['bicycle'],
    'bike': ['bicycle'],
    
    # Generic fallback - look for any common urban objects
    'other': ['person', 'car', 'truck', 'bus', 'traffic light', 'bicycle', 'motorcycle']
}


def validate_image_quality(image_array):
    """
    Validate image quality using multiple checks
    
    Args:
        image_array: numpy array of the image
        
    Returns:
        tuple: (is_valid, error_message)
    """
    try:
        # Check 1: Resolution validation
        height, width = image_array.shape[:2]
        if height < MIN_RESOLUTION or width < MIN_RESOLUTION:
            return False, f"Image resolution too low: {width}x{height}. Minimum required: {MIN_RESOLUTION}x{MIN_RESOLUTION}"
        
        # Check 2: Blur detection using Laplacian variance
        gray = cv2.cvtColor(image_array, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        
        if laplacian_var < MIN_BLUR_THRESHOLD:
            return False, f"Image is too blurry (variance: {laplacian_var:.2f}). Minimum required: {MIN_BLUR_THRESHOLD}"
        
        # Check 3: Brightness validation
        mean_brightness = np.mean(gray)
        if mean_brightness < 20:
            return False, f"Image is too dark (brightness: {mean_brightness:.2f})"
        if mean_brightness > 235:
            return False, f"Image is overexposed (brightness: {mean_brightness:.2f})"
        
        logger.info(f"✅ Image quality validated - Resolution: {width}x{height}, Blur: {laplacian_var:.2f}, Brightness: {mean_brightness:.2f}")
        return True, None
        
    except Exception as e:
        logger.error(f"❌ Error in image quality validation: {e}")
        return False, f"Image quality validation failed: {str(e)}"


def get_mapped_classes(required_class):
    """
    Get YOLO class names that map to the required class
    
    Args:
        required_class: The required object class (e.g., 'garbage', 'pothole')
        
    Returns:
        list: List of YOLO class names to detect
    """
    return CLASS_MAPPING.get(required_class.lower(), [required_class.lower()])


def validate_with_yolo(image_array, required_class):
    """
    Perform strict YOLOv8 object detection validation
    
    Args:
        image_array: numpy array of the image
        required_class: Required object class to detect
        
    Returns:
        dict: Validation result with detailed information
    """
    try:
        # Get mapped classes for detection
        target_classes = get_mapped_classes(required_class)
        logger.info(f"🔍 Detecting objects for class '{required_class}': {target_classes}")
        
        # Run YOLOv8 inference
        results = model(image_array, conf=MIN_CONFIDENCE, verbose=False)
        
        if not results or len(results) == 0:
            return {
                'accepted': False,
                'reason': 'No objects detected in the image',
                'confidence': 0.0,
                'detected_objects': []
            }
        
        # Extract detections
        detections = results[0].boxes
        
        if len(detections) == 0:
            return {
                'accepted': False,
                'reason': f'No objects detected with confidence >= {MIN_CONFIDENCE}',
                'confidence': 0.0,
                'detected_objects': []
            }
        
        # Process detections
        detected_objects = []
        max_confidence = 0.0
        required_object_found = False
        
        for box in detections:
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            class_name = model.names[class_id]
            
            detected_objects.append({
                'class': class_name,
                'confidence': round(confidence, 3),
                'bbox': box.xyxy[0].tolist()
            })
            
            # Check if detected class matches required class
            if class_name.lower() in [tc.lower() for tc in target_classes]:
                required_object_found = True
                max_confidence = max(max_confidence, confidence)
        
        logger.info(f"📊 Detected {len(detected_objects)} objects: {[obj['class'] for obj in detected_objects]}")
        
        # Strict validation logic
        if not required_object_found:
            return {
                'accepted': False,
                'reason': f"Required object '{required_class}' not detected. Found: {[obj['class'] for obj in detected_objects]}",
                'confidence': max_confidence,
                'detected_objects': detected_objects
            }
        
        if max_confidence < MIN_CONFIDENCE:
            return {
                'accepted': False,
                'reason': f"Confidence too low: {max_confidence:.3f}. Minimum required: {MIN_CONFIDENCE}",
                'confidence': max_confidence,
                'detected_objects': detected_objects
            }
        
        # All validations passed
        return {
            'accepted': True,
            'reason': f"Valid '{required_class}' detected with confidence {max_confidence:.3f}",
            'confidence': max_confidence,
            'detected_objects': detected_objects
        }
        
    except Exception as e:
        logger.error(f"❌ YOLOv8 validation error: {e}")
        return {
            'accepted': False,
            'reason': f'Object detection failed: {str(e)}',
            'confidence': 0.0,
            'detected_objects': []
        }


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Strict Image Validation Service',
        'model': MODEL_PATH,
        'min_confidence': MIN_CONFIDENCE,
        'min_resolution': MIN_RESOLUTION,
        'min_blur_threshold': MIN_BLUR_THRESHOLD
    }), 200


@app.route('/validate-image', methods=['POST'])
def validate_image():
    """
    Strict image validation endpoint
    
    Expected form data:
        - image: Image file
        - required_class: Required object class (e.g., 'garbage', 'pothole')
    
    Returns:
        JSON response with validation result
    """
    start_time = datetime.now()
    
    try:
        # Validation 1: Check if image file is present
        if 'image' not in request.files:
            logger.warning("❌ No image file in request")
            return jsonify({
                'success': False,
                'message': 'No image file provided'
            }), 400
        
        image_file = request.files['image']
        
        # Validation 2: Check if file is selected
        if image_file.filename == '':
            logger.warning("❌ Empty filename")
            return jsonify({
                'success': False,
                'message': 'No image file selected'
            }), 400
        
        # Validation 3: Check required_class parameter
        required_class = request.form.get('required_class', '').strip()
        if not required_class:
            logger.warning("❌ No required_class specified")
            return jsonify({
                'success': False,
                'message': 'Required object class not specified'
            }), 400
        
        # Validation 4: File size check
        image_file.seek(0, os.SEEK_END)
        file_size = image_file.tell()
        image_file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            logger.warning(f"❌ File too large: {file_size} bytes")
            return jsonify({
                'success': False,
                'message': f'File size exceeds maximum limit of {MAX_FILE_SIZE / (1024*1024)}MB'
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
        
        logger.info(f"🔍 Validating image for class: '{required_class}'")
        
        # Step 1: Image quality validation
        is_quality_valid, quality_error = validate_image_quality(image_array)
        if not is_quality_valid:
            logger.warning(f"❌ Quality validation failed: {quality_error}")
            return jsonify({
                'success': False,
                'message': quality_error,
                'data': {
                    'accepted': False,
                    'reason': quality_error,
                    'validation_stage': 'quality_check'
                }
            }), 200
        
        # Step 2: YOLOv8 object detection validation
        validation_result = validate_with_yolo(image_array, required_class)
        
        # Calculate processing time
        processing_time = (datetime.now() - start_time).total_seconds()
        
        # Prepare response
        if validation_result['accepted']:
            logger.info(f"✅ Image ACCEPTED - {validation_result['reason']} (Processing time: {processing_time:.2f}s)")
            return jsonify({
                'success': True,
                'message': f"Valid image detected: {validation_result['reason']}",
                'data': {
                    'accepted': True,
                    'confidence': validation_result['confidence'],
                    'detected_objects': validation_result['detected_objects'],
                    'processing_time': round(processing_time, 3)
                }
            }), 200
        else:
            logger.warning(f"❌ Image REJECTED - {validation_result['reason']} (Processing time: {processing_time:.2f}s)")
            return jsonify({
                'success': False,
                'message': f"Invalid image - {validation_result['reason']}",
                'data': {
                    'accepted': False,
                    'reason': validation_result['reason'],
                    'confidence': validation_result['confidence'],
                    'detected_objects': validation_result['detected_objects'],
                    'processing_time': round(processing_time, 3)
                }
            }), 200
        
    except Exception as e:
        logger.error(f"❌ Unexpected error in validation: {e}", exc_info=True)
        return jsonify({
            'success': False,
            'message': f'Internal server error: {str(e)}'
        }), 500


@app.route('/supported-classes', methods=['GET'])
def get_supported_classes():
    """Get list of supported object classes"""
    return jsonify({
        'success': True,
        'supported_classes': list(CLASS_MAPPING.keys()),
        'class_mapping': CLASS_MAPPING
    }), 200


if __name__ == '__main__':
    port = int(os.getenv('PORT', 8001))
    logger.info(f"🚀 Starting Strict Image Validation Service on port {port}")
    logger.info(f"📋 Configuration:")
    logger.info(f"   - Model: {MODEL_PATH}")
    logger.info(f"   - Min Confidence: {MIN_CONFIDENCE}")
    logger.info(f"   - Min Resolution: {MIN_RESOLUTION}x{MIN_RESOLUTION}")
    logger.info(f"   - Min Blur Threshold: {MIN_BLUR_THRESHOLD}")
    
    app.run(host='0.0.0.0', port=port, debug=False)
