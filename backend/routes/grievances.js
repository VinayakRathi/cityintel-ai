const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Grievance = require('../models/Grievance');
const Technician = require('../models/Technician');
const { uploadImage, analyzeImage } = require('../services/aiService');
const { findNearbyGrievances, createHotspot } = require('../services/geoService');
const { saveBase64Image } = require('../utils/imageStorage');
const { createNotification, notifyStatusChange, notifyResolution, notifyTechnicianAssigned } = require('../utils/notificationHelper');

router.post('/', async (req, res, next) => {
  try {
    const { title, description, coordinates, address, severity, citizenId, citizenName, citizenEmail, imageFile, department } = req.body;

    if (!coordinates || coordinates.length !== 2) {
      return res.status(400).json({ error: 'Invalid coordinates format. Expected [longitude, latitude]' });
    }

    if (!department) {
      return res.status(400).json({ error: 'Department is required' });
    }

    let aiCategory = null;
    let imagesArray = [];

    // Handle image upload
    if (imageFile) {
      try {
        // Save image locally
        const savedImage = await saveBase64Image(imageFile);
        imagesArray.push({
          url: `http://localhost:3000${savedImage.url}`,
          filename: savedImage.filename,
          uploadedAt: savedImage.uploadedAt
        });

        // Try AI analysis (optional, won't fail if AI service is down)
        try {
          const aiResult = await analyzeImage(imagesArray[0].url);
          aiCategory = aiResult.category;
        } catch (aiError) {
          console.error('AI analysis failed (non-critical):', aiError.message);
        }
      } catch (imageError) {
        console.error('Image upload failed:', imageError.message);
        // Continue without image if upload fails
      }
    }

    // Calculate SLA deadline based on priority score
    // Priority score is calculated from severity + frequency
    // We'll use severity initially, then recalculate after checking nearby grievances
    const initialPriorityScore = severity || 3;
    let slaHours;
    
    // SLA based on priority: Low (1-3) → 48h, Medium (4-5) → 24h, High (6-7) → 12h, Critical (8+) → 6h
    if (initialPriorityScore <= 3) {
      slaHours = 48; // Low priority
    } else if (initialPriorityScore <= 5) {
      slaHours = 24; // Medium priority
    } else if (initialPriorityScore <= 7) {
      slaHours = 12; // High priority
    } else {
      slaHours = 6; // Critical priority
    }
    
    const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const grievance = new Grievance({
      title,
      description,
      location: {
        type: 'Point',
        coordinates
      },
      address,
      department,
      severity: severity || 3,
      citizenId,
      citizenName: citizenName || 'Anonymous',
      citizenEmail: citizenEmail || '',
      aiDetectedCategory: aiCategory,
      category: aiCategory || 'other',
      slaDeadline,
      images: imagesArray,
      currentLevel: 'admin', // All new tickets start at admin level (Admin = JE)
      escalationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours for admin
    });

    const nearby = await findNearbyGrievances(coordinates, 500);
    if (nearby.length > 0) {
      grievance.frequency = nearby.length + 1;
      const hotspot = await createHotspot(nearby, grievance);
      grievance.hotspotId = hotspot._id;
    }

    grievance.calculatePriority();
    
    // Recalculate SLA deadline based on final priority score
    const finalPriorityScore = grievance.priorityScore;
    if (finalPriorityScore <= 3) {
      slaHours = 48;
    } else if (finalPriorityScore <= 5) {
      slaHours = 24;
    } else if (finalPriorityScore <= 7) {
      slaHours = 12;
    } else {
      slaHours = 6;
    }
    grievance.slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);
    
    await grievance.save();

    console.log('✅ Grievance saved with images:', {
      id: grievance._id,
      imagesCount: grievance.images.length,
      images: grievance.images,
      priorityScore: grievance.priorityScore,
      slaHours: slaHours,
      slaDeadline: grievance.slaDeadline
    });

    res.status(201).json(grievance);
  } catch (error) {
    console.error('❌ Error creating grievance:', error);
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, priority, department, limit = 50 } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (priority) filter.priorityScore = { $gte: parseInt(priority) };
    if (department) filter.department = department;

    const grievances = await Grievance.find(filter)
      .sort({ priorityScore: -1, createdAt: -1 })
      .limit(parseInt(limit));

    res.json(grievances);
  } catch (error) {
    next(error);
  }
});

