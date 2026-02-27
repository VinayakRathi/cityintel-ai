# 🏗️ CityIntel AI - Department Prediction Architecture

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                             │
│                      http://localhost:3001                           │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  ReportCityIssue Component                                    │  │
│  │  - User uploads image                                         │  │
│  │  - Enters description                                         │  │
│  │  - Submits complaint                                          │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTP POST /api/city-issues
                                │ {images, description, coordinates}
                                ↓
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Node.js/Express)                         │
│                      http://localhost:3000                           │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  routes/cityIssues.js                                         │  │
│  │  1. Save image to /uploads                                    │  │
│  │  2. Call predictionHelper.predictDepartment()                 │  │
│  │  3. Check confidence threshold (60%)                          │  │
│  │  4. Auto-assign or mark for manual review                     │  │
│  │  5. Store prediction metadata                                 │  │
│  │  6. Save complaint to database                                │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                │                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  utils/predictionHelper.js                                    │  │
│  │  - predictDepartment(imagePath)                               │  │
│  │  - Converts path to URL                                       │  │
│  │  - Calls AI service                                           │  │
│  │  - Handles errors and fallback                                │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ HTTP POST /predict-department-from-image
                                │ {image_url: "http://localhost:3000/uploads/..."}
                                ↓
┌─────────────────────────────────────────────────────────────────────┐
│                   AI SERVICE (Python/FastAPI)                        │
│                      http://localhost:8000                           │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  main.py                                                      │  │
│  │  Endpoint: /predict-department-from-image                     │  │
│  │                                                               │  │
│  │  1. Download image from URL                                   │  │
│  │  2. Preprocess with OpenCV:                                   │  │
│  │     - Resize to 224x224                                       │  │
│  │     - Convert BGR → RGB                                       │  │
│  │     - Normalize (÷ 255)                                       │  │
│  │     - Expand dimensions                                       │  │
│  │  3. Model inference                                           │  │
│  │  4. Return predictions                                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                │                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  cityintel_model (Loaded at Startup)                         │  │
│  │  ┌────────────────────────────────────────────────────────┐ │  │
│  │  │  models/cityintel_model.h5                             │ │  │
│  │  │  - Input: (224, 224, 3)                                │ │  │
│  │  │  - Output: (4,) softmax                                │ │  │
│  │  │  - Classes: [road, water, electricity, sanitation]     │ │  │
│  │  └────────────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Returns JSON
                                │ {department, confidence, all_predictions}
                                ↓
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (Continued)                               │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Decision Logic                                               │  │
│  │                                                               │  │
│  │  IF confidence >= 60%:                                        │  │
│  │    ✅ Auto-assign department from AI                         │  │
│  │    ✅ Status: "Auto-Assigned"                                │  │
│  │                                                               │  │
│  │  ELSE (confidence < 60%):                                     │  │
│  │    ⚠️ Mark for manual review                                 │  │
│  │    ⚠️ Fallback to keyword-based detection                    │  │
│  │    ⚠️ Status: "Manual Review Required"                       │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ Save to database
                                ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      DATABASE (MongoDB)                              │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Grievance Collection                                         │  │
│  │  {                                                            │  │
│  │    department: "water",                                       │  │
│  │    aiDepartmentPrediction: {                                  │  │
│  │      predicted: true,                                         │  │
│  │      department: "water",                                     │  │
│  │      confidence: 85,                                          │  │
│  │      requiresManualReview: false,                             │  │
│  │      allPredictions: {                                        │  │
│  │        road: 0.08,                                            │  │
│  │        water: 0.85,                                           │  │
│  │        electricity: 0.04,                                     │  │
│  │        sanitation: 0.03                                       │  │
│  │      },                                                       │  │
│  │      timestamp: "2026-02-27T09:00:00.000Z",                  │  │
│  │      modelUsed: "cityintel_model.h5"                         │  │
│  │    }                                                          │  │
│  │  }                                                            │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
┌──────────┐
│  Citizen │
└────┬─────┘
     │ 1. Upload complaint image
     ↓
