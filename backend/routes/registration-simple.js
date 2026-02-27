const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Ward = require('../models/Ward');

const JWT_SECRET = process.env.JWT_SECRET || 'cityintel-super-secret-jwt-key-2024-production-ready-min-32-characters';
const JWT_EXPIRES_IN = '7d';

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

// POST /api/registration/register - Direct registration without OTP
router.post('/register', async (req, res) => {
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
    if (!fullName || !email || !phone || !password || !gender || !dob || !permanentAddress) {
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
    const birthDate = new Date(dob);
    const age = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    
    if (age < 18) {
      return res.status(400).json({ error: 'You must be at least 18 years old to register' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user directly
    const user = new User({
      fullName,
      name: fullName,
      email: email.toLowerCase(),
      phone: phone.trim(),
      password: hashedPassword,
      gender,
      dob,
      age,
      permanentAddress,
      wardId: wardId || null, // Make wardId optional
      role: 'citizen',
      isVerified: true
    });

    await user.save();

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
      message: 'Registration successful! Welcome to CityIntel AI.',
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
    console.error('Registration error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({ error: 'User already exists with this email or phone' });
    }
    
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

module.exports = router;