// Get single grievance by ID
router.get('/:id', async (req, res, next) => {
  try {
    const grievance = await Grievance.findById(req.params.id);
    
    if (!grievance) {
      return res.status(404).json({ error: 'Grievance not found' });
    }

    res.json(grievance);
  } catch (error) {
    next(error);
  }
});

router.get('/hotspots', async (req, res, next) => {
  try {
    const hotspots = await Grievance.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [0, 0] },
          distanceField: 'distance',
          spherical: true
        }
      },
      {
        $group: {
          _id: '$hotspotId',
          count: { $sum: 1 },
          avgPriority: { $avg: '$priorityScore' },
          location: { $first: '$location' },
          category: { $first: '$category' }
        }
      },
      { $match: { count: { $gt: 1 } } }
    ]);

    res.json(hotspots);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status, assignedTo, userId, userName, userRole, reason } = req.body;
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ error: 'Grievance not found' });
    }

    const previousStatus = grievance.status;
    grievance.status = status;
    if (assignedTo) grievance.assignedTo = assignedTo;
    if (status === 'resolved') grievance.resolvedAt = new Date();

    // Add to audit trail
    const actionUser = userId || 'admin';
    const actionUserName = userName || 'Admin';
    const actionUserRole = userRole || 'admin';
    const actionReason = reason || `Status changed from ${previousStatus} to ${status}`;
    
    let actionText = '';
    if (status === 'in-progress') {
      actionText = 'Marked as In Progress';
    } else if (status === 'resolved') {
      actionText = 'Marked as Resolved';
    } else if (status === 'assigned') {
      actionText = 'Marked as Assigned';
    } else if (status === 'pending') {
      actionText = 'Marked as Pending';
    } else {
      actionText = `Status changed to ${status}`;
    }
    
    grievance.addAuditEntry(
      actionUser,
      actionUserName,
      actionUserRole,
      actionText,
      actionReason
    );

    // Add to status history
    grievance.addStatusHistory(
      previousStatus,
      status,
      actionUserName,
      actionUserRole,
      actionReason
    );

    // Handle workload tracking when ticket is completed
    if (status === 'resolved' && previousStatus !== 'resolved') {
      if (grievance.assignmentDetails && grievance.assignmentDetails.technicianId) {
        const User = require('../models/User');
        const technician = await User.findById(grievance.assignmentDetails.technicianId);
        
        if (technician) {
          technician.active_task_count = Math.max(0, (technician.active_task_count || 0) - 1);
          await technician.save();
          console.log(`✅ Decremented workload for technician: ${technician.name} (${technician.active_task_count}/4)`);
        }
      }
      
      // Create notification for citizen to provide feedback
      await notifyResolution(grievance, actionUserName);
      console.log(`📬 Notification sent to citizen for feedback on ticket ${grievance._id}`);
    }

    const escalated = grievance.checkSLA();
    await grievance.save();

    res.json({ grievance, escalated });
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// UPDATE DEPARTMENT
// ============================================================================
router.patch('/:id/department', async (req, res, next) => {
  try {
    const { department, userId, userName, userRole, reason } = req.body;
    
    // Validation
    if (!department) {
      return res.status(400).json({ error: 'Department is required' });
    }
    
    const validDepartments = ['water', 'sanitation', 'electricity', 'road'];
    if (!validDepartments.includes(department.toLowerCase())) {
      return res.status(400).json({ 
        error: `Invalid department. Must be one of: ${validDepartments.join(', ')}` 
      });
    }
    
    const grievance = await Grievance.findById(req.params.id);
    
    if (!grievance) {
      return res.status(404).json({ error: 'Grievance not found' });
    }
    
    const previousDepartment = grievance.department;
    grievance.department = department.toLowerCase();
    
    // Add to audit trail
    const actionUser = userId || 'admin';
    const actionUserName = userName || 'Admin';
    const actionUserRole = userRole || 'admin';
    const actionReason = reason || `Department changed from ${previousDepartment} to ${department}`;
    
    grievance.addAuditEntry(
      actionUser,
      actionUserName,
      actionUserRole,
      'Department Updated',
      actionReason
    );
    
    await grievance.save();
    
    console.log(`✅ Department updated for ticket ${grievance._id}: ${previousDepartment} → ${department}`);
    
    res.json({ 
      success: true,
      message: 'Department updated successfully',
      grievance 
    });
  } catch (error) {
    console.error('❌ Error updating department:', error);
    next(error);
  }
});

