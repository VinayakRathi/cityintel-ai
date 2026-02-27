# 🚀 Quick Start - Department Prediction Integration

## Prerequisites
- ✅ cityintel_model.h5 placed in `models/` directory
- ✅ Python 3.8+ installed
- ✅ Node.js 14+ installed
- ✅ MongoDB running

## Step 1: Install Dependencies

### Python (AI Service)
```bash
cd ai-service
pip install -r requirements_department.txt
```

### Node.js (Backend) - Already installed
```bash
cd backend
npm install  # Already done
```

## Step 2: Verify Model Location
```bash
# Check if model exists
ls models/cityintel_model.h5

# Expected output:
# models/cityintel_model.h5
```

## Step 3: Start Services

### Terminal 1 - AI Service
```bash
python ai-service/main.py
```

Wait for:
```
✅ CityIntel model loaded successfully!
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Terminal 2 - Backend
```bash
cd backend
npm start
```

Wait for:
```
Backend server running on port 3000
MongoDB connected
```

### Terminal 3 - Frontend
```bash
cd frontend
npm start
```

Wait for:
```
Compiled successfully!
```

## Step 4: Test Integration

### Option A: Automated Test
```bash
python ai-service/test_department_prediction.py
```

Expected:
```
✅ ALL TESTS PASSED
```

### Option B: Manual Test
1. Open browser: `http://localhost:3001`
2. Login as citizen
3. Click "Report Issue"
4. Upload an image (road/water/electricity/sanitation)
5. Fill description and submit
6. Check backend console for:
   ```
   🤖 AI Department Prediction: { department: 'water', confidence: 85 }
   ```

## Step 5: Verify in Database

```bash
# Connect to MongoDB
mongosh

# Use your database
use cityintel

# Find recent complaint
db.grievances.findOne({}, {
  department: 1,
  aiDepartmentPrediction: 1
}).pretty()
```

Expected output:
```json
{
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

## 🎯 What to Expect

### High Confidence (≥ 60%)
- ✅ Department auto-assigned from AI prediction
- ✅ Status: "Auto-Assigned"
- ✅ Complaint processed normally

### Low Confidence (< 60%)
- ⚠️ Status: "Manual Review Required"
- ⚠️ Falls back to keyword-based detection
- ⚠️ Admin can review and correct if needed

## 🔍 Monitoring

### Check AI Service Health
```bash
curl http://localhost:8000/health
```

Expected:
```json
{
  "status": "healthy",
  "model_loaded": true,
  "model_path": "models/cityintel_model.h5",
  "input_size": [224, 224],
  "classes": ["road", "water", "electricity", "sanitation"]
}
```

### Check Backend Logs
Look for these messages:
```
🔍 Predicting department for image: http://localhost:3000/uploads/...
✅ Department: water (85% confidence)
🤖 Using AI model prediction: water (85% confidence)
🏢 Final department assigned: water
```

## ⚠️ Troubleshooting

### Model Not Loading
```bash
# Check if file exists
ls -lh models/cityintel_model.h5

# If missing, place your model there
cp /path/to/cityintel_model.h5 models/
```

### AI Service Not Starting
```bash
# Check Python version
python --version  # Should be 3.8+

# Reinstall dependencies
pip install --upgrade -r ai-service/requirements_department.txt
```

### Connection Refused
```bash
# Verify AI service is running
curl http://localhost:8000/health

# Check backend .env file
cat backend/.env | grep AI_SERVICE_URL
# Should be: AI_SERVICE_URL=http://localhost:8000
```

## 📊 Test with Different Images

Upload images of:
1. **Road issues** - Potholes, cracks, damaged roads
2. **Water issues** - Leaks, pipeline bursts, waterlogging
3. **Electricity issues** - Exposed wires, broken poles, transformers
4. **Sanitation issues** - Garbage, waste, sewage

Watch the console logs to see AI predictions!

## ✅ Success Checklist

- [ ] Model file in `models/` directory
- [ ] Python dependencies installed
- [ ] AI service running on port 8000
- [ ] Backend running on port 3000
- [ ] Frontend running on port 3001
- [ ] Health check returns `model_loaded: true`
- [ ] Test suite passes
- [ ] Manual complaint submission works
- [ ] Department auto-assigned from image
- [ ] Prediction metadata in database

## 🎉 You're Done!

Your CityIntel platform now has AI-powered automatic department classification!

For detailed documentation, see: `DEPARTMENT_PREDICTION_INTEGRATION.md`
