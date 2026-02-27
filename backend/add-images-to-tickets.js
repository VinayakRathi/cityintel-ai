require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

// Image URLs for different types of issues
const imagesByCategory = {
  road_pothole: [
    'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800',
    'https://images.unsplash.com/photo-1534237710431-e2fc698436d0?w=800',
    'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=800'
  ],
  road_streetlight: [
    'https://images.unsplash.com/photo-1513828583688-c52646db42da?w=800',
    'https://images.unsplash.com/photo-1495567720989-cebdbdd97913?w=800'
  ],
  road_traffic: [
    'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800',
    'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800'
  ],
  road_other: [
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800',
    'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800'
  ],
  water: [
    'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=800',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800',
    'https://images.unsplash.com/photo-1563207153-f403bf289096?w=800',
    'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800'
  ],
  electricity: [
    'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800',
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800',
    'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'
  ],
  sanitation: [
    'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800',
    'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?w=800',
    'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=800',
    'https://images.unsplash.com/photo-1528323273322-d81458248d40?w=800'
  ],
  finance: [
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800',
    'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800',
    'https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?w=800'
  ]
};

async function addImagesToTickets() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const grievances = await Grievance.find({});
    console.log(`Found ${grievances.length} grievances`);

    let updated = 0;

    for (const grievance of grievances) {
      let imageUrl;
      let imageCategory;

      // Determine image based on department and category
      if (grievance.department === 'road') {
        if (grievance.category === 'pothole') {
          imageCategory = 'road_pothole';
        } else if (grievance.category === 'streetlight') {
          imageCategory = 'road_streetlight';
        } else if (grievance.title.toLowerCase().includes('traffic')) {
          imageCategory = 'road_traffic';
        } else {
          imageCategory = 'road_other';
        }
      } else if (grievance.department === 'water') {
        imageCategory = 'water';
      } else if (grievance.department === 'electricity') {
        imageCategory = 'electricity';
      } else if (grievance.department === 'sanitation') {
        imageCategory = 'sanitation';
      } else if (grievance.department === 'finance') {
        imageCategory = 'finance';
      }

      // Get random image from category
      const images = imagesByCategory[imageCategory];
      if (images && images.length > 0) {
        const randomIndex = Math.floor(Math.random() * images.length);
        imageUrl = images[randomIndex];

        // Update grievance with image
        grievance.images = [{
          url: imageUrl,
          publicId: `${grievance.department}_${grievance._id}`
        }];

        await grievance.save();
        updated++;
        console.log(`✅ Updated ${grievance.title} with image`);
      }
    }

    console.log(`\n✅ Successfully added images to ${updated} grievances`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error adding images:', error);
    process.exit(1);
  }
}

addImagesToTickets();
