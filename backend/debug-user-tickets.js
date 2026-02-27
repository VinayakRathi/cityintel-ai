/**
 * Debug script to check user tickets issue
 * Run with: node backend/debug-user-tickets.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');
const User = require('./models/User');

async function debugUserTickets() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all users
    const users = await User.find().select('_id name email role');
    console.log(`\n📊 Found ${users.length} users:`);
    users.forEach(user => {
      console.log(`  - ${user.name} (${user.email}) - ID: ${user._id} - Type: ${typeof user._id}`);
    });

    // Get all tickets
    const tickets = await Grievance.find().select('_id title citizenId citizenName createdAt');
    console.log(`\n🎫 Found ${tickets.length} tickets:`);
    tickets.forEach(ticket => {
      console.log(`  - ${ticket.title}`);
      console.log(`    citizenId: ${ticket.citizenId} (Type: ${typeof ticket.citizenId})`);
      console.log(`    citizenName: ${ticket.citizenName}`);
      console.log(`    Created: ${ticket.createdAt}`);
    });

    // Check for mismatches
    console.log('\n🔍 Checking for ID mismatches...');
    for (const ticket of tickets) {
      const matchingUser = users.find(u => 
        String(u._id) === String(ticket.citizenId) ||
        u._id.toString() === ticket.citizenId
      );
      
      if (!matchingUser) {
        console.log(`❌ Ticket ${ticket._id} has citizenId ${ticket.citizenId} but no matching user found!`);
      } else {
        console.log(`✅ Ticket ${ticket._id} matches user ${matchingUser.name}`);
      }
    }

    // Check if any user has tickets
    console.log('\n📋 Tickets per user:');
    for (const user of users) {
      const userTickets = await Grievance.find({
        $or: [
          { citizenId: String(user._id) },
          { citizenId: user._id },
          { citizenId: user._id.toString() }
        ]
      });
      console.log(`  ${user.name}: ${userTickets.length} tickets`);
    }

    mongoose.connection.close();
    console.log('\n✅ Debug complete');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

debugUserTickets();