┌────────────────┐
│   Frontend     │
└────┬───────────┘
     │ 2. POST /api/city-issues
     ↓
┌────────────────────────────────────────────────────────────┐
│                        Backend                              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 3. Save image to /uploads                           │  │
│  │    → /uploads/evidence_1234567890_abc123.jpeg       │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 4. Call predictionHelper.predictDepartment()        │  │
│  │    → imagePath: "/uploads/evidence_..."             │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 5. Convert to URL                                   │  │
│  │    → http://localhost:3000/uploads/evidence_...     │  │
│  └─────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │ 6. POST /predict-department-from-image
                     ↓
┌────────────────────────────────────────────────────────────┐
│                      AI Service                             │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 7. Download image from URL                          │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 8. Preprocess image                                 │  │
│  │    - Resize: 224x224                                │  │
│  │    - BGR → RGB                                      │  │
│  │    - Normalize: ÷ 255                               │  │
│  │    - Expand dims: (1, 224, 224, 3)                  │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 9. Model Inference                                  │  │
│  │    cityintel_model.predict(preprocessed_image)      │  │
│  │    → [0.08, 0.85, 0.04, 0.03]                       │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 10. Format response                                 │  │
│  │     {                                               │  │
│  │       department: "water",                          │  │
│  │       confidence: 0.85,                             │  │
│  │       all_predictions: {...}                        │  │
│  │     }                                               │  │
│  └─────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │ 11. Return JSON response
                     ↓
┌────────────────────────────────────────────────────────────┐
│                        Backend                              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 12. Check confidence threshold                      │  │
│  │                                                     │  │
│  │     IF confidence >= 60%:                           │  │
│  │       ✅ department = "water"                       │  │
│  │       ✅ status = "Auto-Assigned"                   │  │
│  │                                                     │  │
│  │     ELSE:                                           │  │
│  │       ⚠️ status = "Manual Review Required"         │  │
│  │       ⚠️ department = keyword_detection()           │  │
│  └─────────────────────────────────────────────────────┘  │
│                          ↓                                  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 13. Create Grievance document                       │  │
│  │     - department: "water"                           │  │
│  │     - aiDepartmentPrediction: {...}                 │  │
│  │     - images, description, etc.                     │  │
│  └─────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │ 14. Save to database
                     ↓
┌────────────────────────────────────────────────────────────┐
│                       MongoDB                               │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 15. Store complaint with AI metadata                │  │
│  └─────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │ 16. Return success response
                     ↓
