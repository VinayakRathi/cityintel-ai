from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input, decode_predictions
from tensorflow.keras.preprocessing import image
import numpy as np
import requests
from io import BytesIO
from transformers import pipeline
import os
import re

app = FastAPI(title="CityIntel AI Municipal Work Assignment Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = MobileNetV2(weights='imagenet')
nlp_classifier = pipeline("zero-shot-classification", model="facebook/bart-large-mnli")

CATEGORY_MAPPING = {
    'pothole': ['street', 'road', 'pavement', 'asphalt', 'crack'],
    'streetlight': ['lamp', 'light', 'pole', 'street_sign'],
    'garbage': ['trash', 'waste', 'garbage', 'litter', 'bin'],
    'water': ['water', 'pipe', 'leak', 'fountain', 'hydrant'],
    'electricity': ['wire', 'cable', 'power', 'electric', 'transformer']
}

class ImageRequest(BaseModel):
    image_url: str

class TextRequest(BaseModel):
    text: str

class WorkAssignmentRequest(BaseModel):
    complaint_type: str
    location: str
    description: str
    impact: Optional[str] = ""
    image_summary: Optional[str] = ""

class WorkAssignmentResponse(BaseModel):
    priority: str
    sla_hours: int
    resources: List[str]
    reason: str

def download_image(url: str):
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        img = image.load_img(BytesIO(response.content), target_size=(224, 224))
        return img
    except requests.exceptions.Timeout:
        raise HTTPException(status_code=408, detail="Image download timeout")
    except requests.exceptions.RequestException as e:
        raise HTTPException(status_code=400, detail=f"Failed to download image: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image format: {str(e)}")

def classify_to_category(predictions):
    for pred in predictions:
        label = pred[1].lower()
        for category, keywords in CATEGORY_MAPPING.items():
            if any(keyword in label for keyword in keywords):
                return category, pred[2]
    return 'other', predictions[0][2]

@app.post("/predict")
async def predict_image(request: ImageRequest):
    try:
        img = download_image(request.image_url)
        img_array = image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0)
        img_array = preprocess_input(img_array)
        
        predictions = model.predict(img_array)
        decoded = decode_predictions(predictions, top=5)[0]
        
        category, confidence = classify_to_category(decoded)
        
        return {
            "category": category,
            "confidence": float(confidence),
            "raw_predictions": [
                {"label": label, "score": float(score)}
                for (_, label, score) in decoded
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/analyze-text")
async def analyze_text(request: TextRequest):
    try:
        categories = list(CATEGORY_MAPPING.keys())
        result = nlp_classifier(request.text, categories)
        
        return {
            "category": result['labels'][0],
            "confidence": result['scores'][0],
            "all_scores": dict(zip(result['labels'], result['scores']))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Text analysis failed: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "healthy", "model": "MobileNetV2"}

# ============================================
# MUNICIPAL WORK ASSIGNMENT ENGINE
# ============================================

def analyze_severity(complaint_type: str, description: str, impact: str, image_summary: str) -> dict:
    """
    Analyze complaint and determine priority, SLA, and resources.
    Acts like an experienced municipal control room officer.
    """
    
    # Normalize inputs for analysis
    full_text = f"{complaint_type} {description} {impact} {image_summary}".lower()
    
    # HIGH PRIORITY INDICATORS
    high_priority_keywords = [
        'sewage overflow', 'sewage leak', 'sewage burst', 'sewage flooding',
        'water pipeline burst', 'water burst', 'major leak', 'no water supply',
        'water contamination', 'dirty water', 'polluted water',
        'dangerous pothole', 'road collapse', 'road cave', 'deep pothole',
        'electrical hazard', 'exposed wire', 'electric shock', 'power line down',
        'fire hazard', 'gas leak', 'explosion risk',
        'blocking road', 'traffic blocked', 'accident risk',
        'health hazard', 'disease risk', 'mosquito breeding',
        'many households', 'entire area', 'whole colony', 'multiple families',
        'overflow', 'flooding', 'waterlogging'
    ]
    
    # MEDIUM PRIORITY INDICATORS
    medium_priority_keywords = [
        'minor leak', 'slow drainage', 'partial blockage',
        'streetlight not working', 'street light out', 'dark street',
        'garbage not collected', 'trash pile', 'waste accumulation',
        'small pothole', 'crack in road', 'uneven surface',
        'maintenance needed', 'repair required',
        'few houses', 'localized issue', 'single household'
    ]
    
    # LOW PRIORITY INDICATORS
    low_priority_keywords = [
        'cosmetic', 'paint', 'beautification',
        'non-urgent', 'minor issue', 'small problem',
        'isolated', 'single complaint'
    ]
    
    # Count keyword matches
    high_score = sum(1 for keyword in high_priority_keywords if keyword in full_text)
    medium_score = sum(1 for keyword in medium_priority_keywords if keyword in full_text)
    low_score = sum(1 for keyword in low_priority_keywords if keyword in full_text)
    
    # Complaint type based priority
    complaint_lower = complaint_type.lower()
    
    # Determine priority
    priority = "MEDIUM"  # Default
    sla_hours = 18
    resources = []
    reason = ""
    
    # HIGH PRIORITY CASES
    if high_score >= 2 or any(keyword in full_text for keyword in [
        'sewage overflow', 'water burst', 'pipeline burst', 'road collapse',
        'electrical hazard', 'exposed wire', 'health hazard', 'contamination'
    ]):
        priority = "HIGH"
        
        # Determine SLA based on severity
        if 'burst' in full_text or 'overflow' in full_text or 'collapse' in full_text:
            sla_hours = 2
            reason = "Critical infrastructure failure requiring immediate response"
        elif 'contamination' in full_text or 'health hazard' in full_text:
            sla_hours = 3
            reason = "Public health risk requiring urgent intervention"
        elif 'blocking' in full_text or 'accident risk' in full_text:
            sla_hours = 4
            reason = "Public safety hazard affecting traffic and movement"
        else:
            sla_hours = 6
            reason = "Severe issue affecting multiple households or essential services"
        
        # Determine resources for HIGH priority
        if any(word in full_text for word in ['burst', 'collapse', 'overflow', 'blocking', 'hazard']):
            resources.append("Barricades")
        if any(word in full_text for word in ['repair', 'fix', 'digging', 'cleaning', 'technical']):
            resources.append("Machinery")
        if any(word in full_text for word in ['pipe', 'replacement', 'cement', 'cover', 'parts']):
            resources.append("Raw Materials")
    
    # LOW PRIORITY CASES
    elif low_score >= 2 or any(keyword in full_text for keyword in [
        'cosmetic', 'beautification', 'non-urgent', 'paint'
    ]):
        priority = "LOW"
        sla_hours = 60  # 60 hours (2.5 days)
        reason = "Non-urgent maintenance work with no immediate risk"
        
        # Minimal resources for LOW priority
        if 'repair' in full_text or 'fix' in full_text:
            resources.append("Raw Materials")
    
    # MEDIUM PRIORITY (default or explicit)
    else:
        priority = "MEDIUM"
        
        # Determine SLA based on issue type
        if 'streetlight' in full_text or 'light' in full_text:
            sla_hours = 12
            reason = "Localized issue affecting safety during night hours"
        elif 'garbage' in full_text or 'waste' in full_text:
            sla_hours = 18
            reason = "Sanitation issue requiring timely collection"
        elif 'drainage' in full_text or 'blockage' in full_text:
            sla_hours = 20
            reason = "Drainage issue that may worsen if not addressed soon"
        else:
            sla_hours = 24
            reason = "Moderate issue affecting limited area, requires attention within a day"
        
        # Determine resources for MEDIUM priority
        if 'repair' in full_text or 'maintenance' in full_text:
            resources.append("Machinery")
        if 'replacement' in full_text or 'parts' in full_text:
            resources.append("Raw Materials")
    
    # Ensure at least one resource is assigned
    if not resources:
        if priority == "HIGH":
            resources = ["Barricades", "Machinery", "Raw Materials"]
        elif priority == "MEDIUM":
            resources = ["Machinery"]
        else:
            resources = ["Raw Materials"]
    
    return {
        "priority": priority,
        "sla_hours": sla_hours,
        "resources": resources,
        "reason": reason
    }

@app.post("/assign-work", response_model=WorkAssignmentResponse)
async def assign_work(request: WorkAssignmentRequest):
    """
    Municipal Work Assignment Engine
    Analyzes complaint and automatically decides priority, SLA, and resources
    """
    try:
        result = analyze_severity(
            complaint_type=request.complaint_type,
            description=request.description,
            impact=request.impact or "",
            image_summary=request.image_summary or ""
        )
        
        return WorkAssignmentResponse(**result)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Work assignment failed: {str(e)}")



# ============================================
# CITYINTEL MODEL INTEGRATION
# ============================================

from tensorflow import keras
import cv2

# CityIntel model configuration
CITYINTEL_MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'cityintel_model.h5')
CITYINTEL_INPUT_SIZE = (224, 224)
CITYINTEL_CLASS_LABELS = ['road', 'water', 'electricity', 'sanitation']

# Global variable for CityIntel model
cityintel_model = None

def load_cityintel_model():
    """Load CityIntel department classification model once at startup"""
    global cityintel_model

    try:
        if not os.path.exists(CITYINTEL_MODEL_PATH):
            print(f"⚠️ CityIntel model not found at: {CITYINTEL_MODEL_PATH}")
            print(f"⚠️ Department prediction will use fallback method")
            return False

        print(f"📦 Loading CityIntel model from: {CITYINTEL_MODEL_PATH}")
        cityintel_model = keras.models.load_model(CITYINTEL_MODEL_PATH)
        print(f"✅ CityIntel model loaded successfully!")
        print(f"📊 Input shape: {cityintel_model.input_shape}")
        print(f"📊 Output shape: {cityintel_model.output_shape}")
        print(f"🏷️ Classes: {CITYINTEL_CLASS_LABELS}")

        return True

    except Exception as e:
        print(f"❌ Failed to load CityIntel model: {str(e)}")
        cityintel_model = None
        return False

def preprocess_image_for_cityintel(image_array: np.ndarray) -> np.ndarray:
    """
    Preprocess image for CityIntel model:
    1. Resize to 224x224
    2. Normalize pixels (divide by 255)
    3. Expand dimensions
    """
    try:
        # Resize
        resized = cv2.resize(image_array, CITYINTEL_INPUT_SIZE, interpolation=cv2.INTER_AREA)

        # Convert BGR to RGB
        rgb_image = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)

        # Normalize
        normalized = rgb_image.astype(np.float32) / 255.0

        # Expand dimensions
        batch = np.expand_dims(normalized, axis=0)

        return batch

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image preprocessing failed: {str(e)}")

