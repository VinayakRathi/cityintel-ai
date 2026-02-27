require('dotenv').config();
const mongoose = require('mongoose');
const Ward = require('./models/Ward');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-city';

// Ward boundaries for Amravati, Maharashtra (approximate polygons)
// Coordinates are in [longitude, latitude] format for GeoJSON
const wards = [
  {
    wardId: 'ward-1',
    wardName: 'Central Ward',
    wardNumber: 1,
    area: 'City Center',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.745, 20.935],
        [77.755, 20.935],
        [77.755, 20.925],
        [77.745, 20.925],
        [77.745, 20.935]
      ]]
    }
  },
  {
    wardId: 'ward-2',
    wardName: 'North Ward',
    wardNumber: 2,
    area: 'North Zone',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.745, 20.945],
        [77.755, 20.945],
        [77.755, 20.935],
        [77.745, 20.935],
        [77.745, 20.945]
      ]]
    }
  },
  {
    wardId: 'ward-3',
    wardName: 'South Ward',
    wardNumber: 3,
    area: 'South Zone',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.745, 20.925],
        [77.755, 20.925],
        [77.755, 20.915],
        [77.745, 20.915],
        [77.745, 20.925]
      ]]
    }
  },
  {
    wardId: 'ward-4',
    wardName: 'East Ward',
    wardNumber: 4,
    area: 'East Zone',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.755, 20.935],
        [77.765, 20.935],
        [77.765, 20.925],
        [77.755, 20.925],
        [77.755, 20.935]
      ]]
    }
  },
  {
    wardId: 'ward-5',
    wardName: 'West Ward',
    wardNumber: 5,
    area: 'West Zone',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.735, 20.935],
        [77.745, 20.935],
        [77.745, 20.925],
        [77.735, 20.925],
        [77.735, 20.935]
      ]]
    }
  },
  {
    wardId: 'ward-6',
    wardName: 'Industrial Ward',
    wardNumber: 6,
    area: 'Industrial Area',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.765, 20.925],
        [77.775, 20.925],
        [77.775, 20.915],
        [77.765, 20.915],
        [77.765, 20.925]
      ]]
    }
  },
  {
    wardId: 'ward-7',
    wardName: 'Residential Ward A',
    wardNumber: 7,
    area: 'Residential Zone A',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.735, 20.945],
        [77.745, 20.945],
        [77.745, 20.935],
        [77.735, 20.935],
        [77.735, 20.945]
      ]]
    }
  },
  {
    wardId: 'ward-8',
    wardName: 'Residential Ward B',
    wardNumber: 8,
    area: 'Residential Zone B',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.755, 20.945],
        [77.765, 20.945],
        [77.765, 20.935],
        [77.755, 20.935],
        [77.755, 20.945]
      ]]
    }
  },
  {
    wardId: 'ward-9',
    wardName: 'Commercial Ward',
    wardNumber: 9,
    area: 'Commercial District',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.735, 20.925],
        [77.745, 20.925],
        [77.745, 20.915],
        [77.735, 20.915],
        [77.735, 20.925]
      ]]
    }
  },
  {
    wardId: 'ward-10',
    wardName: 'Suburban Ward',
    wardNumber: 10,
    area: 'Suburban Area',
    boundary: {
      type: 'Polygon',
      coordinates: [[
        [77.755, 20.915],
        [77.765, 20.915],
        [77.765, 20.905],
        [77.755, 20.905],
        [77.755, 20.915]
      ]]
    }
  }
];

async function seedWards() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing wards
    await Ward.deleteMany({});
    console.log('🗑️  Cleared existing wards');

    // Insert new wards with boundaries
    await Ward.insertMany(wards);
    console.log(`✅ Seeded ${wards.length} wards with geospatial boundaries`);

    console.log('\n📋 Wards List:');
    wards.forEach(ward => {
      console.log(`   Ward ${ward.wardNumber}: ${ward.wardName} (${ward.area})`);
    });

    console.log('\n🗺️  Geospatial index created for ward boundary detection');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding wards:', error);
    process.exit(1);
  }
}

seedWards();
