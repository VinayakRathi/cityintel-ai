# CityIntel AI - Department Prediction Integration

## 🎯 Overview

This document explains the integration of the trained TensorFlow/Keras model (`cityintel_model.h5`) for automatic department classification in the CityIntel Smart City complaint reporting platform.

## 📋 What Was Changed

### 1. **Model Placement**
```
models/
└── cityintel_model.h5  ← Your trained model (moved from root)
```

The model is now in a dedicated `models/` directory for clean organization.

### 2. **New Files Created**

#### Backend (Node.js)
- **`backend/utils/predictionHelper.js`**
  - Reusable helper module for department prediction
  - Communicates with Python AI service
  - Handles confidence thresholds and manual review logic
  - Provides batch prediction capabilities

#### AI Service (Python)
- **`ai-service/department_prediction_service.py`**
  - Standalone FastAPI service for model inference
  - Loads model ONCE at startup (not per request)
  - Handles image preprocessing (resize, normalize, expand dims)
  - Returns predictions with confidence scores

- **`ai-service/requirements_department.txt`**
  - Dependencies for department prediction service
  - TensorFlow, Keras, OpenCV, FastAPI

- **`ai-service/test_department_prediction.py`**
  - Test suite to verify model integration
  - Health checks and prediction tests

### 3. **Modified Files**

#### `ai-service/main.py`
- Added CityIntel model loading at startup
- New endpoint: `/predict-department-from-image`
- Image preprocessing with OpenCV
- Model inference with confidence scores

#### `backend/routes/cityIssues.js`
- Integrated AI department prediction in complaint submission flow
- Priority system:
  1. **AI Model Prediction** (if confidence ≥ 60%)
  2. **Keyword-based Detection** (fallback)
- Stores prediction metadata in database

#### `backend/models/Grievance.js`
- Added `aiDepartmentPrediction` field to store:
  - Predicted department
  - Confidence score
  - Manual review flag
  - All class predictions
  - Timestamp and model version

## 🔧 Technical Implementation

### Model Loading (Python)
```python
# Loaded ONCE at startup - NOT per request
cityintel_model = keras.models.load_model('models/cityintel_model.h5')
```

### Image Preprocessing
```python
1. Resize to 224x224 using OpenCV
2. Convert BGR to RGB
3. Normalize pixels (divide by 255)
4. Expand dimensions for batch processing
```

### Prediction Flow
```
User uploads complaint image
         ↓
Backend saves image to /uploads
         ↓
Backend calls predictionHelper.predictDepartment()
         ↓
Helper sends image URL to Python AI service
         ↓
AI service downloads and preprocesses image
         ↓
Model predicts department (4 classes)
         ↓
Returns: {department, confidence, all_predictions}
         ↓
Backend checks confidence threshold (60%)
         ↓
If ≥ 60%: Auto-assign department
If < 60%: Mark for manual review
         ↓
Store prediction metadata in database
```

### Confidence Threshold Logic
```javascript
const CONFIDENCE_THRESHOLD = 60; // 60%

if (confidence >= 60) {
  status = "Auto-Assigned"
  department = predicted_department
} else {
  status = "Manual Review Required"
  department = fallback_to_keyword_detection
}
```

## 📦 Dependencies

### Python (AI Service)
```bash
pip install -r ai-service/requirements_department.txt
```

Key packages:
- `tensorflow==2.15.0` - Model inference
- `keras==2.15.0` - Model loading
- `opencv-python==4.8.1.78` - Image preprocessing
- `fastapi==0.104.1` - API framework
- `uvicorn==0.24.0` - ASGI server

### Node.js (Backend)
No new dependencies required. Uses existing:
- `axios` - HTTP requests to AI service
- `express` - Web framework
- `mongoose` - MongoDB ODM

## 🚀 How to Run

### 1. **Ensure Model is in Place**
```bash
# Model should be at:
models/cityintel_model.h5
```

### 2. **Install Python Dependencies**
```bash
cd ai-service
pip install -r requirements_department.txt
```