// Auto-escalation endpoint for SLA breach
router.patch('/:id/auto-escalate', async (req, res, next) => {
  try {
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ error: 'Grievance not found' });
    }

    // Only escalate if not already escalated or resolved
    if (grievance.status === 'escalated' || grievance.status === 'resolved') {
      return res.json({ 
        success: false, 
        message: 'Ticket already escalated or resolved',
        grievance 
      });
    }

    // Check if SLA deadline has passed
    if (new Date() > grievance.slaDeadline) {
      grievance.status = 'escalated';
      await grievance.save();
      
      console.log(`🚨 Auto-escalated ticket ${grievance._id} due to SLA breach`);
      
      return res.json({ 
        success: true, 
        message: 'Ticket auto-escalated due to SLA breach',
        grievance 
      });
    }

    res.json({ 
      success: false, 
      message: 'SLA deadline not yet reached',
      grievance 
    });
  } catch (error) {
    console.error('Error in auto-escalation:', error);
    next(error);
  }
});

// Manual escalation endpoint
router.patch('/:id/escalate', async (req, res, next) => {
  try {
    const { userId, userName, userRole, reason, escalationType } = req.body;
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ error: 'Grievance not found' });
    }

    // Prevent escalation if already at commissioner level
    if (grievance.currentLevel === 'commissioner') {
      return res.status(400).json({ error: 'Ticket is already at highest escalation level' });
    }

    // Prevent escalation if already resolved
    if (grievance.status === 'resolved') {
      return res.status(400).json({ error: 'Cannot escalate resolved ticket' });
    }

    // Escalate to next level
    const nextLevel = grievance.escalateToNextLevel(
      { id: userId, name: userName, role: userRole },
      escalationType || 'manual',
      reason || 'Manual escalation by officer'
    );

    if (!nextLevel) {
      return res.status(400).json({ error: 'Cannot escalate further' });
    }

    await grievance.save();

    console.log(`⬆️ Ticket ${grievance._id} escalated from ${userRole} to ${nextLevel}`);

    res.json({
      success: true,
      message: `Ticket escalated to ${nextLevel}`,
      grievance
    });
  } catch (error) {
    console.error('Error in manual escalation:', error);
    next(error);
  }
});

// Check and auto-escalate overdue tickets (cron job endpoint)
router.post('/check-escalations', async (req, res, next) => {
  try {
    const now = new Date();
    
    // Find tickets that are overdue for escalation
    const overdueTickets = await Grievance.find({
      escalationDeadline: { $lt: now },
      status: { $nin: ['resolved', 'overdue'] },
      currentLevel: { $in: ['admin', 'ward-officer'] }
    });

    const escalated = [];

    for (const ticket of overdueTickets) {
      const nextLevel = ticket.escalateToNextLevel(
        { 
          id: 'system', 
          name: 'System Auto-Escalation', 
          role: ticket.currentLevel 
        },
        'auto-sla',
        `No action taken within deadline. Auto-escalated from ${ticket.currentLevel}.`
      );

      if (nextLevel) {
        await ticket.save();
        escalated.push(ticket._id);
        console.log(`🚨 Auto-escalated ticket ${ticket._id} from ${ticket.escalatedFrom.userRole} to ${nextLevel}`);
      }
    }

    res.json({
      success: true,
      message: `Auto-escalated ${escalated.length} tickets`,
      escalatedTickets: escalated
    });
  } catch (error) {
    console.error('Error checking escalations:', error);
    next(error);
  }
});

