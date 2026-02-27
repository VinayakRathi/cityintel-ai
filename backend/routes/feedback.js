const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const Grievance = require('../models/Grievance');
const { authenticateToken } = require('../middleware/auth');
const axios = require('axios');

// POST /api/feedback/submit
router.post('/submit', authenticateToken, async (req, res) => {
  try {
    const { grievanceId, rating, comment, officerId, officerName } = req.body;

    if (!grievanceId || !rating || !comment) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const grievance = await Grievance.findById(grievanceId);
    
    if (!grievance) {
      return res.status(404).json({ message: 'Grievance not found' });
    }

    if (grievance.citizenId !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const feedback = new Feedback({
      grievanceId,
      userId: req.user.id,
      userName: req.user.name,
      officerId: officerId || grievance.assignedTo,
      officerName: officerName || grievance.assignmentDetails?.technicianName,
      rating,
      comment,
      originalComment: comment
    });

    await feedback.save();

    grievance.feedback = {
      rating,
      comment,
      submittedAt: new Date()
    };
    await grievance.save();

    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      feedback
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST /api/feedback/refine
router.post('/refine', authenticateToken, async (req, res) => {
  try {
    const { comment } = req.body;

    if (!comment) {
      return res.status(400).json({ message: 'Comment is required' });
    }

    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    
    const response = await axios.post(`${aiServiceUrl}/refine-feedback`, {
      feedback: comment
    });

    res.json({
      success: true,
      refinedComment: response.data.refined_feedback || comment
    });
  } catch (error) {
    console.error('Refine feedback error:', error);
    res.json({
      success: true,
      refinedComment: req.body.comment
    });
  }
});

// GET /api/feedback/grievance/:id
router.get('/grievance/:id', authenticateToken, async (req, res) => {
  try {
    const feedback = await Feedback.findOne({ grievanceId: req.params.id });

    res.json({
      success: true,
      feedback
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
