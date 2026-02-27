/**
 * Test script to verify user tickets are properly stored and retrieved
 * Run this after creating a ticket to verify the fix
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

async function testUserTickets() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Find a test user (first citizen)
    const testUser = await User.findOne({ role: 'citizen' });
    
    if (!testUser) {
      console.log('❌ No citizen users found in database');
      console.log('💡 Please register a user first');
      process.exit(1);
    }

    console.log('👤 Test User Found:');
    console.log('   - ID:', testUser._id);
    console.log('   - ID type:', typeof testUser._id);
    console.log('   - ID as string:', String(testUser._id));
    console.log('   - Name:', testUser.fullName || testUser.name);
    console.log('   - Email:', testUser.email);
    console.log('');

    // Find tickets for this user using different query methods
    const userId = testUser._id;
    const userIdString = String(userId);

    console.log('🔍 Searching for tickets...\n');

    // Method 1: String match
    const ticketsString = await Grievance.find({ citizenId: userIdString });
    console.log(`Method 1 (String match): Found ${ticketsString.length} tickets`);

    // Method 2: ObjectId match
    const ticketsObjectId = await Grievance.find({ citizenId: userId });
    console.log(`Method 2 (ObjectId match): Found ${ticketsObjectId.length} tickets`);

    // Method 3: Mixed query (what the API uses)
    const ticketsMixed = await Grievance.find({ 
      $or: [
        { citizenId: userIdString },
        { citizenId: userId },
        { citizenId: new mongoose.Types.ObjectId(userId) }
      ]
    });
    console.log(`Method 3 (Mixed query): Found ${ticketsMixed.length} tickets\n`);

    // Show all tickets in database
    const allTickets = await Grievance.find().limit(10).select('citizenId citizenName title status createdAt');
    console.log(`📋 All Tickets in Database (showing first 10):`);
    allTickets.forEach((ticket, idx) => {
      console.log(`\n${idx + 1}. Ticket ID: ${ticket._id}`);
      console.log(`   - Title: ${ticket.title}`);
      console.log(`   - Citizen ID: ${ticket.citizenId}`);
      console.log(`   - Citizen ID type: ${typeof ticket.citizenId}`);
      console.log(`   - Citizen Name: ${ticket.citizenName}`);
      console.log(`   - Status: ${ticket.status}`);
      console.log(`   - Created: ${ticket.createdAt}`);
      console.log(`   - Matches test user: ${ticket.citizenId === userIdString || String(ticket.citizenId) === userIdString}`);
    });

    console.log('\n\n📊 Summary:');
    console.log(`   - Test User ID: ${userIdString}`);
    console.log(`   - Total tickets in DB: ${allTickets.length}`);
    console.log(`   - Tickets for test user: ${ticketsMixed.length}`);
    
    if (ticketsMixed.length === 0) {
      console.log('\n⚠️  No tickets found for test user!');
      console.log('💡 This means:');
      console.log('   1. User has not created any tickets yet, OR');
      console.log('   2. Tickets were created with a different citizenId format');
      console.log('\n🔧 To fix:');
      console.log('   1. Create a new ticket using the Report Issue form');
      console.log('   2. Check backend logs to see what citizenId is being stored');
      console.log('   3. Run this script again to verify');
    } else {
      console.log('\n✅ Tickets found! The system is working correctly.');
      console.log('💡 If tickets still don\'t show in dashboard:');
      console.log('   1. Check browser console for errors');
      console.log('   2. Verify JWT token contains correct user ID');
      console.log('   3. Check network tab to see API request/response');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

testUserTickets();