// ============================================================================
// ASSIGN TECHNICIAN TO TICKET (SIMPLIFIED - NO TRANSACTIONS)
// ============================================================================
// ASSIGN TECHNICIAN TO TICKET
// ============================================================================
router.patch('/:id/assign', async (req, res) => {
  console.log('\n========================================');
  console.log('📝 ASSIGN TECHNICIAN REQUEST RECEIVED');
  console.log('========================================');
  console.log('Ticket ID:', req.params.id);
  console.log('Request Body:', JSON.stringify(req.body, null, 2));
  
  try {
    const {
      technicianId,
      technicianName,
      priority,
      slaDeadline,
      requiredResources,
      specialInstructions,
      status,
      assignedByUserId,
      assignedByUserName,
      assignedByUserRole
    } = req.body;

    // VALIDATION 1: Check if technicianId is received
    if (!technicianId) {
      console.error('❌ ERROR: technicianId not provided in request');
      return res.status(400).json({ 
        success: false,
        message: 'Technician ID is required. Please select a technician.' 
      });
    }
    console.log('✅ technicianId received:', technicianId);

    // VALIDATION 2: Check if ticket exists
    console.log('🔍 Searching for ticket...');
    const grievance = await Grievance.findById(req.params.id);
    if (!grievance) {
      console.error('❌ ERROR: Ticket not found with ID:', req.params.id);
      return res.status(404).json({ 
        success: false,
        message: 'Ticket not found. Please refresh the page and try again.' 
      });
    }
    console.log('✅ Ticket found:', {
      id: grievance._id,
      title: grievance.title,
      currentStatus: grievance.status,
      hasAssignment: !!grievance.assignmentDetails
    });

    // VALIDATION 2.5: Check if ticket is escalated (CRITICAL BUSINESS RULE)
    const isEscalated = grievance.status === 'escalated' || 
                        grievance.currentLevel === 'ward-officer' || 
                        grievance.currentLevel === 'commissioner' || 
                        grievance.escalatedTo;
    
    if (isEscalated) {
      console.error('❌ ERROR: Cannot assign technician - Ticket is escalated');
      console.error('Escalation Details:', {
        status: grievance.status,
        currentLevel: grievance.currentLevel,
        escalatedTo: grievance.escalatedTo,
        escalationReason: grievance.escalationReason
      });
      return res.status(403).json({ 
        success: false,
        message: 'Assignment not allowed. This ticket has been escalated to higher authority and cannot be assigned or reassigned by Admin.',
        escalationDetails: {
          currentLevel: grievance.currentLevel,
          escalatedTo: grievance.escalatedTo?.userName,
          escalationReason: grievance.escalationReason
        }
      });
    }
    console.log('✅ Ticket is not escalated - assignment allowed');

    // VALIDATION 3: Check if technician exists (User model)
    console.log('🔍 Searching for technician...');
    const User = require('../models/User');
    const technician = await User.findById(technicianId);
    if (!technician) {
      console.error('❌ ERROR: Technician not found with ID:', technicianId);
      return res.status(404).json({ 
        success: false,
        message: `Technician not found. Please refresh the page and try again.` 
      });
    }
    console.log('✅ Technician found:', {
      id: technician._id,
      name: technician.name,
      currentAssignments: technician.active_task_count || 0,
      department: technician.department
    });

    // VALIDATION 4: Check capacity (max 4 active tasks)
    const activeCount = technician.active_task_count || 0;
    if (activeCount >= 4) {
      console.warn('⚠️ WARNING: Technician at full capacity');
      return res.status(400).json({ 
        success: false,
        message: `${technician.name} is at full capacity (${activeCount}/4). Please select another technician.`
      });
    }
    console.log('✅ Technician has capacity');

    // HANDLE REASSIGNMENT
    if (grievance.assignmentDetails && grievance.assignmentDetails.technicianId) {
      const previousTechId = grievance.assignmentDetails.technicianId;
      console.log('ℹ️ Ticket already assigned to:', previousTechId);
      
      if (previousTechId !== technicianId) {
        console.log('ℹ️ Reassigning to different technician');
        const previousTechnician = await User.findById(previousTechId);
        
        if (previousTechnician) {
          console.log('📉 Decrementing previous technician:', previousTechnician.name);
          previousTechnician.active_task_count = Math.max(0, (previousTechnician.active_task_count || 0) - 1);
          await previousTechnician.save();
          console.log('✅ Previous technician updated:', {
            name: previousTechnician.name,
            newCount: previousTechnician.active_task_count
          });
        }
      } else {
        console.log('ℹ️ Same technician - updating assignment details only');
      }
    }

    // INCREMENT NEW TECHNICIAN'S WORKLOAD
    if (!grievance.assignmentDetails || grievance.assignmentDetails.technicianId !== technicianId) {
      console.log('📈 Incrementing technician workload...');
      console.log('Before increment:', {
        active_task_count: technician.active_task_count || 0
      });
      
      // Safe increment
      technician.active_task_count = (technician.active_task_count || 0) + 1;
      await technician.save();
      
      console.log('✅ Technician workload incremented:', {
        active_task_count: technician.active_task_count
      });
    }

    // UPDATE TICKET
    console.log('📝 Updating ticket with assignment details...');
    grievance.assignedTo = technicianName || technician.name;
    grievance.status = status || 'assigned';
    
    grievance.assignmentDetails = {
      technicianId: technician._id.toString(),
      technicianName: technician.name,
      technicianPhone: technician.phone,
      activeAssignments: technician.active_task_count || 0,
      priority: priority || 'Medium',
      slaDeadline: parseInt(slaDeadline) || 24,
      requiredResources: requiredResources || [],
      specialInstructions: specialInstructions || '',
      assignedAt: new Date(),
      assignedBy: assignedByUserName || 'Admin'
    };

    // ADD TO AUDIT TRAIL
    grievance.addAuditEntry(
      assignedByUserId || 'admin',
      assignedByUserName || 'Admin',
      assignedByUserRole || 'admin',
      'Assigned Technician',
      `Assigned to ${technician.name} (${technician.technicianId}) - Priority: ${priority || 'Medium'}, SLA: ${slaDeadline || 24}h`
    );

    // ADD STATUS HISTORY
    grievance.addStatusHistory(
      grievance.status,
      status || 'assigned',
      assignedByUserId || 'admin',
      assignedByUserRole || 'admin',
      `Technician ${technician.name} assigned`
    );

    await grievance.save();
    console.log('✅ Ticket updated successfully with audit trail entry');

    // Send notification to citizen
    try {
      await notifyTechnicianAssigned(grievance, technician.name);
      console.log('✅ Notification sent to citizen');
    } catch (notifError) {
      console.error('⚠️ Notification failed (non-critical):', notifError.message);
    }

    console.log('========================================');
    console.log('✅ ASSIGNMENT SUCCESSFUL');
    console.log('========================================');
    console.log('Summary:', {
      ticketId: grievance._id,
      technician: technician.name,
      workload: `${technician.active_task_count || 0}/4`,
      ticketStatus: grievance.status
    });
    console.log('========================================\n');

    // RETURN SUCCESS
    res.status(200).json({ 
      success: true,
      message: `Technician ${technician.name} assigned successfully`,
      grievance,
      technician: {
        id: technician._id,
        name: technician.name,
        activeAssignments: technician.active_task_count || 0
      }
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ ASSIGNMENT ERROR');
    console.error('========================================');
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);
    console.error('Ticket ID:', req.params.id);
    console.error('Request Body:', req.body);
    console.error('========================================\n');
    
    res.status(500).json({ 
      success: false,
      error: `Assignment failed: ${error.message}`,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// ============================================================================
// REMOVE ASSIGNMENT FROM TICKET (SIMPLIFIED - NO TRANSACTIONS)
// ============================================================================
router.patch('/:id/remove-assignment', async (req, res) => {
  console.log('\n========================================');
  console.log('📝 REMOVE ASSIGNMENT REQUEST RECEIVED');
  console.log('========================================');
  console.log('Ticket ID:', req.params.id);
  
  try {
    // VALIDATION 1: Check if ticket exists
    console.log('🔍 Searching for ticket...');
    const grievance = await Grievance.findById(req.params.id);
    if (!grievance) {
      console.error('❌ ERROR: Ticket not found with ID:', req.params.id);
      return res.status(404).json({ 
        success: false,
        error: 'Ticket not found. Please refresh the page and try again.' 
      });
    }
    console.log('✅ Ticket found');

    // VALIDATION 2: Check if ticket has an assignment
    if (!grievance.assignmentDetails || !grievance.assignmentDetails.technicianId) {
      console.warn('⚠️ WARNING: No assignment to remove');
      return res.status(400).json({ 
        success: false,
        error: 'This ticket is not assigned to any technician.' 
      });
    }

    // VALIDATION 2.5: Check if ticket is escalated (CRITICAL BUSINESS RULE)
    const isEscalated = grievance.status === 'escalated' || 
                        grievance.currentLevel === 'ward-officer' || 
                        grievance.currentLevel === 'commissioner' || 
                        grievance.escalatedTo;
    
    if (isEscalated) {
      console.error('❌ ERROR: Cannot remove assignment - Ticket is escalated');
      console.error('Escalation Details:', {
        status: grievance.status,
        currentLevel: grievance.currentLevel,
        escalatedTo: grievance.escalatedTo,
        escalationReason: grievance.escalationReason
      });
      return res.status(403).json({ 
        success: false,
        error: 'Assignment removal not allowed. This ticket has been escalated to higher authority.',
        escalationDetails: {
          currentLevel: grievance.currentLevel,
          escalatedTo: grievance.escalatedTo?.userName,
          escalationReason: grievance.escalationReason
        }
      });
    }
    console.log('✅ Ticket is not escalated - assignment removal allowed');

    const technicianId = grievance.assignmentDetails.technicianId;
    const technicianName = grievance.assignmentDetails.technicianName;

    console.log('ℹ️ Removing assignment from:', technicianName);

    // FIND AND UPDATE TECHNICIAN WORKLOAD
    const User = require('../models/User');
    const technician = await User.findById(technicianId);
    
    if (technician) {
      console.log('📉 Decrementing technician workload...');
      const previousCount = technician.active_task_count || 0;
      
      // Safe decrement
      technician.active_task_count = Math.max(0, (technician.active_task_count || 0) - 1);
      await technician.save();
      
      console.log('✅ Technician workload decremented:', {
        technician: technician.name,
        previous: previousCount,
        current: technician.active_task_count
      });
    } else {
      console.warn(`⚠️ Technician ${technicianId} not found, but continuing with assignment removal`);
    }

    // CLEAR ASSIGNMENT FROM TICKET
    grievance.assignedTo = null;
    grievance.assignmentDetails = null;
    grievance.status = 'pending';

    await grievance.save();

    console.log('========================================');
    console.log('✅ ASSIGNMENT REMOVED SUCCESSFULLY');
    console.log('========================================');
    console.log('Summary:', {
      ticketId: grievance._id,
      previousTechnician: technicianName,
      newStatus: 'pending'
    });
    console.log('========================================\n');

    // RETURN SUCCESS
    res.status(200).json({ 
      success: true,
      message: `Assignment removed successfully. ${technicianName} is now available for other tickets.`,
      grievance,
      technician: technician ? {
        id: technician._id,
        name: technician.name,
        activeAssignments: technician.active_task_count || 0
      } : null
    });

  } catch (error) {
    console.error('========================================');
    console.error('❌ REMOVE ASSIGNMENT ERROR');
    console.error('========================================');
    console.error('Error Message:', error.message);
    console.error('Error Stack:', error.stack);
    console.error('Ticket ID:', req.params.id);
    console.error('========================================\n');
    
    res.status(500).json({ 
      success: false,
      error: `Failed to remove assignment: ${error.message}`,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// ============================================================================
// SUBMIT FEEDBACK FOR RESOLVED TICKET
// ============================================================================
router.patch('/:id/feedback', async (req, res) => {
  try {
    const { feedback } = req.body;
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ 
        success: false,
        error: 'Ticket not found' 
      });
    }

    if (grievance.status !== 'resolved') {
      return res.status(400).json({ 
        success: false,
        error: 'Can only submit feedback for resolved tickets' 
      });
    }

    grievance.feedback = feedback;
    await grievance.save();

    console.log(`✅ Feedback submitted for ticket ${grievance._id}`);

    res.status(200).json({ 
      success: true,
      message: 'Feedback submitted successfully',
      grievance
    });

  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ 
      success: false,
      error: `Failed to submit feedback: ${error.message}`
    });
  }
});

// ============================================================================
// SUBMIT RESOLUTION PROOF (ADMIN/TECHNICIAN)
// ============================================================================
router.patch('/:id/resolution-proof', async (req, res) => {
  try {
    const { images, description, resolvedBy, resolvedByRole } = req.body;
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ 
        success: false,
        error: 'Ticket not found' 
      });
    }

    // Process base64 images
    const processedImages = [];
    if (images && images.length > 0) {
      for (const imageData of images) {
        try {
          const savedImage = await saveBase64Image(imageData);
          processedImages.push({
            url: `http://localhost:3000${savedImage.url}`,
            filename: savedImage.filename,
            uploadedAt: new Date(),
            uploadedBy: resolvedBy
          });
        } catch (err) {
          console.error('Error saving resolution image:', err);
        }
      }
    }

    grievance.resolutionProof = {
      images: processedImages,
      description: description || 'Problem resolved',
      resolvedBy: resolvedBy || 'Admin',
      resolvedByRole: resolvedByRole || 'admin',
      submittedAt: new Date()
    };

    // Mark as resolved
    grievance.status = 'resolved';
    grievance.resolvedAt = new Date();

    // Add to audit trail
    grievance.addAuditEntry(
      resolvedBy || 'admin',
      resolvedBy || 'Admin',
      resolvedByRole || 'admin',
      'Submitted Resolution Proof',
      `Uploaded ${processedImages.length} photo(s) as proof of resolution. ${description || ''}`
    );

    // Initialize confirmation status
    if (!grievance.confirmationStatus) {
      grievance.confirmationStatus = {
        wardOfficerConfirmed: false,
        commissionerConfirmed: false,
        citizenNotified: false
      };
    }

    await grievance.save();

    // Create notification for citizen to provide feedback
    await notifyResolution(grievance, resolvedBy || 'Admin');
    console.log(`📬 Notification sent to citizen for feedback on ticket ${grievance._id}`);

    console.log(`✅ Resolution proof submitted for ticket ${grievance._id}`);

    res.status(200).json({ 
      success: true,
      message: 'Resolution proof submitted successfully. Awaiting confirmation from higher authorities.',
      grievance
    });

  } catch (error) {
    console.error('Error submitting resolution proof:', error);
    res.status(500).json({ 
      success: false,
      error: `Failed to submit resolution proof: ${error.message}`
    });
  }
});

// ============================================================================
// CONFIRM RESOLUTION (WARD OFFICER / COMMISSIONER)
// ============================================================================
router.patch('/:id/confirm-resolution', async (req, res) => {
  try {
    const { confirmedBy, confirmedByName, confirmedByRole, approved, rejectionReason } = req.body;
    const grievance = await Grievance.findById(req.params.id);

    if (!grievance) {
      return res.status(404).json({ 
        success: false,
        error: 'Ticket not found' 
      });
    }

    if (!grievance.resolutionProof || !grievance.resolutionProof.submittedAt) {
      return res.status(400).json({ 
        success: false,
        error: 'No resolution proof submitted yet' 
      });
    }

    if (!grievance.confirmationStatus) {
      grievance.confirmationStatus = {
        wardOfficerConfirmed: false,
        commissionerConfirmed: false,
        citizenNotified: false
      };
    }

    // Handle confirmation based on role
    if (confirmedByRole === 'ward-officer') {
      grievance.confirmationStatus.wardOfficerConfirmed = approved;
      grievance.confirmationStatus.wardOfficerConfirmedBy = confirmedByName;
      grievance.confirmationStatus.wardOfficerConfirmedAt = new Date();
      
      grievance.addAuditEntry(
        confirmedBy,
        confirmedByName,
        confirmedByRole,
        approved ? 'Ward Officer Approved Resolution' : 'Ward Officer Rejected Resolution',
        approved ? 'Resolution confirmed by Ward Officer' : `Rejection reason: ${rejectionReason || 'Not specified'}`
      );
    } else if (confirmedByRole === 'commissioner') {
      grievance.confirmationStatus.commissionerConfirmed = approved;
      grievance.confirmationStatus.commissionerConfirmedBy = confirmedByName;
      grievance.confirmationStatus.commissionerConfirmedAt = new Date();
      
      grievance.addAuditEntry(
        confirmedBy,
        confirmedByName,
        confirmedByRole,
        approved ? 'Commissioner Approved Resolution' : 'Commissioner Rejected Resolution',
        approved ? 'Resolution confirmed by Commissioner' : `Rejection reason: ${rejectionReason || 'Not specified'}`
      );
    }

    // If rejected, reopen ticket
    if (!approved) {
      grievance.status = 'in-progress';
      grievance.resolvedAt = null;
      
      grievance.addAuditEntry(
        'system',
        'System',
        'system',
        'Ticket Reopened',
        `Resolution rejected by ${confirmedByRole}. Ticket reopened for further action.`
      );
    }

    // If both confirmed (or just ward officer for lower level tickets), notify citizen
    const shouldNotifyCitizen = 
      (grievance.currentLevel === 'admin' && grievance.confirmationStatus.wardOfficerConfirmed) ||
      (grievance.currentLevel === 'ward-officer' && grievance.confirmationStatus.commissionerConfirmed) ||
      (grievance.confirmationStatus.wardOfficerConfirmed && grievance.confirmationStatus.commissionerConfirmed);

    if (shouldNotifyCitizen && approved) {
      grievance.confirmationStatus.citizenNotified = true;
      grievance.confirmationStatus.citizenNotifiedAt = new Date();
      
      grievance.addAuditEntry(
        'system',
        'System',
        'system',
        'Citizen Notified',
        'Citizen has been notified of the confirmed resolution'
      );
    }

    await grievance.save();

    console.log(`✅ Resolution ${approved ? 'confirmed' : 'rejected'} by ${confirmedByRole} for ticket ${grievance._id}`);

    res.status(200).json({ 
      success: true,
      message: approved 
        ? 'Resolution confirmed successfully' 
        : 'Resolution rejected. Ticket has been reopened.',
      grievance
    });

  } catch (error) {
    console.error('Error confirming resolution:', error);
    res.status(500).json({ 
      success: false,
      error: `Failed to confirm resolution: ${error.message}`
    });
  }
});

module.exports = router;
