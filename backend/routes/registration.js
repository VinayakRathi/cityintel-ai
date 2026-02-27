const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OTP = require('../models/OTP');
const Ward = require('../models/Ward');
const { sendOTPEmail, sendWelcomeEmail } = require('../services/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_EXPIRES_IN = '7d';

// Helper function to generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Helper function to calculate age from DOB
const calculateAge = (dob) => {
  const today = new Date();
  const birthDate = new Date(dob);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

// GET /api/registration/wards - Get all wards for dropdown
router.get('/wards', async (req, res) => {
  try {
    const wards = await Ward.find({ isActive: true })
      .select('wardId wardName wardNumber area')
      .sort({ wardNumber: 1 });
    
    res.json(wards);
  } catch (error) {
    console.error('Error fetching wards:', error);
    res.status(500).json({ error: 'Failed to fetch wards' });
  }
});

// POST /api/registration/check-availability - Check email/phone availability
router.post('/check-availability', async (req, res) => {
  try {
    const { email, phone } = req.body;
    
    const checks = {};
    
    if (email) {
      const emailExists = await User.findOne({ email: email.toLowerCase() });
      checks.emailAvailable = !emailExists;
      checks.emailMessage = emailExists ? 'Email already registered' : 'Email available';
    }
    
    if (phone) {
      const phoneExists = await User.findOne({ phone: phone.trim() });
      checks.phoneAvailable = !phoneExists;
      checks.phoneMessage = phoneExists ? 'Phone number already registered' : 'Phone available';
    }
    
    res.json(checks);
  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

// POST /api/registration/send-otp - Send OTP for registration
router.post('/send-otp', async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      gender,
      dob,
      permanentAddress,
      wardId
    } = req.body;

    // Validation
    if (!fullName || !email || !phone || !password || !gender || !dob || !permanentAddress || !wardId) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { phone: phone.trim() }
      ]
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return res.status(400).json({ error: 'Email already registered' });
      }
      if (existingUser.phone === phone.trim()) {
        return res.status(400).json({ error: 'Phone number already registered' });
      }
    }

    // Calculate age
    const age = calculateAge(dob);

    if (age < 18) {
      return res.status(400).json({ error: 'You must be at least 18 years old to register' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate OTP
    const otp = generateOTP();

    // Delete any existing OTP for this email/phone
    await OTP.deleteMany({
      $or: [
        { email: email.toLowerCase() },
        { phone: phone.trim() }
      ]
    });

    // Store OTP with user data
    const otpRecord = new OTP({
      email: email.toLowerCase(),
      phone: phone.trim(),
      otp,
      userData: {
        fullName,
        email: email.toLowerCase(),
        phone: phone.trim(),
        password: hashedPassword,
        gender,
        dob,
        age,
        permanentAddress,
        wardId
      }
    });

    await otpRecord.save();

    // Send OTP via email
    try {
      await sendOTPEmail(email, otp, fullName);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      // Continue even if email fails - for development
    }

    console.log(`✅ OTP generated for ${email}: ${otp}`); // Remove in production

    res.json({
      success: true,
      message: 'OTP sent successfully to your email',
      expiresIn: 120 // seconds
    });

  } catch (error) {
    console.error('Error sending OTP:', error);
    res.status(500).json({ error: 'Failed to send OTP. Please try again.' });
  }
});

// POST /api/registration/resend-otp - Resend OTP
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find existing OTP record
    const existingOTP = await OTP.findOne({ email: email.toLowerCase() });

    if (!existingOTP) {
      return res.status(404).json({ error: 'No pending registration found. Please start registration again.' });
    }

    // Generate new OTP
    const otp = generateOTP();

    // Update OTP record
    existingOTP.otp = otp;
    existingOTP.expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
    existingOTP.attempts = 0;
    await existingOTP.save();

    // Send OTP via email
    try {
      await sendOTPEmail(email, otp, existingOTP.userData.fullName);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    console.log(`✅ OTP resent for ${email}: ${otp}`); // Remove in production

    res.json({
      success: true,
      message: 'OTP resent successfully',
      expiresIn: 120
    });

  } catch (error) {
    console.error('Error resending OTP:', error);
    res.status(500).json({ error: 'Failed to resend OTP' });
  }
});

// POST /api/registration/verify-otp - Verify OTP and create user
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Find OTP record
    const otpRecord = await OTP.findOne({ email: email.toLowerCase() });

    if (!otpRecord) {
      return res.status(404).json({ error: 'OTP not found or expired. Please request a new OTP.' });
    }

    // Check if OTP expired
    if (new Date() > otpRecord.expiresAt) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ error: 'OTP expired. Please request a new OTP.' });
    }

    // Check max attempts
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      await OTP.deleteOne({ _id: otpRecord._id });
      return res.status(400).json({ error: 'Maximum OTP attempts exceeded. Please request a new OTP.' });
    }

    // Verify OTP
    if (otpRecord.otp !== otp.trim()) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      
      const remainingAttempts = otpRecord.maxAttempts - otpRecord.attempts;
      return res.status(400).json({ 
        error: `Invalid OTP. ${remainingAttempts} attempt(s) remaining.` 
      });
    }

    // OTP is correct - Create user
    const userData = otpRecord.userData;

    const user = new User({
      fullName: userData.fullName,
      name: userData.fullName, // For backward compatibility
      email: userData.email,
      phone: userData.phone,
      password: userData.password, // Already hashed
      gender: userData.gender,
      dob: userData.dob,
      age: userData.age,
      permanentAddress: userData.permanentAddress,
      wardId: userData.wardId,
      role: 'citizen',
      isVerified: true
    });

    await user.save();

    // Delete OTP record
    await OTP.deleteOne({ _id: otpRecord._id });

    // Send welcome email
    try {
      await sendWelcomeEmail(user.email, user.fullName);
    } catch (emailError) {
      console.error('Welcome email failed:', emailError);
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    console.log(`✅ User registered successfully: ${user.email}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to Smart City Portal.',
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        name: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        wardId: user.wardId
      }
    });

  } catch (error) {
    console.error('Error verifying OTP:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({ error: 'User already exists with this email or phone' });
    }
    
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

module.exports = router;
