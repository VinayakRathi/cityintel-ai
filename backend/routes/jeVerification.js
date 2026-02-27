const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Grievance = require('../models/Grievance');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Get tickets pending verification (with temp photos)
router.get('/pending-verification', authenticateToken, requireRole('admin', 'department'), async (req, res, next) => {
  try {
    const tickets = await Grievance.find({
      'temp_resolved_photos.0': { $exists: true }, // Has at least one temp photo
      status: 'in-progress'
    }).sort({ updatedAt: -1 });

    res.json(tickets);
  } catch (error) {
    next(error);
  }
});

// Get single ticket for verification
router.get('/ticket/:ticketId', authenticateToken, requireRole('admin', 'department'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;

    const ticket = await Grievance.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Get technician details
    let technicianDetails = null;
    if (ticket.assignmentDetails && ticket.assignmentDetails.technicianId) {
      const technician = await User.findById(ticket.assignmentDetails.technicianId)
        .select('name email phone department');
      technicianDetails = technician;
    }

    res.json({
      ticket,
      technicianDetails
    });
  } catch (error) {
    next(error);
  }
});

// Reject resolution (request rework)
router.post('/reject/:ticketId', authenticateToken, requireRole('admin', 'department'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { reason } = req.body;

    const ticket = await Grievance.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Delete temp photos from filesystem
    if (ticket.temp_resolved_photos && ticket.temp_resolved_photos.length > 0) {
      ticket.temp_resolved_photos.forEach(photo => {
        const filePath = path.join(__dirname, '..', photo.url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
    }

    // Clear temp photos
    ticket.temp_resolved_photos = [];
    ticket.status = 'assigned'; // Reset to assigned for rework

    ticket.addStatusHistory(
      'in-progress',
      'assigned',
      req.user.id,
      req.user.role,
      `Rework required: ${reason || 'Work not satisfactory'}`
    );

    ticket.addAuditEntry(
      req.user.id,
      req.user.name || 'Admin',
      req.user.role,
      'Rejected resolution',
      reason || 'Work not satisfactory'
    );

    await ticket.save();

    // Notify technician
    if (ticket.assignmentDetails && ticket.assignmentDetails.technicianId) {
      const notification = new Notification({
        userId: ticket.assignmentDetails.technicianId,
        type: 'REWORK',
        title: 'Rework Required',
        message: `Your work on ticket #${ticket._id.toString().slice(-6)} needs rework. Reason: ${reason || 'Work not satisfactory'}`,
        ticketId: ticket._id,
        priority: 'high'
      });
      await notification.save();
    }

    res.json({ 
      message: 'Resolution rejected. Technician notified for rework.',
      ticket 
    });
  } catch (error) {
    next(error);
  }
});

// Final approval and resolution
router.post('/approve/:ticketId', authenticateToken, requireRole('admin', 'department'), async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { resolutionDescription } = req.body;

    const ticket = await Grievance.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (!ticket.temp_resolved_photos || ticket.temp_resolved_photos.length === 0) {
      return res.status(400).json({ error: 'No resolution photos to approve' });
    }

    // Move temp photos to final resolved photos
    ticket.final_resolved_photos = ticket.temp_resolved_photos.map(photo => ({
      url: photo.url,
      publicId: photo.publicId,
      approved_by: req.user.id,
      approved_at: new Date()
    }));

    // Clear temp photos
    ticket.temp_resolved_photos = [];

    // Update ticket status
    ticket.status = 'resolved';
    ticket.resolvedAt = new Date();

    // Update resolution proof
    ticket.resolutionProof = {
      images: ticket.final_resolved_photos,
      description: resolutionDescription || 'Issue resolved successfully',
      resolvedBy: req.user.id,
      resolvedByRole: req.user.role,
      submittedAt: new Date()
    };

    ticket.addStatusHistory(
      'in-progress',
      'resolved',
      req.user.id,
      req.user.role,
      'Final approval - Issue resolved'
    );

    ticket.addAuditEntry(
      req.user.id,
      req.user.name || 'Admin',
      req.user.role,
      'Approved resolution',
      'Final approval granted'
    );

    // Decrement technician's active task count
    if (ticket.assignmentDetails && ticket.assignmentDetails.technicianId) {
      const technician = await User.findById(ticket.assignmentDetails.technicianId);
      if (technician) {
        technician.active_task_count = Math.max(0, (technician.active_task_count || 0) - 1);
        await technician.save();

        // Notify technician
        const techNotification = new Notification({
          userId: technician._id,
          type: 'RESOLVED',
          title: 'Work Approved',
          message: `Your work on ticket #${ticket._id.toString().slice(-6)} has been approved and marked as resolved.`,
          ticketId: ticket._id,
          priority: 'medium'
        });
        await techNotification.save();
      }
    }

    await ticket.save();

    // Notify citizen
    if (ticket.citizenId) {
      const citizenNotification = new Notification({
        userId: ticket.citizenId,
        type: 'RESOLVED',
        title: 'Issue Resolved',
        message: `Your reported issue "${ticket.title}" has been resolved. Please check the resolution photos.`,
        ticketId: ticket._id,
        priority: 'high'
      });
      await citizenNotification.save();
    }

    res.json({ 
      message: 'Resolution approved successfully. Ticket marked as resolved.',
      ticket 
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