class DepartmentPredictionResponse(BaseModel):
    department: str
    confidence: float
    all_predictions: dict
    model_loaded: bool

@app.post("/predict-department-from-image", response_model=DepartmentPredictionResponse)
async def predict_department_from_image(request: ImageRequest):
    """
    Predict department from image using trained CityIntel model
    """
    global cityintel_model

    if cityintel_model is None:
        raise HTTPException(
            status_code=503,
            detail="CityIntel model not loaded. Please ensure cityintel_model.h5 is in models/ directory"
        )

    try:
        # Download image
        print(f"🔍 Predicting department for: {request.image_url}")
        response = requests.get(request.image_url, timeout=10)
        response.raise_for_status()

        # Convert to numpy array
        image_array = np.asarray(bytearray(response.content), dtype=np.uint8)
        image_cv = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

        if image_cv is None:
            raise ValueError("Failed to decode image")

        # Preprocess
        preprocessed = preprocess_image_for_cityintel(image_cv)

        # Predict
        predictions = cityintel_model.predict(preprocessed, verbose=0)
        probabilities = predictions[0]

        # Get results
        predicted_class_index = np.argmax(probabilities)
        predicted_department = CITYINTEL_CLASS_LABELS[predicted_class_index]
        confidence = float(probabilities[predicted_class_index])

        # All predictions
        all_predictions = {
            CITYINTEL_CLASS_LABELS[i]: float(probabilities[i])
            for i in range(len(CITYINTEL_CLASS_LABELS))
        }

        print(f"✅ Department: {predicted_department} ({confidence*100:.2f}% confidence)")

        return DepartmentPredictionResponse(
            department=predicted_department,
            confidence=confidence,
            all_predictions=all_predictions,
            model_loaded=True
        )

    except Exception as e:
        print(f"❌ Department prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

# Load CityIntel model at startup
@app.on_event("startup")
async def startup_event():
    """Load models at startup"""
    print("=" * 60)
    print("🚀 CityIntel AI Service Starting...")
    print("=" * 60)

    # Create models directory if needed
    models_dir = os.path.dirname(CITYINTEL_MODEL_PATH)
    os.makedirs(models_dir, exist_ok=True)

    # Load CityIntel model
    load_cityintel_model()

    print("=" * 60)
    print("✅ Service ready")
    print("=" * 60)



if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)