┌────────────────┐
│   Frontend     │
│                │
│ ✅ Complaint   │
│    submitted!  │
└────────────────┘
```

## Component Interaction

```
┌─────────────────────────────────────────────────────────────┐
│                    Component Layers                          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  PRESENTATION LAYER                                          │
│  - React Components                                          │
│  - User Interface                                            │
│  - Form Handling                                             │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│  API LAYER                                                   │
│  - Express Routes                                            │
│  - Request Validation                                        │
│  - Response Formatting                                       │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│  BUSINESS LOGIC LAYER                                        │
│  - Complaint Processing                                      │
│  - Department Assignment Logic                               │
│  - Confidence Threshold Checking                             │
│  - Fallback Mechanisms                                       │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│  INTEGRATION LAYER                                           │
│  - predictionHelper.js                                       │
│  - AI Service Communication                                  │
│  - Error Handling                                            │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│  AI/ML LAYER                                                 │
│  - FastAPI Service                                           │
│  - Model Loading                                             │
│  - Image Preprocessing                                       │
│  - Inference                                                 │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│  DATA LAYER                                                  │
│  - MongoDB                                                   │
│  - Grievance Model                                           │
│  - Prediction Metadata Storage                               │
└─────────────────────────────────────────────────────────────┘
```

## File Structure

```
CityIntel-AI/
│
├── models/                              ← Model Storage
│   └── cityintel_model.h5              ← Trained TensorFlow model
│
├── backend/                             ← Node.js Backend
│   ├── utils/
│   │   └── predictionHelper.js         ← NEW: Prediction helper
│   ├── routes/
│   │   └── cityIssues.js               ← MODIFIED: AI integration
│   ├── models/
│   │   └── Grievance.js                ← MODIFIED: Added AI field
│   └── uploads/                         ← Image storage
│       └── evidence_*.jpeg
│
├── ai-service/                          ← Python AI Service
│   ├── main.py                          ← MODIFIED: Model integration
│   ├── department_prediction_service.py ← NEW: Standalone service
│   ├── requirements_department.txt      ← NEW: Dependencies
│   └── test_department_prediction.py    ← NEW: Test suite
│
├── frontend/                            ← React Frontend
│   └── src/
│       └── components/
│           └── ReportCityIssue.jsx      ← Complaint form
│
└── Documentation/
    ├── DEPARTMENT_PREDICTION_INTEGRATION.md
    ├── QUICK_START_DEPARTMENT_PREDICTION.md
    ├── INTEGRATION_SUMMARY.md
    └── ARCHITECTURE_DIAGRAM.md          ← This file
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Production Deployment                     │
└─────────────────────────────────────────────────────────────┘

                    ┌──────────────┐
                    │ Load Balancer│
                    └──────┬───────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
    ┌───────▼──────┐ ┌────▼──────┐ ┌────▼──────┐
    │ Frontend     │ │ Frontend  │ │ Frontend  │
    │ Instance 1   │ │ Instance 2│ │ Instance 3│
    └──────────────┘ └───────────┘ └───────────┘
            │              │              │
            └──────────────┼──────────────┘
                           │
                    ┌──────▼───────┐
                    │ API Gateway  │
                    └──────┬───────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
    ┌───────▼──────┐ ┌────▼──────┐ ┌────▼──────┐
    │ Backend      │ │ Backend   │ │ Backend   │
    │ Instance 1   │ │ Instance 2│ │ Instance 3│
    └──────┬───────┘ └─────┬─────┘ └─────┬─────┘
           │               │              │
           └───────────────┼──────────────┘
                           │
                    ┌──────▼───────┐
                    │ AI Service   │
                    │ Load Balancer│
                    └──────┬───────┘
                           │
            ┌──────────────┼──────────────┐
            │              │              │
    ┌───────▼──────┐ ┌────▼──────┐ ┌────▼──────┐
    │ AI Service   │ │ AI Service│ │ AI Service│
    │ Instance 1   │ │ Instance 2│ │ Instance 3│
    │ + Model      │ │ + Model   │ │ + Model   │
    └──────────────┘ └───────────┘ └───────────┘
            │              │              │
            └──────────────┼──────────────┘
                           │
                    ┌──────▼───────┐
                    │   MongoDB    │
                    │   Cluster    │
                    └──────────────┘
```

## Error Handling Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    Error Handling                            │
└─────────────────────────────────────────────────────────────┘

User uploads image
       ↓
Backend saves image ──────────────┐
       ↓                           │ Error: Save failed
Call AI prediction                 │ → Return error to user
       ↓                           │
AI Service available? ─────────────┤
       ↓ YES                       │ NO
Download image ────────────────────┤ → Use keyword fallback
       ↓                           │   Continue processing
Preprocess image ──────────────────┤
       ↓                           │ Error: Invalid image
Model inference ───────────────────┤ → Use keyword fallback
       ↓                           │   Continue processing
Check confidence                   │
       ↓                           │
≥ 60%? ────────────────────────────┤
       ↓ YES                       │ NO (< 60%)
Auto-assign department             │ → Manual review required
       ↓                           │   Use keyword fallback
Store in database                  │
       ↓                           │
Success! ◄─────────────────────────┘
```

---

This architecture ensures:
- ✅ Scalability (multiple instances)
- ✅ Reliability (fallback mechanisms)
- ✅ Performance (model loaded once)
- ✅ Maintainability (clean separation of concerns)
- ✅ Monitoring (health checks and logging)
