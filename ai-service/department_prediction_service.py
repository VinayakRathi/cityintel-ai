"""
CityIntel AI - Department Prediction Service
Loads and uses the trained cityintel_model.h5 for automatic department classification
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
import tensorflow as tf
from tensorflow import keras
import cv2
import numpy as np
import requests
from io import BytesIO
import os
from pathlib import Path

app = FastAPI(title="CityIntel Department Prediction Service")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================
# MODEL CONFIGURATION
# ============================================

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'cityintel_model.h5')
INPUT_SIZE = (224, 224)

# Department class labels (order must match model training)
CLASS_LABELS = ['road', 'water', 'electricity', 'sanitation']

# Global model variable (loaded once at startup)
model = None

# ============================================
# PYDANTIC MODELS
# ============================================

class ImageRequest(BaseModel):
    image_url: str

class PredictionResponse(BaseModel):
    department: str
    confidence: float
    all_predictions: Dict[str, float]
    model_loaded: bool

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_path: str
    input_size: List[int]
    classes: List[str]

# ============================================
# MODEL LOADING
# ============================================

def load_model_once():
    """
    Load the TensorFlow/Keras model ONCE at startup.
    This ensures the model is not reloaded on every request.
    """
    global model
    
    try:
        if not os.path.exists(MODEL_PATH):
            print(f"❌ Model file not found at: {MODEL_PATH}")
            print(f"⚠️ Please ensure cityintel_model.h5 is placed in the models/ directory")
            return False
        
        print(f"📦 Loading model from: {MODEL_PATH}")
        model = keras.models.load_model(MODEL_PATH)
        print(f"✅ Model loaded successfully!")
        print(f"📊 Model input shape: {model.input_shape}")
        print(f"📊 Model output shape: {model.output_shape}")
        print(f"🏷️ Classes: {CLASS_LABELS}")
        
        return True
        
    except Exception as e:
        print(f"❌ Failed to load model: {str(e)}")
        model = None
        return False

# ============================================
# IMAGE PREPROCESSING
# ============================================

def download_image(url: str) -> np.ndarray:
    """
    Download image from URL and return as numpy array.
    """
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        
        # Convert to numpy array
        image_array = np.asarray(bytearray(response.content), dtype=np.uint8)
        image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)
        
        if image is None:
            raise ValueError("Failed to decode image")
        
        return image
        
    except requests.exceptions.Timeout:
        raise HTTPException(status_code=408, detail="Image download timeout")
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=400, detail=f"Failed to download image: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {str(e)}")

def preprocess_image(image: np.ndarray) -> np.ndarray:
    """
    Preprocess image for model prediction:
    1. Resize to 224x224
    2. Normalize pixels (divide by 255)
    3. Expand dimensions for batch processing
    """
    try:
        # Resize to model input size
        resized = cv2.resize(image, INPUT_SIZE, interpolation=cv2.INTER_AREA)
        
        # Convert BGR to RGB (OpenCV loads as BGR)
        rgb_image = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
        
        # Normalize pixel values to [0, 1]
        normalized = rgb_image.astype(np.float32) / 255.0
        
        # Expand dimensions to create batch of 1
        batch = np.expand_dims(normalized, axis=0)
        
        return batch
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image preprocessing failed: {str(e)}")

# ============================================
# PREDICTION ENDPOINTS
# ============================================

@app.post("/predict-department-from-image", response_model=PredictionResponse)
async def predict_department(request: ImageRequest):
    """
    Predict department from uploaded image using cityintel_model.h5
    """
    global model
    
    # Check if model is loaded
    if model is None:
        raise HTTPException(
            status_code=503, 
            detail="Model not loaded. Please check server logs and ensure cityintel_model.h5 exists in models/ directory"
        )
    
    try:
        # Download and preprocess image
        print(f"🔍 Processing image: {request.image_url}")
        image = download_image(request.image_url)
        preprocessed = preprocess_image(image)
        
        # Make prediction
        predictions = model.predict(preprocessed, verbose=0)
        
        # Get prediction probabilities for all classes
        probabilities = predictions[0]
        
        # Find class with highest probability
        predicted_class_index = np.argmax(probabilities)
        predicted_department = CLASS_LABELS[predicted_class_index]
        confidence = float(probabilities[predicted_class_index])
        
        # Create dictionary of all predictions
        all_predictions = {
            CLASS_LABELS[i]: float(probabilities[i])
            for i in range(len(CLASS_LABELS))
        }
        
        print(f"✅ Prediction: {predicted_department} ({confidence*100:.2f}% confidence)")
        
        return PredictionResponse(
            department=predicted_department,
            confidence=confidence,
            all_predictions=all_predictions,
            model_loaded=True
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint to verify model is loaded and service is ready
    """
    return HealthResponse(
        status="healthy" if model is not None else "model_not_loaded",
        model_loaded=model is not None,
        model_path=MODEL_PATH,
        input_size=list(INPUT_SIZE),
        classes=CLASS_LABELS
    )

# ============================================
# STARTUP EVENT
# ============================================

@app.on_event("startup")
async def startup_event():
    """
    Load model when service starts
    """
    print("=" * 60)
    print("🚀 CityIntel Department Prediction Service Starting...")
    print("=" * 60)
    
    # Create models directory if it doesn't exist
    models_dir = os.path.dirname(MODEL_PATH)
    os.makedirs(models_dir, exist_ok=True)
    
    # Load model
    success = load_model_once()
    
    if success:
        print("=" * 60)
        print("✅ Service ready to accept prediction requests")
        print("=" * 60)
    else:
        print("=" * 60)
        print("⚠️ Service started but model not loaded")
        print("⚠️ Please place cityintel_model.h5 in models/ directory")
        print("=" * 60)

# ============================================
# MAIN
# ============================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