# ============================================
# CITYINTEL MODEL INTEGRATION
# ============================================

from tensorflow import keras
import cv2

# CityIntel model configuration
CITYINTEL_MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'cityintel_model.h5')
CITYINTEL_INPUT_SIZE = (224, 224)
CITYINTEL_CLASS_LABELS = ['road', 'water', 'electricity', 'sanitation']

# Global variable for CityIntel model
cityintel_model = None

def load_cityintel_model():
    """Load CityIntel department classification model once at startup"""
    global cityintel_model
    
    try:
        if not os.path.exists(CITYINTEL_MODEL_PATH):
            print(f"⚠️ CityIntel model not found at: {CITYINTEL_MODEL_PATH}")
            print(f"⚠️ Department prediction will use fallback method")
            return False
        
        print(f"📦 Loading CityIntel model from: {CITYINTEL_MODEL_PATH}")
        cityintel_model = keras.models.load_model(CITYINTEL_MODEL_PATH)
        print(f"✅ CityIntel model loaded successfully!")
        print(f"📊 Input shape: {cityintel_model.input_shape}")
        print(f"📊 Output shape: {cityintel_model.output_shape}")
        print(f"🏷️ Classes: {CITYINTEL_CLASS_LABELS}")
        
        return True
        
    except Exception as e:
        print(f"❌ Failed to load CityIntel model: {str(e)}")
        cityintel_model = None
        return False

