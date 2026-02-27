# 🚀 CityIntel AI - Quick Start Guide

## ✅ Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js v14+ installed
- ✅ Python 3.12 installed
- ✅ MongoDB installed and running
- ✅ All dependencies installed

## 🎯 Quick Start (3 Steps)

### Step 1: Fix Any Issues
```bash
fix-errors.bat
```
This will:
- Install missing dependencies
- Clear port conflicts
- Start MongoDB if needed

### Step 2: Start All Services
```bash
start-all.bat
```
This opens 3 terminal windows:
- AI Service (Port 8001)
- Backend API (Port 3000)
- Frontend (Port 3001)

### Step 3: Access the Application
Open your browser to: **http://localhost:3001**

## 🔐 Test Accounts

**Admin:**
- Email: `admin@cityintel.com`
- Password: `admin123`

**Citizen:**
- Email: `citizen@test.com`
- Password: `citizen123`

## ⏱️ Startup Times

- Backend: 5-10 seconds
- Frontend: 15-30 seconds (first run)
- AI Service: 30-60 seconds (first run may take 1-2 minutes to download models)

## 🛑 How to Stop

Close all 3 terminal windows or press `Ctrl+C` in each.

## 🔧 Troubleshooting

### Issue: "Module not found" error
**Solution:** Run `fix-errors.bat`

### Issue: "Port already in use"
**Solution:** Run `fix-errors.bat` or manually kill processes:
```bash
# Find process on port 3000
netstat -ano | findstr :3000
# Kill it (replace PID)
taskkill /PID <PID> /F
```

### Issue: "MongoDB connection failed"
**Solution:** 
```bash
# Start MongoDB
net start MongoDB
```

### Issue: Frontend won't compile
**Solution:**
```bash
cd frontend
npm install
npm start
```

## 📊 Service Status Check

### Check if services are running:

**Frontend:**
- Look for "Compiled successfully!" in terminal
- Browser should open automatically

**Backend:**
```bash
curl http://localhost:3000/api/auth/login
```

**AI Service:**
```bash
curl http://localhost:8001/health
```

**MongoDB:**
```bash
sc query MongoDB
```

## 🎨 Features to Test

1. **Register/Login** - Create account or use test credentials
2. **Report Issue** - Submit a city grievance with location
3. **AI Image Classification** - Upload photo, AI detects problem type
4. **View Map** - See all grievances on interactive map
5. **Admin Dashboard** - Manage and assign tickets
6. **Technician Portal** - View and resolve assigned tickets

## 📁 Project Structure

```
cityintel-ai/
├── frontend/          # React app (Port 3001)
├── backend/           # Node.js API (Port 3000)
├── ai-service/        # Python FastAPI (Port 8001)
├── start-all.bat      # Start all services
├── fix-errors.bat     # Fix common issues
└── check-system.bat   # System diagnostics
```

## 🔄 Daily Workflow

**Morning:**
1. Run `start-all.bat`
2. Wait for services to start
3. Open http://localhost:3001

**Evening:**
1. Close all terminal windows
2. Done!

## 💡 Pro Tips

- First AI service run downloads ~1.6GB of models (one-time)
- Frontend auto-reloads on code changes
- Backend auto-restarts with nodemon
- Use Chrome/Firefox for best experience
- Enable location services for map features

## 🆘 Need More Help?

Check these files:
- `HOW_TO_RUN.md` - Detailed setup guide
- `check-system.bat` - System diagnostics
- `fix-errors.bat` - Automatic error fixing

## ✨ Success Indicators

You're ready when you see:
- ✅ "Compiled successfully!" in Frontend terminal
- ✅ "Backend server running on port 3000" in Backend terminal
- ✅ "Uvicorn running on http://0.0.0.0:8001" in AI Service terminal
- ✅ Home page loads at http://localhost:3001

---

**That's it! You're ready to use CityIntel AI! 🎉**
