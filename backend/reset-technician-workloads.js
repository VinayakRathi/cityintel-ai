const mongoose = require('mongoose');
const Technician = require('./models/Technician');
const Grievance = require('./models/Grievance');
require('dotenv').config();

async function resetTechnicianWorkloads() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('📦 Connected to MongoDB');

    // Reset all technicians to 0 activeAssignments and 'available' status
    const result = await Technician.updateMany(
      {},
      { 
        $set: { 
          activeAssignments: 0,
          status: 'available'
        }
      }
    );
    
    console.log(`✅ Reset ${result.modifiedCount} technicians to available status`);

    // Now recalculate based on actual assigned tickets
    const assignedTickets = await Grievance.find({
      'assignmentDetails.technicianId': { $exists: true, $ne: null },
      status: { $in: ['assigned', 'in-progress'] }
    });

    console.log(`📊 Found ${assignedTickets.length} active assigned tickets`);

    // Count assignments per technician
    const technicianCounts = {};
    for (const ticket of assignedTickets) {
      const techId = ticket.assignmentDetails.technicianId;
      technicianCounts[techId] = (technicianCounts[techId] || 0) + 1;
    }

    // Update each technician with correct count
    for (const [techId, count] of Object.entries(technicianCounts)) {
      const technician = await Technician.findOne({ technicianId: techId });
      if (technician) {
        technician.activeAssignments = count;
        technician.updateStatus();
        await technician.save();
        console.log(`✅ Updated ${technician.name}: ${count} active assignments (${technician.status})`);
      }
    }

    console.log('✅ Workload synchronization complete!');
    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error resetting workloads:', error);
    process.exit(1);
  }
}

resetTechnicianWorkloads();
