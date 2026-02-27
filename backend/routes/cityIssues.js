const express = require('express');
const router = express.Router();
const Grievance = require('../models/Grievance');
const { saveBase64Image } = require('../utils/imageStorage');
const { authenticateToken } = require('../middleware/auth');
const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// Ward boundaries (GeoJSON Polygons) - Example for demonstration
// In production, load from database
const wardBoundaries = {
  'ward-1': {
    type: 'Polygon',
    coordinates: [[
      [76.19, 20.87],
      [76.21, 20.87],
      [76.21, 20.89],
      [76.19, 20.89],
      [76.19, 20.87]
    ]]
  },
  'ward-2': {
    type: 'Polygon',
    coordinates: [[
      [76.21, 20.87],
      [76.23, 20.87],
      [76.23, 20.89],
      [76.21, 20.89],
      [76.21, 20.87]
    ]]
  }
};

// Point-in-Polygon check
function pointInPolygon(point, polygon) {
  const [x, y] = point;
  const coords = polygon.coordinates[0];
  let inside = false;
  
  for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
    const [xi, yi] = coords[i];
    const [xj, yj] = coords[j];
    
    const intersect = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  
  return inside;
}

// Determine ward from coordinates
function getWardFromCoordinates(coordinates) {
  for (const [wardId, boundary] of Object.entries(wardBoundaries)) {
    if (pointInPolygon(coordinates, boundary)) {
      return wardId;
    }
  }
  return 'ward-1'; // Default ward if not found
}