### 3. **Start AI Service**
```bash
# Option 1: Using main.py (includes all AI features)
python ai-service/main.py

# Option 2: Standalone department prediction service
python ai-service/department_prediction_service.py
```

Expected output:
```
============================================================
🚀 CityIntel AI Service Starting...
============================================================
📦 Loading CityIntel model from: models/cityintel_model.h5
✅ CityIntel model loaded successfully!
📊 Input shape: (None, 224, 224, 3)
📊 Output shape: (None, 4)
🏷️ Classes: ['road', 'water', 'electricity', 'sanitation']
============================================================
✅ Service ready
============================================================
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### 4. **Start Backend**
```bash
cd backend
npm start
```

### 5. **Start Frontend**
```bash
cd frontend
npm start
```

### 6. **Test the Integration**
```bash
# Run test suite
python ai-service/test_department_prediction.py
```

## 🧪 Testing

### Manual Testing
1. Open frontend: `http://localhost:3001`
2. Login as citizen
3. Report a new complaint with image
4. Check backend console logs for:
   ```
   🔍 Predicting department for image: http://localhost:3000/uploads/...
   ✅ Department: water (85% confidence)
   🤖 Using AI model prediction: water (85% confidence)
   ```
5. Verify in database that `aiDepartmentPrediction` field is populated

### Automated Testing
```bash
python ai-service/test_department_prediction.py
```

Expected output:
```
============================================================
🧪 CityIntel Department Prediction - Test Suite
============================================================
TEST 1: Health Check
✅ Service Status: healthy
✅ Model Loaded: True
📁 Model Path: models/cityintel_model.h5
📊 Input Size: [224, 224]
🏷️ Classes: ['road', 'water', 'electricity', 'sanitation']

TEST 2: Department Prediction
🔍 Testing with image: http://localhost:3000/uploads/...
✅ Prediction Successful!
🏢 Department: road
📊 Confidence: 78.45%
🤖 Model Loaded: True

📈 All Predictions:
   road: 78.45%
   water: 12.30%
   electricity: 5.67%
   sanitation: 3.58%

✅ Status: Auto-Assigned (confidence >= 60%)
============================================================
✅ ALL TESTS PASSED
============================================================
```

## 📊 Database Schema

### Grievance Model - New Field
```javascript
aiDepartmentPrediction: {
  predicted: Boolean,           // Was AI prediction used?
  department: String,           // Predicted department
  confidence: Number,           // Confidence (0-100)
  requiresManualReview: Boolean, // True if confidence < 60%
  allPredictions: Map,          // All class probabilities
  timestamp: Date,              // When prediction was made
  modelUsed: String             // Model version/name
}
```

### Example Document
```json
{
  "_id": "...",
  "department": "water",
  "aiDepartmentPrediction": {
    "predicted": true,
    "department": "water",
    "confidence": 85,
    "requiresManualReview": false,
    "allPredictions": {
      "road": 0.08,
      "water": 0.85,
      "electricity": 0.04,
      "sanitation": 0.03
    },
    "timestamp": "2026-02-27T09:00:00.000Z",
    "modelUsed": "cityintel_model.h5"
  }
}
```

## 🎯 Features

### ✅ Implemented
- [x] Model loaded ONCE at startup (not per request)
- [x] Image preprocessing with OpenCV (resize, normalize, expand dims)
- [x] Department prediction with confidence scores
- [x] Confidence threshold (60%) for auto-assignment
- [x] Manual review flag for low-confidence predictions
- [x] Fallback to keyword-based detection
- [x] Prediction metadata stored in database
- [x] Error handling for model failures
- [x] Health check endpoint
- [x] Test suite

### 🔄 Workflow
1. User uploads complaint image
2. Backend saves image to `/uploads`
3. AI service predicts department from image
4. If confidence ≥ 60%: Auto-assign department
5. If confidence < 60%: Mark for manual review + use keyword fallback
6. Store prediction metadata in database
7. Continue existing complaint workflow

## 🔍 Troubleshooting

