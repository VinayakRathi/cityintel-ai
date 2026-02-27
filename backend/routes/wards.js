const express = require('express');
const router = express.Router();
const Ward = require('../models/Ward');
const { geocodeAddress, reverseGeocode } = require('../services/geoService');

// POST /api/wards/detect - Detect ward from coordinates
router.post('/detect', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    // Validation
    if (!latitude || !longitude) {
      return res.status(400).json({ 
        success: false,
        error: 'Latitude and longitude are required' 
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    // Validate coordinate ranges
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid coordinates' 
      });
    }

    console.log(`🔍 Detecting ward for coordinates: [${lng}, ${lat}]`);

    // Find ward that contains this point using MongoDB geospatial query
    const ward = await Ward.findOne({
      boundary: {
        $geoIntersects: {
          $geometry: {
            type: 'Point',
            coordinates: [lng, lat] // GeoJSON uses [longitude, latitude]
          }
        }
      },
      isActive: true
    });

    if (ward) {
      console.log(`✅ Ward detected: Ward ${ward.wardNumber} - ${ward.wardName}`);
      return res.json({
        success: true,
        wardNumber: ward.wardNumber,
        wardName: ward.wardName,
        wardId: ward.wardId,
        area: ward.area
      });
    } else {
      console.log('⚠️ No ward found for coordinates');
      return res.json({
        success: false,
        wardNumber: 'Ward Not Found',
        message: 'Location is outside defined ward boundaries'
      });
    }

  } catch (error) {
    console.error('❌ Error detecting ward:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to detect ward',
      details: error.message 
    });
  }
});

// GET /api/wards - Get all wards
router.get('/', async (req, res) => {
  try {
    const wards = await Ward.find({ isActive: true })
      .select('wardId wardName wardNumber area')
      .sort({ wardNumber: 1 });
    
    res.json({
      success: true,
      wards
    });
  } catch (error) {
    console.error('Error fetching wards:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch wards' 
    });
  }
});

// GET /api/wards/:wardNumber - Get specific ward
router.get('/:wardNumber', async (req, res) => {
  try {
    const ward = await Ward.findOne({ 
      wardNumber: parseInt(req.params.wardNumber),
      isActive: true 
    });
    
    if (!ward) {
      return res.status(404).json({ 
        success: false,
        error: 'Ward not found' 
      });
    }
    
    res.json({
      success: true,
      ward
    });
  } catch (error) {
    console.error('Error fetching ward:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch ward' 
    });
  }
});

// POST /api/wards/geocode - Convert address to coordinates
router.post('/geocode', async (req, res) => {
  try {
    const { address } = req.body;

    if (!address || !address.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Address is required'
      });
    }

    console.log(`🗺️ Geocoding address: ${address}`);

    const result = await geocodeAddress(address);

    if (result.success) {
      console.log(`✅ Geocoded: [${result.longitude}, ${result.latitude}]`);
      
      // Also detect ward for these coordinates
      const ward = await Ward.findOne({
        boundary: {
          $geoIntersects: {
            $geometry: {
              type: 'Point',
              coordinates: [result.longitude, result.latitude]
            }
          }
        },
        isActive: true
      });

      return res.json({
        success: true,
        latitude: result.latitude,
        longitude: result.longitude,
        displayName: result.displayName,
        ward: ward ? {
          wardNumber: ward.wardNumber,
          wardName: ward.wardName,
          wardId: ward.wardId,
          area: ward.area
        } : null
      });
    } else {
      return res.status(404).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('❌ Geocoding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to geocode address'
    });
  }
});

// POST /api/wards/reverse-geocode - Convert coordinates to address
router.post('/reverse-geocode', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required'
      });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid coordinates'
      });
    }

    console.log(`🗺️ Reverse geocoding: [${lng}, ${lat}]`);

    const result = await reverseGeocode(lat, lng);

    if (result.success) {
      console.log(`✅ Address found: ${result.address}`);
      return res.json({
        success: true,
        address: result.address,
        addressDetails: result.addressDetails
      });
    } else {
      return res.status(404).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('❌ Reverse geocoding error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reverse geocode'
    });
  }
});

// POST /api/wards/process-location - Complete location processing (geocode + ward detection)
router.post('/process-location', async (req, res) => {
  try {
    const { address, latitude, longitude, source } = req.body;

    let finalLat, finalLng, finalAddress;

    // If source is 'auto' (GPS), we have coordinates and need address
    if (source === 'auto' && latitude && longitude) {
      finalLat = parseFloat(latitude);
      finalLng = parseFloat(longitude);

      // Reverse geocode to get address
      const reverseResult = await reverseGeocode(finalLat, finalLng);
      finalAddress = reverseResult.success ? reverseResult.address : address || 'Address not found';
    }
    // If source is 'manual' (typed address), we need coordinates
    else if (source === 'manual' && address) {
      const geocodeResult = await geocodeAddress(address);
      
      if (!geocodeResult.success) {
        return res.status(404).json({
          success: false,
          error: 'Could not find coordinates for this address'
        });
      }

      finalLat = geocodeResult.latitude;
      finalLng = geocodeResult.longitude;
      finalAddress = geocodeResult.displayName;
    }
    // If both provided, use them directly
    else if (latitude && longitude && address) {
      finalLat = parseFloat(latitude);
      finalLng = parseFloat(longitude);
      finalAddress = address;
    }
    else {
      return res.status(400).json({
        success: false,
        error: 'Invalid location data. Provide either address or coordinates.'
      });
    }

    // Detect ward
    const ward = await Ward.findOne({
      boundary: {
        $geoIntersects: {
          $geometry: {
            type: 'Point',
            coordinates: [finalLng, finalLat]
          }
        }
      },
      isActive: true
    });

    res.json({
      success: true,
      latitude: finalLat,
      longitude: finalLng,
      address: finalAddress,
      locationSource: source || 'manual',
      ward: ward ? {
        wardNumber: ward.wardNumber,
        wardName: ward.wardName,
        wardId: ward.wardId,
        area: ward.area
      } : null
    });

  } catch (error) {
    console.error('❌ Location processing error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process location'
    });
  }
});

module.exports = router;