// POST /api/city-issues - Create new city issue with smart merge
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      originalDescription,
      refinedDescription,
      images,
      coordinates,
      address,
      citizenName,
      citizenEmail,
      wardNumber,
      wardName,
      wardId,
      locationSource
    } = req.body;

    // Get citizenId from authenticated user (JWT token)
    // This ensures the ticket is always associated with the logged-in user
    const citizenId = req.user?.id;
    
    console.log('🔍 DEBUG - POST /city-issues');
    console.log('🔍 DEBUG - req.user:', req.user);
    console.log('🔍 DEBUG - citizenId from JWT:', citizenId);
    console.log('🔍 DEBUG - citizenId type:', typeof citizenId);
    console.log('🔍 DEBUG - citizenId from body (ignored):', req.body.citizenId);
    
    if (!citizenId || citizenId === 'undefined' || citizenId === 'null') {
      console.error('❌ No valid citizenId found in JWT token. User may need to re-login.');
      return res.status(401).json({ error: 'Unauthorized. Please login again.' });
    }

    // Convert to string to ensure consistent storage format
    const citizenIdString = String(citizenId);
    
    console.log('🔍 DEBUG - citizenIdString for storage:', citizenIdString);

    // Validation
    if (!coordinates || coordinates.length !== 2) {
      return res.status(400).json({ error: 'Invalid coordinates format. Expected [longitude, latitude]' });
    }

    if (!refinedDescription && !originalDescription) {
      return res.status(400).json({ error: 'Description is required' });
    }

    if (!address) {
      return res.status(400).json({ error: 'Address is required' });
    }

    // Determine ward from coordinates
    let finalWardId = wardId;
    let finalWardNumber = wardNumber;
    let finalWardName = wardName;

    // If ward not provided, detect from coordinates
    if (!finalWardNumber) {
      const Ward = require('../models/Ward');
      const detectedWard = await Ward.findOne({
        boundary: {
          $geoIntersects: {
            $geometry: {
              type: 'Point',
              coordinates: coordinates
            }
          }
        },
        isActive: true
      });

      if (detectedWard) {
        finalWardId = detectedWard.wardId;
        finalWardNumber = detectedWard.wardNumber;
        finalWardName = detectedWard.wardName;
        console.log(`✅ Ward auto-detected: Ward ${finalWardNumber} - ${finalWardName}`);
      } else {
        console.log('⚠️ No ward found for coordinates - will be assigned manually');
      }
    }

    // Process and upload images to Cloudinary (or local storage)
    const processedImages = [];
    if (images && images.length > 0) {
      for (const base64Image of images) {
        try {
          const savedImage = await saveBase64Image(base64Image);
          processedImages.push({
            url: `http://localhost:3000${savedImage.url}`,
            publicId: savedImage.filename,
            uploadedAt: new Date()
          });
        } catch (err) {
          console.error('Error saving image:', err);
        }
      }
    }

    // ============================================
    // AI-POWERED DEPARTMENT PREDICTION
    // ============================================
    let aiDepartmentPrediction = null;
    
    // If images are uploaded, use AI model to predict department
    if (processedImages.length > 0) {
      try {
        const { predictDepartment } = require('../utils/predictionHelper');
        
        // Use first image for prediction (can be enhanced to use all images)
        const firstImageUrl = processedImages[0].url;
        aiDepartmentPrediction = await predictDepartment(firstImageUrl);
        
        console.log(`🤖 AI Department Prediction:`, aiDepartmentPrediction);
        
      } catch (predictionError) {
        console.error('⚠️ AI department prediction failed (non-critical):', predictionError.message);
        // Continue with fallback keyword-based detection
      }
    }

    // Get AI classification with smart department detection
    let aiClassification = {
      department: 'road',
      issueType: 'other',
      severity: 3,
      priority: 4,
      aiSummary: null,
      aiDescription: null,
      aiRecommendation: null
    };

    // Smart Department Detection based on description and keywords
    const detectDepartment = (description) => {
      const text = description.toLowerCase();
      
      // Water Department keywords
      const waterKeywords = [
        'water', 'leak', 'leakage', 'pipeline', 'pipe', 'tap', 'supply',
        'drinking water', 'water supply', 'no water', 'water shortage',
        'water pressure', 'water tank', 'overhead tank', 'water connection',
        'water meter', 'contamination', 'dirty water', 'sewer', 'sewage',
        'drainage', 'drain', 'waterlogging', 'flood', 'overflow', 'burst pipe',
        'water burst', 'pipeline burst', 'water infrastructure', 'water main'
      ];
      
      // Sanitation Department keywords
      const sanitationKeywords = [
        'garbage', 'waste', 'trash', 'rubbish', 'litter', 'dustbin',
        'sanitation', 'cleaning', 'sweeping', 'dirty', 'filth', 'smell',
        'stink', 'odor', 'hygiene', 'unhygienic', 'waste collection',
        'garbage collection', 'waste disposal', 'dump', 'dumping',
        'plastic', 'compost', 'bio waste', 'dry waste', 'wet waste',
        'municipal solid waste', 'accumulation', 'malodorous'
      ];
      
      // Electricity Department keywords
      const electricityKeywords = [
        'electricity', 'electric', 'power', 'current', 'voltage', 'transformer',
        'pole', 'wire', 'cable', 'meter', 'power cut', 'blackout', 'outage',
        'no electricity', 'no power', 'power supply', 'electric shock',
        'short circuit', 'fuse', 'mcb', 'electric pole', 'power line',
        'exposed wire', 'hanging wire', 'electric meter', 'streetlight',
        'street light', 'lamp', 'light', 'lighting', 'electrical'
      ];
      
      // Road Department keywords
      const roadKeywords = [
        'pothole', 'road', 'street', 'highway', 'bridge', 'footpath', 'pavement',
        'traffic', 'signal', 'asphalt', 'concrete', 'divider', 'zebra crossing',
        'speed breaker', 'manhole', 'road damage', 'uneven road', 'broken road',
        'road repair', 'road crack', 'road cavity', 'road surface', 'carriageway',
        'road maintenance', 'road deterioration', 'road infrastructure'
      ];
      
      // Count matches for each department
      let waterScore = 0;
      let sanitationScore = 0;
      let electricityScore = 0;
      let roadScore = 0;
      
      waterKeywords.forEach(keyword => {
        if (text.includes(keyword)) waterScore++;
      });
      
      sanitationKeywords.forEach(keyword => {
        if (text.includes(keyword)) sanitationScore++;
      });
      
      electricityKeywords.forEach(keyword => {
        if (text.includes(keyword)) electricityScore++;
      });
      
      roadKeywords.forEach(keyword => {
        if (text.includes(keyword)) roadScore++;
      });
      
      // Determine department based on highest score
      const scores = {
        water: waterScore,
        sanitation: sanitationScore,
        electricity: electricityScore,
        road: roadScore
      };
      
      const maxScore = Math.max(waterScore, sanitationScore, electricityScore, roadScore);
      
      if (maxScore === 0) {
        return 'road'; // Default to road if no keywords match
      }
      
      // Return department with highest score
      if (waterScore === maxScore) return 'water';
      if (sanitationScore === maxScore) return 'sanitation';
      if (electricityScore === maxScore) return 'electricity';
      if (roadScore === maxScore) return 'road';
      
      return 'road'; // Fallback
    };

    // Detect department from description
    const detectedDepartment = detectDepartment(refinedDescription || originalDescription);
    
    // PRIORITY 1: Use AI model prediction if available and confident
    if (aiDepartmentPrediction && !aiDepartmentPrediction.requiresManualReview) {
      aiClassification.department = aiDepartmentPrediction.department;
      console.log(`🤖 Using AI model prediction: ${aiDepartmentPrediction.department} (${aiDepartmentPrediction.confidence}% confidence)`);
    } 
    // PRIORITY 2: Use keyword-based detection as fallback
    else {
      aiClassification.department = detectedDepartment;
      console.log(`🔍 Using keyword-based detection: ${detectedDepartment}`);
    }
    
    console.log(`🏢 Final department assigned: ${aiClassification.department} for description: "${(refinedDescription || originalDescription).substring(0, 50)}..."`);

    try {
      const aiResponse = await axios.post(`${AI_SERVICE_URL}/classify-issue`, {
        description: refinedDescription || originalDescription,
        images: processedImages.map(img => img.url)
      });

      if (aiResponse.data) {
        aiClassification = {
          department: aiResponse.data.department || detectedDepartment, // Use detected department as fallback
          issueType: aiResponse.data.issueType || 'other',
          severity: aiResponse.data.severity || 3,
          priority: aiResponse.data.priority || 4,
          aiSummary: aiResponse.data.summary,
          aiDescription: aiResponse.data.description,
          aiRecommendation: aiResponse.data.recommendation
        };
      }
    } catch (aiError) {
      console.error('AI classification failed (non-critical):', aiError.message);
      // Keep the detected department even if AI fails
    }

    // SMART MERGE LOGIC
    // Check for existing tickets within 50 meters with same department and issue type
    const existingTickets = await Grievance.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coordinates
          },
          $maxDistance: 50 // 50 meters
        }
      },
      department: aiClassification.department,
      issueType: aiClassification.issueType,
      status: { $in: ['pending', 'in-progress', 'assigned'] }
    }).limit(1);

    // If duplicate found, merge into existing ticket
    if (existingTickets.length > 0) {
      const existingTicket = existingTickets[0];
      
      // Increment report count
      existingTicket.reportCount = (existingTicket.reportCount || 1) + 1;
      
      // Add to report history
      existingTicket.reportHistory.push({
        userId: citizenIdString,
        description: refinedDescription || originalDescription,
        images: processedImages.map(img => img.url),
        timestamp: new Date()
      });

      // Recalculate priority based on frequency
      existingTicket.frequency = existingTicket.reportCount;
      existingTicket.calculatePriority();

      // Add audit entry
      existingTicket.addAuditEntry(
        citizenIdString,
        citizenName || 'Citizen',
        'citizen',
        'Duplicate Report Added',
        `Report count increased to ${existingTicket.reportCount}. Priority recalculated.`
      );

      await existingTicket.save();

      console.log(`✅ Duplicate found. Merged into existing ticket ${existingTicket._id}`);

      return res.status(200).json({
        isDuplicate: true,
        message: 'Duplicate found. Your report has been added to an existing ticket for higher priority.',
        existingTicket,
        reportCount: existingTicket.reportCount
      });
    }

    // No duplicate found - Create new ticket
    const slaHours = aiClassification.priority >= 7 ? 6 : aiClassification.priority >= 5 ? 12 : 24;
    const slaDeadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const newTicket = new Grievance({
      title: `${aiClassification.issueType} - ${address.substring(0, 50)}`,
      description: refinedDescription || originalDescription,
      originalDescription: originalDescription,
      refinedDescription: refinedDescription || originalDescription,
      processedDescription: req.body.processedDescription || null,
      languageDetected: req.body.languageDetected || 'en',
      containsProfanity: req.body.containsProfanity || false,
      wasTranslated: req.body.wasTranslated || false,
      grammarCorrected: req.body.grammarCorrected || false,
      issueType: aiClassification.issueType,
      wardId: finalWardId,
      wardNumber: finalWardNumber,
      wardName: finalWardName,
      locationSource: locationSource || 'manual',
      location: {
        type: 'Point',
        coordinates: coordinates
      },
      address,
      department: aiClassification.department,
      images: processedImages,
      severity: aiClassification.severity,
      priorityScore: aiClassification.priority,
      aiSummary: aiClassification.aiSummary,
      aiDescription: aiClassification.aiDescription,
      aiRecommendation: aiClassification.aiRecommendation,
      aiDetectedCategory: aiClassification.issueType,
      category: aiClassification.issueType,
      slaDeadline,
      citizenId: citizenIdString,
      citizenName: citizenName || 'Anonymous',
      citizenEmail: citizenEmail || '',
      currentLevel: 'admin',
      escalationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
      reportCount: 1,
      reportHistory: [{
        userId: citizenIdString,
        description: refinedDescription || originalDescription,
        images: processedImages.map(img => img.url),
        timestamp: new Date()
      }],
      // Store AI department prediction metadata
      aiDepartmentPrediction: aiDepartmentPrediction ? {
        predicted: true,
        department: aiDepartmentPrediction.department,
        confidence: aiDepartmentPrediction.confidence,
        requiresManualReview: aiDepartmentPrediction.requiresManualReview,
        allPredictions: aiDepartmentPrediction.allPredictions,
        timestamp: new Date(),
        modelUsed: 'cityintel_model.h5'
      } : {
        predicted: false
      }
    });

    await newTicket.save();

    console.log(`✅ New city issue created: ${newTicket._id}`);

    res.status(201).json({
      isDuplicate: false,
      message: 'City issue reported successfully!',
      ticket: newTicket
    });

  } catch (error) {
    console.error('❌ Error creating city issue:', error);
    res.status(500).json({ error: error.message || 'Failed to create city issue' });
  }
});

