require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/cityintel';

// Malkapur, Maharashtra coordinates
const MALKAPUR_CENTER = {
  lat: 20.8833,
  lng: 76.2000
};

// Generate random coordinates around Malkapur (within ~5km radius)
function generateMalkapurCoordinates() {
  // Random offset in degrees (roughly 0.05 degrees = ~5km)
  const latOffset = (Math.random() - 0.5) * 0.05;
  const lngOffset = (Math.random() - 0.5) * 0.05;
  
  return {
    lat: MALKAPUR_CENTER.lat + latOffset,
    lng: MALKAPUR_CENTER.lng + lngOffset
  };
}

// Malkapur area names for addresses
const malkapurAreas = [
  'Bharat Kata Road, Malkapur',
  'Station Road, Malkapur',
  'Nagar Parishad Road, Malkapur',
  'Shegaon Road, Malkapur',
  'Khamgaon Road, Malkapur',
  'Gandhi Chowk, Malkapur',
  'Saraf Bazar, Malkapur',
  'Jawahar Nagar, Malkapur',
  'Shivaji Nagar, Malkapur',
  'Ambedkar Nagar, Malkapur',
  'Market Yard Road, Malkapur',
  'Bus Stand Area, Malkapur',
  'Railway Station Road, Malkapur',
  'College Road, Malkapur',
  'Hospital Road, Malkapur',
  'Industrial Area, Malkapur',
  'Nehru Nagar, Malkapur',
  'Tilak Road, Malkapur',
  'Mahatma Gandhi Road, Malkapur',
  'Subhash Nagar, Malkapur'
];

async function updateCoordinates() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const grievances = await Grievance.find({});
    console.log(`Found ${grievances.length} grievances to update`);

    let updated = 0;

    for (let i = 0; i < grievances.length; i++) {
      const grievance = grievances[i];
      const coords = generateMalkapurCoordinates();
      
      // Update coordinates
      grievance.location.coordinates = [coords.lng, coords.lat]; // [longitude, latitude]
      
      // Update address to Malkapur area
      const randomArea = malkapurAreas[i % malkapurAreas.length];
      grievance.address = randomArea;
      
      await grievance.save();
      updated++;
      
      console.log(`✅ Updated ${grievance.title}`);
      console.log(`   Location: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
      console.log(`   Address: ${randomArea}`);
    }

    console.log(`\n✅ Successfully updated ${updated} grievances to Malkapur coordinates`);
    console.log(`📍 Center: ${MALKAPUR_CENTER.lat}, ${MALKAPUR_CENTER.lng}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating coordinates:', error);
    process.exit(1);
  }
}

updateCoordinates();
