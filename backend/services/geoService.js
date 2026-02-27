const Grievance = require('../models/Grievance');
const mongoose = require('mongoose');
const axios = require('axios');

async function findNearbyGrievances(coordinates, radiusMeters = 500) {
  try {
    const nearby = await Grievance.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates
          },
          $maxDistance: radiusMeters
        }
      },
      status: { $in: ['pending', 'assigned'] }
    }).limit(10);

    return nearby;
  } catch (error) {
    console.error('Geo-clustering error:', error);
    return [];
  }
}

async function createHotspot(nearbyGrievances, newGrievance) {
  const existingHotspot = nearbyGrievances.find(g => g.hotspotId);
  
  if (existingHotspot) {
    return { _id: existingHotspot.hotspotId };
  }

  // Create a new ObjectId for the hotspot instead of using timestamp
  const hotspotId = new mongoose.Types.ObjectId();
  await Grievance.updateMany(
    { _id: { $in: nearbyGrievances.map(g => g._id) } },
    { $set: { hotspotId } }
  );

  return { _id: hotspotId };
}

// Geocode address to coordinates using OpenStreetMap Nominatim
async function geocodeAddress(address) {
  try {
    const response = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: {
        q: address,
        format: 'json',
        limit: 1,
        addressdetails: 1
      },
      headers: {
        'User-Agent': 'CityIntel-Municipal-System/1.0'
      }
    });

    if (response.data && response.data.length > 0) {
      const result = response.data[0];
      return {
        success: true,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        displayName: result.display_name,
        address: result.address
      };
    }

    return {
      success: false,
      error: 'Address not found'
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    return {
      success: false,
      error: 'Geocoding service unavailable'
    };
  }
}

// Reverse geocode coordinates to address using OpenStreetMap Nominatim
async function reverseGeocode(latitude, longitude) {
  try {
    const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: {
        lat: latitude,
        lon: longitude,
        format: 'json',
        zoom: 18,
        addressdetails: 1
      },
      headers: {
        'User-Agent': 'CityIntel-Municipal-System/1.0'
      }
    });

    if (response.data && response.data.display_name) {
      return {
        success: true,
        address: response.data.display_name,
        addressDetails: response.data.address
      };
    }

    return {
      success: false,
      error: 'Address not found for coordinates'
    };
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return {
      success: false,
      error: 'Reverse geocoding service unavailable'
    };
  }
}

module.exports = {
  findNearbyGrievances,
  createHotspot,
  geocodeAddress,
  reverseGeocode
};
