const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_EXPIRES_IN = '7d';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// Helper function to generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id, 
      email: user.email, 
      role: user.role,
      department: user.department 
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// Helper function to create user response
const createUserResponse = (user, token) => {
  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      phone: user.phone,
      hasCompletedTour: user.hasCompletedTour
    }
  };
};

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, address } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered. Please login instead.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone || '',
      address: address || '',
      role: 'citizen',
      isVerified: true // Auto-verify for email/password registration
    });

    await user.save();

    // Generate JWT token
    const token = generateToken(user);

    res.status(201).json({
      message: 'Registration successful',
      ...createUserResponse(user, token)
    });
  } catch (error) {
    console.error('Registration error:', error);
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user registered with Google
    if (user.googleId && !user.password) {
      return res.status(401).json({ 
        error: 'This account uses Google Sign-In. Please use "Sign in with Google" button.' 
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      ...createUserResponse(user, token)
    });
  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
});

// Google OAuth Login/Register
router.post('/google', async (req, res, next) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required' });
    }

    // Verify Google token
    let ticket;
    try {
      ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID
      });
    } catch (verifyError) {
      console.error('Google token verification failed:', verifyError);
      return res.status(401).json({ error: 'Invalid Google token' });
    }

    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    // Check if user exists
    let user = await User.findOne({ 
      $or: [
        { googleId },
        { email: email.toLowerCase() }
      ]
    });

    if (user) {
      // User exists - update Google ID if not set
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      // Create new user
      user = new User({
        name,
        email: email.toLowerCase(),
        googleId,
        profilePicture: picture || '',
        role: 'citizen',
        isVerified: true,
        phone: '',
        address: ''
      });
      await user.save();
    }

    // Generate JWT token
    const token = generateToken(user);

    res.json({
      message: user.isNew ? 'Account created successfully' : 'Login successful',
      ...createUserResponse(user, token)
    });
  } catch (error) {
    console.error('Google OAuth error:', error);
    next(error);
  }
});

// Admin login with department validation
router.post('/admin-login', async (req, res, next) => {
  try {
    const { email, password, department } = req.body;

    // Validate required fields
    if (!email || !password || !department) {
      return res.status(400).json({ error: 'Email, password, and department are required' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    
    // Check if user exists
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is admin
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    }

    // Check if department matches
    if (user.department !== department) {
      return res.status(403).json({ 
        error: `Department mismatch. You are assigned to ${user.department} department.` 
      });
    }

    // Generate JWT token
    const token = generateToken(user);

    res.json({
      message: 'Admin login successful',
      ...createUserResponse(user, token)
    });
  } catch (error) {
    console.error('Admin login error:', error);
    next(error);
  }
});

router.patch('/complete-tour/:userId', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { hasCompletedTour: true },
      { new: true }
    );

    res.json({ message: 'Tour completed', hasCompletedTour: user.hasCompletedTour });
  } catch (error) {
    next(error);
  }
});

// Technician login
router.post('/technician-login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    
    // Check if user exists
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if user is technician
    if (user.role !== 'technician') {
      return res.status(403).json({ error: 'Access denied. Technician privileges required.' });
    }

    // Generate JWT token
    const token = generateToken(user);

    res.json({
      message: 'Technician login successful',
      ...createUserResponse(user, token),
      user: {
        ...createUserResponse(user, token).user,
        active_task_count: user.active_task_count || 0
      }
    });
  } catch (error) {
    console.error('Technician login error:', error);
    next(error);
  }
});

module.exports = router;
