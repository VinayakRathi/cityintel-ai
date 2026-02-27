const mongoose = require('mongoose');
require('dotenv').config();

const Grievance = require('./models/Grievance');

async function fixHotspotIds() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all grievances with invalid hotspotId (numbers)
    const grievances = await Grievance.find({});
    console.log(`Found ${grievances.length} grievances`);

    let fixed = 0;
    for (const grievance of grievances) {
      if (grievance.hotspotId && typeof grievance.hotspotId !== 'object') {
        // Invalid hotspotId (it's a number), set to null
        grievance.hotspotId = null;
        await grievance.save();
        fixed++;
      }
    }

    console.log(`✅ Fixed ${fixed} grievances with invalid hotspotId`);
    console.log('Database cleanup complete!');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixHotspotIds();
