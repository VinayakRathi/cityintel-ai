# 🚀 Deployment Guide - Citizen Grievance Management System

This guide covers deploying the full-stack application (Frontend, Backend, AI Service) to production.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [Backend Deployment](#backend-deployment)
5. [Frontend Deployment](#frontend-deployment)
6. [AI Service Deployment](#ai-service-deployment)
7. [Domain & SSL Setup](#domain--ssl-setup)
8. [Post-Deployment](#post-deployment)
9. [Monitoring & Maintenance](#monitoring--maintenance)

---

## 🔧 Prerequisites

### Required Accounts
- **MongoDB Atlas** (Free tier available) - https://www.mongodb.com/cloud/atlas
- **Vercel** or **Netlify** (Frontend hosting) - Free tier available
- **Render** or **Railway** (Backend hosting) - Free tier available
- **Cloudinary** (Image storage) - Free tier available
- **Domain registrar** (Optional, for custom domain)

### Local Requirements
- Node.js 16+ installed
- Git installed
- MongoDB connection string
- All environment variables ready

---

## 🌍 Environment Setup

### 1. MongoDB Atlas Setup

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster (Free M0 tier)
3. Create database user:
   - Username: `admin`
   - Password: Generate strong password
4. Whitelist IP addresses:
   - Add `0.0.0.0/0` (Allow from anywhere) for production
5. Get connection string:
   ```
   mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/grievance-db?retryWrites=true&w=majority
   ```

### 2. Cloudinary Setup (Optional - for image hosting)

1. Create account at https://cloudinary.com
2. Get credentials from Dashboard:
   - Cloud Name
   - API Key
   - API Secret

---

## 🗄️ Database Setup

### Seed Initial Data

Before deploying, seed the database with initial data:

```bash
cd backend

# Seed admin accounts (5 departments)
node seed-admins.js

# Seed technicians (15 technicians, 3 per department)
node seed-technicians.js

# Optional: Seed sample grievances
node seed-grievances.js
```

**Admin Credentials:**
- Road Department: `road@admin.com` / `admin123`
- Water Department: `water@admin.com` / `admin123`
- Electricity Department: `electricity@admin.com` / `admin123`
- Sanitation Department: `sanitation@admin.com` / `admin123`
- Finance Department: `finance@admin.com` / `admin123`

---

## 🔙 Backend Deployment

### Option 1: Deploy to Render

1. **Create Render Account**: https://render.com

2. **Create New Web Service**:
   - Connect your GitHub repository
   - Select `backend` folder as root directory
   - Build Command: `npm install`
   - Start Command: `npm start`

3. **Environment Variables** (Add in Render Dashboard):
   ```env
   NODE_ENV=production
   PORT=3000
   MONGODB_URI=mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/grievance-db
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   AI_SERVICE_URL=https://your-ai-service-url.com
   FRONTEND_URL=https://your-frontend-url.com
   ```

4. **Deploy**: Click "Create Web Service"

5. **Get Backend URL**: `https://your-app-name.onrender.com`

### Option 2: Deploy to Railway

1. **Create Railway Account**: https://railway.app

2. **New Project**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

3. **Configure Service**:
   - Root Directory: `backend`
   - Start Command: `npm start`

4. **Add Environment Variables** (same as above)

5. **Generate Domain**: Railway will provide a URL

---

## 🎨 Frontend Deployment

### Option 1: Deploy to Vercel

1. **Create Vercel Account**: https://vercel.com

2. **Import Project**:
   - Click "New Project"
   - Import from GitHub
   - Select your repository

3. **Configure Build Settings**:
   - Framework Preset: `Create React App`
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `build`

4. **Environment Variables**:
   ```env
   REACT_APP_API_URL=https://your-backend-url.onrender.com
   ```

5. **Deploy**: Click "Deploy"

6. **Get Frontend URL**: `https://your-app-name.vercel.app`

### Option 2: Deploy to Netlify

1. **Create Netlify Account**: https://www.netlify.com

2. **New Site from Git**:
   - Connect to GitHub
   - Select repository

3. **Build Settings**:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `frontend/build`

4. **Environment Variables**:
   ```env
   REACT_APP_API_URL=https://your-backend-url.onrender.com
   ```

5. **Deploy Site**

---

## 🤖 AI Service Deployment

### Option 1: Deploy to Render (Python)

1. **Create New Web Service** on Render

2. **Configure**:
   - Root Directory: `ai-service`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `python main.py`

3. **Environment Variables**:
   ```env
   PORT=8001
   ALLOWED_ORIGINS=https://your-backend-url.onrender.com
   ```

4. **Deploy**

### Option 2: Deploy to Railway (Python)

1. **New Project** on Railway

2. **Configure**:
   - Root Directory: `ai-service`
   - Start Command: `python main.py`

3. **Add Environment Variables** (same as above)

4. **Deploy**

---

## 🌐 Domain & SSL Setup

### Custom Domain (Optional)

#### For Vercel (Frontend):
1. Go to Project Settings → Domains
2. Add your custom domain: `www.yourapp.com`
3. Update DNS records at your domain registrar:
   ```
   Type: CNAME
   Name: www
   Value: cname.vercel-dns.com
   ```

#### For Render (Backend):
1. Go to Settings → Custom Domain
2. Add domain: `api.yourapp.com`
3. Update DNS records:
   ```
   Type: CNAME
   Name: api
   Value: your-app-name.onrender.com
   ```

### SSL Certificates
- **Vercel**: Automatic SSL (Let's Encrypt)
- **Render**: Automatic SSL (Let's Encrypt)
- **Railway**: Automatic SSL

---

## ✅ Post-Deployment

### 1. Update Environment Variables

**Update Backend `.env`**:
```env
FRONTEND_URL=https://your-frontend-url.vercel.app
AI_SERVICE_URL=https://your-ai-service-url.onrender.com
```

**Update Frontend `.env`**:
```env
REACT_APP_API_URL=https://your-backend-url.onrender.com
```

### 2. Test All Services

```bash
# Test Backend
curl https://your-backend-url.onrender.com/health

# Test AI Service
curl https://your-ai-service-url.onrender.com/health

# Test Frontend
# Open browser: https://your-frontend-url.vercel.app
```

### 3. Verify CORS Settings

Update `backend/server.js`:
```javascript
const corsOptions = {
  origin: [
    'https://your-frontend-url.vercel.app',
    'https://www.yourapp.com' // if using custom domain
  ],
  credentials: true
};
```

### 4. Database Indexes

Ensure MongoDB indexes are created:
```javascript
// Run in MongoDB Atlas shell or via backend
db.grievances.createIndex({ location: "2dsphere" });
db.grievances.createIndex({ status: 1, priorityScore: -1 });
db.grievances.createIndex({ slaDeadline: 1 });
```

### 5. Seed Production Data

```bash
# SSH into backend server or run locally with production DB
node seed-admins.js
node seed-technicians.js
```

---

## 📊 Monitoring & Maintenance

### Health Checks

Add health check endpoints:

**Backend** (`backend/server.js`):
```javascript
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});
```

**AI Service** (`ai-service/main.py`):
```python
@app.get("/health")
def health_check():
    return {"status": "ok", "timestamp": datetime.now().isoformat()}
```

### Monitoring Tools

1. **Render Dashboard**: Monitor logs, metrics, CPU/memory usage
2. **MongoDB Atlas**: Monitor database performance, queries
3. **Vercel Analytics**: Monitor frontend performance
4. **Sentry** (Optional): Error tracking - https://sentry.io

### Backup Strategy

1. **MongoDB Atlas Backups**:
   - Automatic daily backups (Free tier: 2-day retention)
   - Manual snapshots before major updates

2. **Code Backups**:
   - GitHub repository (already backed up)
   - Tag releases: `git tag v1.0.0`

### Scaling Considerations

**Free Tier Limitations**:
- Render: 750 hours/month, sleeps after 15 min inactivity
- Vercel: 100 GB bandwidth/month
- MongoDB Atlas: 512 MB storage

**Upgrade When**:
- Traffic exceeds free tier limits
- Need 24/7 uptime (no sleep)
- Require more storage/bandwidth

---

## 🔒 Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secret (32+ characters)
- [ ] Enable MongoDB IP whitelist
- [ ] Use HTTPS only (no HTTP)
- [ ] Set secure CORS origins
- [ ] Enable rate limiting (optional)
- [ ] Regular dependency updates: `npm audit fix`
- [ ] Environment variables never committed to Git
- [ ] Database backups enabled
- [ ] Error messages don't expose sensitive info

---

## 🐛 Troubleshooting

### Backend won't start
- Check MongoDB connection string
- Verify all environment variables are set
- Check logs in Render/Railway dashboard

### Frontend can't connect to backend
- Verify `REACT_APP_API_URL` is correct
- Check CORS settings in backend
- Ensure backend is running (not sleeping)

### Images not uploading
- Check `backend/uploads` folder permissions
- Verify Cloudinary credentials (if using)
- Check file size limits

### AI Service timeout
- AI service may sleep on free tier
- First request after sleep takes longer
- Consider upgrading to paid tier for 24/7 uptime

---

## 📞 Support

For issues:
1. Check application logs in hosting dashboard
2. Review MongoDB Atlas logs
3. Test API endpoints with Postman/curl
4. Check browser console for frontend errors

---

## 🎉 Deployment Complete!

Your Citizen Grievance Management System is now live!

**URLs**:
- Frontend: `https://your-app-name.vercel.app`
- Backend API: `https://your-app-name.onrender.com`
- AI Service: `https://your-ai-service.onrender.com`

**Next Steps**:
1. Share admin credentials with department heads
2. Train staff on system usage
3. Monitor initial usage and performance
4. Collect feedback for improvements
5. Plan regular maintenance windows

---

**Last Updated**: February 2026
**Version**: 1.0.0
