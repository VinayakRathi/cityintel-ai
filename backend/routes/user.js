const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Grievance = require('../models/Grievance');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');
const { authenticateToken } = require('../middleware/auth');

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.fullName || user.name,
        email: user.email,
        phone: user.phone,
        address: user.permanentAddress || user.address,
        wardId: user.wardId,
        role: user.role,
        gender: user.gender,
        dob: user.dob,
        age: user.age,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.put('/update', authenticateToken, async (req, res) => {
  try {
    const { name, phone, address, wardId } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (name) {
      user.fullName = name;
      user.name = name;
    }
    if (phone) user.phone = phone;
    if (address) {
      user.permanentAddress = address;
      user.address = address;
    }
    if (wardId) user.wardId = wardId;
    await user.save();
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.fullName || user.name,
        email: user.email,
        phone: user.phone,
        address: user.permanentAddress || user.address,
        wardId: user.wardId,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.delete('/delete', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    await Grievance.deleteMany({ citizenId: userId });
    await Notification.deleteMany({ userId: userId });
    await Feedback.deleteMany({ userId: userId });
    await User.findByIdAndDelete(userId);
    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
