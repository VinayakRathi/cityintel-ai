require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

async function removeImages() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const grievances = await Grievance.find({});
    console.log(`Found ${grievances.length} grievances`);

    let updated = 0;

    for (const grievance of grievances) {
      if (grievance.images && grievance.images.length > 0) {
        grievance.images = [];
        await grievance.save();
        updated++;
        console.log(`✅ Removed images from: ${grievance.title}`);
      }
    }

    console.log(`\n✅ Successfully removed images from ${updated} grievances`);
    console.log(`📊 Total grievances: ${grievances.length}`);
    console.log(`🗑️  Images removed: ${updated}`);
    console.log(`✓  No images: ${grievances.length - updated}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error removing images:', error);
    process.exit(1);
  }
}

removeImages();