def preprocess_image_for_cityintel(image_array: np.ndarray) -> np.ndarray:
    """
    Preprocess image for CityIntel model:
    1. Resize to 224x224
    2. Normalize pixels (divide by 255)
    3. Expand dimensions
    """
    try:
        # Resize
        resized = cv2.resize(image_array, CITYINTEL_INPUT_SIZE, interpolation=cv2.INTER_AREA)
        
        # Convert BGR to RGB
        rgb_image = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
        
        # Normalize
        normalized = rgb_image.astype(np.float32) / 255.0
        
        # Expand dimensions
        batch = np.expand_dims(normalized, axis=0)
        
        return batch
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image preprocessing failed: {str(e)}")

class DepartmentPredictionResponse(BaseModel):
    department: str
    confidence: float
    all_predictions: dict
    model_loaded: bool

@app.post("/predict-department-from-image", response_model=DepartmentPredictionResponse)
async def predict_department_from_image(request: ImageRequest):
    """
    Predict department from image using trained CityIntel model
    """
    global cityintel_model
    
    if cityintel_model is None:
        raise HTTPException(
            status_code=503,
            detail="CityIntel model not loaded. Please ensure cityintel_model.h5 is in models/ directory"
        )
    
    try:
        # Download image
        print(f"🔍 Predicting department for: {request.image_url}")
        response = requests.get(request.image_url, timeout=10)
        response.raise_for_status()
        
        # Convert to numpy array
        image_array = np.asarray(bytearray(response.content), dtype=np.uint8)
        image_cv = cv2.imdecode(image_array, cv2.IMREAD_COLOR)
        
        if image_cv is None:
            raise ValueError("Failed to decode image")
        
        # Preprocess
        preprocessed = preprocess_image_for_cityintel(image_cv)
        
        # Predict
        predictions = cityintel_model.predict(preprocessed, verbose=0)
        probabilities = predictions[0]
        
        # Get results
        predicted_class_index = np.argmax(probabilities)
        predicted_department = CITYINTEL_CLASS_LABELS[predicted_class_index]
        confidence = float(probabilities[predicted_class_index])
        
        # All predictions
        all_predictions = {
            CITYINTEL_CLASS_LABELS[i]: float(probabilities[i])
            for i in range(len(CITYINTEL_CLASS_LABELS))
        }
        
        print(f"✅ Department: {predicted_department} ({confidence*100:.2f}% confidence)")
        
        return DepartmentPredictionResponse(
            department=predicted_department,
            confidence=confidence,
            all_predictions=all_predictions,
            model_loaded=True
        )
        
    except Exception as e:
        print(f"❌ Department prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

# Load CityIntel model at startup
@app.on_event("startup")
async def startup_cityintel():
    """Load CityIntel model at startup"""
    print("=" * 60)
    print("🚀 Loading CityIntel Department Classification Model...")
    print("=" * 60)
    
    # Create models directory if needed
    models_dir = os.path.dirname(CITYINTEL_MODEL_PATH)
    os.makedirs(models_dir, exist_ok=True)
    
    # Load CityIntel model
    load_cityintel_model()
    
    print("=" * 60)
