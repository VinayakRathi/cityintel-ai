require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const grievanceRoutes = require('./routes/grievances');
const cityIssuesRoutes = require('./routes/cityIssues');
const authRoutes = require('./routes/auth');
const registrationRoutes = require('./routes/registration-simple');
const aiRoutes = require('./routes/ai');
const technicianRoutes = require('./routes/technicians');
const technicianTicketsRoutes = require('./routes/technicianTickets');
const jeVerificationRoutes = require('./routes/jeVerification');
const userRoutes = require('./routes/user');
const notificationRoutes = require('./routes/notifications');
const feedbackRoutes = require('./routes/feedback');
const imageValidationRoutes = require('./routes/imageValidation');
const strictImageValidationRoutes = require('./routes/strictImageValidation');
const smartImageValidationRoutes = require('./routes/smartImageValidation');
const wardRoutes = require('./routes/wards');
const grammarCorrectionRoutes = require('./routes/grammarCorrection');
const teachableMachineRoutes = require('./routes/teachableMachineValidation');
const complaintProcessorRoutes = require('./routes/complaintProcessor');
const strictComplaintProcessorRoutes = require('./routes/strictComplaintProcessor');
const { startEscalationCron } = require('./services/escalationCron');

const app = express();

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3001', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve uploaded images
app.use('/uploads', express.static('uploads'));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

app.use('/api/auth', authRoutes);
app.use('/api/registration', registrationRoutes);
app.use('/api/grievances', grievanceRoutes);
app.use('/api/city-issues', cityIssuesRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/technicians', technicianRoutes);
app.use('/api/technician/tickets', technicianTicketsRoutes);
app.use('/api/je', jeVerificationRoutes);
app.use('/api/user', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/image-validation', imageValidationRoutes);
app.use('/api/strict-validation', strictImageValidationRoutes);
app.use('/api/smart-validation', smartImageValidationRoutes);
app.use('/api/wards', wardRoutes);
app.use('/api/grammar', grammarCorrectionRoutes);
app.use('/api/tm-validation', teachableMachineRoutes);
app.use('/api/ai', complaintProcessorRoutes);
app.use('/api/strict-complaint-processor', strictComplaintProcessorRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
  
  // Start escalation cron job
  startEscalationCron();
});
