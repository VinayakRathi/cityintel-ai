const mongoose = require('mongoose');
require('dotenv').config();

const Grievance = require('./models/Grievance');

async function removeFakeImages() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all grievances with images
    const grievances = await Grievance.find({});
    console.log(`📋 Found ${grievances.length} total grievances`);

    let removedCount = 0;
    let keptCount = 0;

    for (const grievance of grievances) {
      if (grievance.images && grievance.images.length > 0) {
        // Filter out fake images (Unsplash, placeholder, etc.)
        const realImages = grievance.images.filter(img => {
          const url = img.url || '';
          const isFake = 
            url.includes('unsplash.com') ||
            url.includes('placeholder') ||
            url.includes('picsum') ||
            url.includes('lorempixel') ||
            url.includes('via.placeholder') ||
            url.includes('dummyimage');
          
          return !isFake;
        });

        if (realImages.length !== grievance.images.length) {
          const removedImages = grievance.images.length - realImages.length;
          console.log(`🗑️  Removing ${removedImages} fake image(s) from ticket: ${grievance._id}`);
          
          grievance.images = realImages;
          await grievance.save();
          removedCount += removedImages;
        } else {
          keptCount += realImages.length;
        }
      }
    }

    console.log('\n✅ Cleanup Complete!');
    console.log(`🗑️  Removed: ${removedCount} fake images`);
    console.log(`✅ Kept: ${keptCount} real images`);
    console.log(`📋 Total grievances processed: ${grievances.length}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

removeFakeImages();
