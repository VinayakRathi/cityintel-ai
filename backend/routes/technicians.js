const express = require('express');
const router = express.Router();
const Technician = require('../models/Technician');
const User = require('../models/User');
const Grievance = require('../models/Grievance');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Get all technicians (sorted by workload for assignment) - SMART ASSIGNMENT
router.get('/sorted', authenticateToken, requireRole('admin', 'department'), async (req, res, next) => {
  try {
    const { department } = req.query;
    const filter = { role: 'technician' };
    
    if (department) filter.department = department;

    // Get technicians from User model
    const technicians = await User.find(filter)
      .select('name email phone department active_task_count')
      .lean();

    // Check minimum technician requirement (5 per department)
    if (technicians.length < 5) {
      return res.status(400).json({
        error: 'INSUFFICIENT_TECHNICIANS',
        message: `Please add minimum 5 technicians to the ${department} department before assignment. Currently: ${technicians.length}`,
        currentCount: technicians.length,
        requiredCount: 5
      });
    }

    // Calculate real-time workload from active tickets
    const technicianIds = technicians.map(t => t._id.toString());
    const activeTickets = await Grievance.find({
      'assignmentDetails.technicianId': { $in: technicianIds },
      status: { $in: ['assigned', 'in-progress'] }
    }).select('assignmentDetails.technicianId');

    // Count active tickets per technician
    const workloadMap = {};
    activeTickets.forEach(ticket => {
      const techId = ticket.assignmentDetails?.technicianId;
      if (techId) {
        workloadMap[techId] = (workloadMap[techId] || 0) + 1;
      }
    });

    // Add real-time status and workload
    const techniciansWithStatus = technicians.map(tech => {
      const activeCount = workloadMap[tech._id.toString()] || 0;
      
      let status, statusLabel, statusColor;
      if (activeCount === 0) {
        status = 'AVAILABLE';
        statusLabel = 'Available';
        statusColor = 'green';
      } else if (activeCount >= 1 && activeCount <= 3) {
        status = 'WORKING';
        statusLabel = `Working (${activeCount} Jobs)`;
        statusColor = 'yellow';
      } else {
        status = 'BUSY';
        statusLabel = `Busy (${activeCount} Jobs)`;
        statusColor = 'red';
      }

      return {
        _id: tech._id,
        name: tech.name,
        email: tech.email,
        phone: tech.phone,
        department: tech.department,
        active_count: activeCount,
        status,
        statusLabel,
        statusColor,
        canAssign: activeCount <= 3, // Green and Yellow can be assigned
        isDisabled: activeCount > 3  // Red technicians are disabled
      };
    });

    // Sort: Available (Green) → Working (Yellow) → Busy (Red)
    const sortOrder = { 'AVAILABLE': 1, 'WORKING': 2, 'BUSY': 3 };
    techniciansWithStatus.sort((a, b) => {
      if (sortOrder[a.status] !== sortOrder[b.status]) {
        return sortOrder[a.status] - sortOrder[b.status];
      }
      // Within same status, sort by active count (ascending)
      return a.active_count - b.active_count;
    });

    res.json(techniciansWithStatus);
  } catch (error) {
    next(error);
  }
});

// Get technician assigned tickets
router.get('/my-tickets', authenticateToken, requireRole('technician'), async (req, res, next) => {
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

// Get technician profile
router.get('/profile', authenticateToken, requireRole('technician'), async (req, res, next) => {
  try {
    const technician = await User.findById(req.user.id).select('-password');
    
    if (!technician) {
      return res.status(404).json({ error: 'Technician not found' });
    }

    res.json({
      id: technician._id,
      name: technician.name || technician.fullName,
      email: technician.email,
      phone: technician.phone,
      department: technician.department,
      active_task_count: technician.active_task_count || 0,
      role: technician.role
    });
  } catch (error) {
    next(error);
  }
});

// Get all technicians
router.get('/', async (req, res, next) => {
  try {
    const { department, status } = req.query;
    const filter = {};
    
    if (department) filter.department = department;
    if (status) filter.status = status;

    const technicians = await Technician.find(filter).sort({ name: 1 });
    res.json(technicians);
  } catch (error) {
    next(error);
  }
});

// Get single technician by ID
router.get('/:id', async (req, res, next) => {
  try {
    const technician = await Technician.findOne({ technicianId: req.params.id });
    
    if (!technician) {
      return res.status(404).json({ error: 'Technician not found' });
    }

    res.json(technician);
  } catch (error) {
    next(error);
  }
});

// Get technicians by department
router.get('/department/:department', async (req, res, next) => {
  try {
    const technicians = await Technician.find({ 
      department: req.params.department 
    }).sort({ activeAssignments: 1 }); // Sort by workload (least busy first)

    res.json(technicians);
  } catch (error) {
    next(error);
  }
});

// Update technician status
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const technician = await Technician.findOne({ technicianId: req.params.id });

    if (!technician) {
      return res.status(404).json({ error: 'Technician not found' });
    }

    technician.status = status;
    await technician.save();

    res.json(technician);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
