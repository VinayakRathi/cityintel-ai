const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Grievance = require('../models/Grievance');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '_' + Math.random().toString(36).substring(7);
    cb(null, 'resolution_' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('Only image files (JPEG, PNG, WEBP) are allowed'));
  }
});

// Get assigned tickets for logged-in technician
router.get('/assigned', authenticateToken, requireRole('technician'), async (req, res, next) => {
  try {
    const technicianId = req.user.id;

    const tickets = await Grievance.find({
      'assignmentDetails.technicianId': technicianId,
      status: { $in: ['assigned', 'in-progress'] }
    }).sort({ 'assignmentDetails.assignedAt': -1 });

    res.json(tickets);
  } catch (error) {
    next(error);
  }
});

// Get single ticket details (technician can only see their assigned tickets)
router.get('/:ticketId', authenticateToken, requireRole('technician'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const technicianId = req.user.id;

    const ticket = await Grievance.findOne({
      _id: ticketId,
      'assignmentDetails.technicianId': technicianId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found or not assigned to you' });
    }

    res.json(ticket);
  } catch (error) {
    next(error);
  }
});

// Update ticket status (in-progress)
router.patch('/:ticketId/status', authenticateToken, requireRole('technician'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;
    const technicianId = req.user.id;

    const ticket = await Grievance.findOne({
      _id: ticketId,
      'assignmentDetails.technicianId': technicianId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found or not assigned to you' });
    }

    // Only allow technician to mark as in-progress
    if (status !== 'in-progress') {
      return res.status(400).json({ error: 'Technicians can only mark tickets as in-progress' });
    }

    ticket.status = status;
    ticket.addStatusHistory(
      ticket.status,
      status,
      req.user.id,
      'technician',
      'Technician started working on the issue'
    );

    await ticket.save();

    res.json({ message: 'Ticket status updated', ticket });
  } catch (error) {
    next(error);
  }
});

// Upload resolution photos (2-5 photos required)
router.post('/:ticketId/upload-resolution', 
  authenticateToken, 
  requireRole('technician'),
  upload.array('photos', 5), // Max 5 photos
  async (req, res, next) => {
    try {
      const { ticketId } = req.params;
      const technicianId = req.user.id;
      const files = req.files;

      // Validate file count
      if (!files || files.length < 2) {
        return res.status(400).json({ error: 'Minimum 2 photos required' });
      }

      if (files.length > 5) {
        return res.status(400).json({ error: 'Maximum 5 photos allowed' });
      }

      const ticket = await Grievance.findOne({
        _id: ticketId,
        'assignmentDetails.technicianId': technicianId
      });

      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found or not assigned to you' });
      }

      // Add photos to temp_resolved_photos
      const photoUrls = files.map(file => ({
        url: `/uploads/${file.filename}`,
        publicId: file.filename,
        uploaded_by: technicianId,
        uploaded_at: new Date()
      }));

      ticket.temp_resolved_photos = photoUrls;
      ticket.status = 'in-progress'; // Keep as in-progress until JE approves
      
      ticket.addAuditEntry(
        technicianId,
        req.user.name || 'Technician',
        'technician',
        'Uploaded resolution photos',
        `Uploaded ${files.length} photos for verification`
      );

      await ticket.save();

      // Notify JE/Admin for verification
      const notification = new Notification({
        userId: ticket.assignmentDetails.assignedBy,
        type: 'WORK_SUBMITTED',
        title: 'Work Submitted for Verification',
        message: `Technician has uploaded resolution photos for ticket #${ticket._id.toString().slice(-6)}`,
        ticketId: ticket._id,
        priority: 'high'
      });
      await notification.save();

      res.json({ 
        message: 'Resolution photos uploaded successfully. Awaiting JE verification.',
        ticket 
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete temp resolution photos (if rework required)
router.delete('/:ticketId/temp-photos', authenticateToken, requireRole('technician'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const technicianId = req.user.id;

    const ticket = await Grievance.findOne({
      _id: ticketId,
      'assignmentDetails.technicianId': technicianId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found or not assigned to you' });
    }

    ticket.temp_resolved_photos = [];
    await ticket.save();

    res.json({ message: 'Temporary photos removed', ticket });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
