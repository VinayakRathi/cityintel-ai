// Quick script to check tickets in database
require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

async function checkTickets() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all tickets
    const allTickets = await Grievance.find().select('_id citizenId citizenName citizenEmail createdAt status').limit(10);
    
    console.log('\n📋 Total tickets in database:', await Grievance.countDocuments());
    console.log('\n📋 Sample tickets (last 10):');
    console.log('='.repeat(80));
    
    allTickets.forEach((ticket, index) => {
      console.log(`\n${index + 1}. Ticket ID: ${ticket._id}`);
      console.log(`   Citizen ID: ${ticket.citizenId}`);
      console.log(`   Citizen ID Type: ${typeof ticket.citizenId}`);
      console.log(`   Citizen Name: ${ticket.citizenName}`);
      console.log(`   Citizen Email: ${ticket.citizenEmail}`);
      console.log(`   Status: ${ticket.status}`);
      console.log(`   Created: ${ticket.createdAt}`);
    });

    // Group by citizenId
    console.log('\n\n📊 Tickets grouped by Citizen ID:');
    console.log('='.repeat(80));
    const grouped = await Grievance.aggregate([
      {
        $group: {
          _id: '$citizenId',
          count: { $sum: 1 },
          citizenName: { $first: '$citizenName' },
          citizenEmail: { $first: '$citizenEmail' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    grouped.forEach((group, index) => {
      console.log(`\n${index + 1}. Citizen ID: ${group._id}`);
      console.log(`   Name: ${group.citizenName}`);
      console.log(`   Email: ${group.citizenEmail}`);
      console.log(`   Ticket Count: ${group.count}`);
    });

    await mongoose.disconnect();
    console.log('\n\n✅ Done!');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkTickets();
