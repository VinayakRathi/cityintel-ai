/**
 * Fix script to ensure all tickets have correct citizenId format
 * Run with: node backend/fix-citizen-ids.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');
const User = require('./models/User');

async function fixCitizenIds() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all tickets
    const tickets = await Grievance.find();
    console.log(`\n📊 Found ${tickets.length} tickets to check`);

    let fixed = 0;
    let alreadyCorrect = 0;
    let noMatch = 0;

    for (const ticket of tickets) {
      // Check if citizenId is already a string
      if (typeof ticket.citizenId === 'string') {
        // Try to find matching user
        const user = await User.findById(ticket.citizenId);
        if (user) {
          alreadyCorrect++;
          console.log(`✅ Ticket ${ticket._id} already has correct citizenId: ${ticket.citizenId}`);
        } else {
          // citizenId is string but no matching user
          console.log(`⚠️ Ticket ${ticket._id} has citizenId ${ticket.citizenId} but no matching user`);
          noMatch++;
        }
      } else {
        // citizenId is ObjectId, convert to string
        const oldId = ticket.citizenId;
        ticket.citizenId = String(ticket.citizenId);
        await ticket.save();
        fixed++;
        console.log(`🔧 Fixed ticket ${ticket._id}: ${oldId} → ${ticket.citizenId}`);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`  ✅ Already correct: ${alreadyCorrect}`);
    console.log(`  🔧 Fixed: ${fixed}`);
    console.log(`  ⚠️ No matching user: ${noMatch}`);

    mongoose.connection.close();
    console.log('\n✅ Fix complete');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixCitizenIds();