### Model Not Loading
**Problem:** `Model not loaded` error

**Solutions:**
1. Verify model file exists: `ls models/cityintel_model.h5`
2. Check file permissions
3. Ensure TensorFlow is installed: `pip install tensorflow==2.15.0`
4. Check AI service logs for detailed error

### Low Prediction Accuracy
**Problem:** Model predicting wrong departments

**Solutions:**
1. Verify model was trained correctly
2. Check class labels match training: `['road', 'water', 'electricity', 'sanitation']`
3. Ensure image preprocessing matches training preprocessing
4. Test with known images from training set

### AI Service Connection Failed
**Problem:** Backend can't connect to AI service

**Solutions:**
1. Verify AI service is running: `curl http://localhost:8000/health`
2. Check `AI_SERVICE_URL` in backend `.env`: `AI_SERVICE_URL=http://localhost:8000`
3. Ensure port 8000 is not blocked by firewall
4. Check AI service logs for errors

### Image Download Timeout
**Problem:** AI service can't download image from backend

**Solutions:**
1. Verify backend is serving images: `http://localhost:3000/uploads/...`
2. Check network connectivity between services
3. Increase timeout in `predictionHelper.js` (currently 15s)
4. Ensure image URLs are accessible

## 📁 Final Project Structure

```
CityIntel-AI/
├── models/
│   └── cityintel_model.h5          ← Your trained model
├── backend/
│   ├── utils/
│   │   └── predictionHelper.js     ← NEW: Prediction helper
│   ├── routes/
│   │   └── cityIssues.js           ← MODIFIED: Added AI prediction
│   └── models/
│       └── Grievance.js            ← MODIFIED: Added prediction field
├── ai-service/
│   ├── main.py                     ← MODIFIED: Added model integration
│   ├── department_prediction_service.py  ← NEW: Standalone service
│   ├── requirements_department.txt ← NEW: Dependencies
│   └── test_department_prediction.py ← NEW: Test suite
└── DEPARTMENT_PREDICTION_INTEGRATION.md ← This file
```

## 🎓 Key Concepts

### Why Load Model Once?
Loading a TensorFlow model is expensive (memory + time). Loading it once at startup and reusing it for all requests is the production-ready approach.

### Why 60% Confidence Threshold?
- Below 60%: Model is uncertain, human review recommended
- Above 60%: Model is confident enough for auto-assignment
- Threshold can be adjusted based on accuracy requirements

### Why Fallback to Keywords?
If AI model fails or has low confidence, keyword-based detection ensures complaints are still processed, maintaining system reliability.

### Why Store Prediction Metadata?
- Audit trail for AI decisions
- Analyze model performance over time
- Identify patterns in low-confidence predictions
- Improve model with real-world data

## 🚀 Production Considerations

### Performance
- Model loaded once at startup ✅
- Async prediction (non-blocking) ✅
- Image preprocessing optimized with OpenCV ✅
- Batch prediction support available ✅

### Scalability
- Stateless AI service (can run multiple instances)
- Model can be cached in memory
- Consider GPU for faster inference (optional)

### Monitoring
- Log all predictions with confidence scores
- Track manual review rate
- Monitor prediction latency
- Alert on model loading failures

### Security
- Validate image formats before processing
- Sanitize image URLs
- Rate limit prediction requests
- Secure AI service endpoint (add authentication if needed)

## 📞 Support

For issues or questions:
1. Check troubleshooting section above
2. Review test suite output
3. Check backend and AI service logs
4. Verify model file integrity

## 🎉 Success Criteria

Integration is successful when:
- ✅ Model loads at AI service startup
- ✅ Health check returns `model_loaded: true`
- ✅ Test suite passes all tests
- ✅ Complaints auto-assign department based on image
- ✅ Low-confidence predictions marked for manual review
- ✅ Prediction metadata stored in database
- ✅ System continues working even if AI service fails (fallback)

---

**Integration completed successfully! 🎉**

The system now automatically classifies complaint images and assigns them to the correct municipal department with confidence-based validation.