// GET /api/city-issues/debug-user - Debug current user session
router.get('/debug-user', authenticateToken, async (req, res) => {
  try {
    console.log('🔍 DEBUG USER SESSION:');
    console.log('🔍 req.user:', req.user);
    console.log('🔍 req.user.id:', req.user?.id);
    console.log('🔍 req.user.id type:', typeof req.user?.id);
    
    // Try to find tickets for this user
    const citizenId = req.user?.id;
    const citizenIdString = String(citizenId);
    
    const tickets = await Grievance.find({ 
      $or: [
        { citizenId: citizenIdString },
        { citizenId: citizenId },
        { citizenId: citizenId.toString() }
      ]
    });
    
    res.json({
      success: true,
      debug: {
        jwtUser: req.user,
        citizenId: citizenId,
        citizenIdType: typeof citizenId,
        citizenIdString: citizenIdString,
        ticketsFound: tickets.length,
        tickets: tickets.map(t => ({
          id: t._id,
          title: t.title,
          citizenId: t.citizenId,
          citizenIdType: typeof t.citizenId
        }))
      }
    });
  } catch (error) {
    console.error('Debug user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/city-issues/my-tickets - Get user's tickets
router.get('/my-tickets', authenticateToken, async (req, res) => {
  try {
    const citizenId = req.user?.id;

    console.log('🔍 DEBUG - GET /my-tickets');
    console.log('🔍 DEBUG - req.user:', req.user);
    console.log('🔍 DEBUG - citizenId from JWT:', citizenId);
    console.log('🔍 DEBUG - citizenId type:', typeof citizenId);

    if (!citizenId) {
      console.error('❌ No citizenId found in JWT token');
      return res.status(401).json({ 
        error: 'Unauthorized. Please login again.',
        debug: {
          hasUser: !!req.user,
          userId: req.user?.id
        }
      });
    }

    // Convert to string to ensure consistency with how tickets are stored
    const citizenIdString = String(citizenId);

    console.log('🔍 DEBUG - Searching for tickets with citizenId:', citizenIdString);

    // Query tickets - try both string and ObjectId formats
    const mongoose = require('mongoose');
    let tickets;
    
    // Check if citizenId is a valid ObjectId format
    const isValidObjectId = mongoose.Types.ObjectId.isValid(citizenId);
    
    if (isValidObjectId) {
      // Try both ObjectId and string formats
      tickets = await Grievance.find({ 
        $or: [
          { citizenId: citizenIdString },                           // String format
          { citizenId: citizenId },                                 // Original format
          { citizenId: new mongoose.Types.ObjectId(citizenId) }     // ObjectId format
        ]
      }).sort({ createdAt: -1 });
    } else {
      // Just use string format
      tickets = await Grievance.find({ 
        citizenId: citizenIdString
      }).sort({ createdAt: -1 });
    }

    console.log('✅ Found tickets:', tickets.length);

    if (tickets.length > 0) {
      console.log('🔍 First ticket details:');
      console.log('   - Ticket ID:', tickets[0]._id);
      console.log('   - Citizen ID:', tickets[0].citizenId);
      console.log('   - Citizen ID type:', typeof tickets[0].citizenId);
      console.log('   - Title:', tickets[0].title);
    } else {
      // Debug: Show sample tickets to help diagnose the issue
      const sampleTickets = await Grievance.find().limit(3).select('citizenId citizenName title createdAt');
      console.log('⚠️ No tickets found for user. Sample tickets in database:');
      sampleTickets.forEach((t, idx) => {
        console.log(`   ${idx + 1}. Ticket ${t._id}:`);
        console.log(`      - citizenId: ${t.citizenId} (type: ${typeof t.citizenId})`);
        console.log(`      - citizenName: ${t.citizenName}`);
        console.log(`      - title: ${t.title}`);
      });
      console.log('🔍 Looking for citizenId:', citizenIdString);
    }

    res.status(200).json({
      success: true,
      tickets,
      count: tickets.length
    });
  } catch (error) {
    console.error('❌ Error fetching user tickets:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to fetch tickets',
      debug: {
        citizenId: req.user?.id,
        errorMessage: error.message
      }
    });
  }
});

// GET /api/city-issues/:id - Get single ticket
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const ticket = await Grievance.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.status(200).json({
      success: true,
      ticket
    });
  } catch (error) {
    console.error('Error fetching ticket:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch ticket' });
  }
});

// DELETE /api/city-issues/:id - Delete a ticket (Citizen or Admin)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const ticketId = req.params.id;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    console.log(`🗑️ DELETE request for ticket ${ticketId} by user ${userId} (${userRole})`);

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Find the ticket
    const ticket = await Grievance.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Authorization check
    // Citizens can only delete their own tickets
    // Admins can delete any ticket
    const isOwner = ticket.citizenId === userId;
    const isAdmin = userRole === 'admin' || userRole === 'ward-officer' || userRole === 'commissioner';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ 
        error: 'Forbidden. You can only delete your own tickets.' 
      });
    }

    // Allow deletion of all tickets (removed status restriction)
    // Both citizens and admins can now delete tickets in any status

    // Delete the ticket
    await Grievance.findByIdAndDelete(ticketId);

    console.log(`✅ Ticket ${ticketId} deleted by ${userRole} ${userId}`);

    res.json({
      success: true,
      message: 'Ticket deleted successfully'
    });

  } catch (error) {
    console.error('Delete ticket error:', error);
    res.status(500).json({ error: 'Failed to delete ticket' });
  }
});

module.exports = router;
