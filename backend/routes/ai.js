const express = require('express');
const router = express.Router();
const { assignWork } = require('../services/aiService');

// AI-based description refinement - Professional Municipal Coordinator
router.post('/refine-description', async (req, res) => {
  try {
    const { description } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'Description is required' });
    }

    // Professional Municipal Coordinator - Convert raw complaints to formal technical complaints
    let refined = description.trim();
    
    // Step 1: Fix basic grammar and capitalization
    refined = refined
      .replace(/\s+/g, ' ') // Remove extra spaces
      .replace(/\bi\b/gi, 'I') // Capitalize 'I'
      .replace(/\bim\b/gi, "I'm")
      .replace(/\bdont\b/gi, "don't")
      .replace(/\bcant\b/gi, "can't")
      .replace(/\bwont\b/gi, "won't")
      .replace(/\bisnt\b/gi, "isn't")
      .replace(/\barent\b/gi, "aren't")
      .replace(/\bdidnt\b/gi, "didn't")
      .replace(/\bhasnt\b/gi, "hasn't")
      .replace(/\bhavent\b/gi, "haven't");
    
    // Step 2: Professional terminology replacements (informal → formal)
    const professionalReplacements = {
      // Smell/Odor
      'bad smell': 'hazardous odor',
      'terrible smell': 'severe malodorous condition',
      'stink': 'foul odor',
      'smelly': 'malodorous',
      
      // Water issues
      'water stuck': 'waterlogging',
      'water on road': 'waterlogging on carriageway',
      'water not coming': 'water supply disruption',
      'no water': 'complete water supply failure',
      'water leaking': 'water pipeline leakage',
      'pipe burst': 'pipeline rupture',
      'water overflow': 'water infrastructure overflow',
      
      // Garbage/Waste
      'garbage everywhere': 'accumulation of municipal solid waste',
      'trash': 'solid waste',
      'dirty': 'unhygienic conditions',
      'filthy': 'severely unsanitary conditions',
      'garbage pile': 'waste accumulation',
      'garbage not collected': 'irregular waste collection',
      
      // Road issues
      'big hole': 'significant road cavity',
      'hole in road': 'road surface depression',
      'road broken': 'damaged road infrastructure',
      'bad road': 'deteriorated road surface',
      'road damage': 'carriageway deterioration',
      'crack in road': 'road surface fissure',
      
      // Electricity
      'no light': 'streetlight malfunction',
      'light not working': 'non-functional street lighting',
      'wire hanging': 'exposed electrical wiring',
      'electric wire': 'electrical conductor',
      'no electricity': 'power supply interruption',
      'power cut': 'electrical outage',
      
      // Drainage
      'drain blocked': 'drainage system obstruction',
      'drain overflow': 'drainage infrastructure overflow',
      'sewer problem': 'sewerage system malfunction',
      
      // General improvements
      'very bad': 'severely deteriorated',
      'really bad': 'critically poor',
      'not good': 'substandard',
      'broken': 'damaged',
      'not working': 'non-functional',
      'problem': 'issue requiring intervention',
      'issue': 'matter requiring attention',
      'please fix': 'requires immediate rectification',
      'fix this': 'necessitates prompt repair',
      'urgent': 'requires immediate attention',
      'emergency': 'critical situation',
      'dangerous': 'poses safety hazard',
      'unsafe': 'constitutes safety risk'
    };
    
    // Apply professional replacements (case-insensitive)
    for (const [informal, formal] of Object.entries(professionalReplacements)) {
      const regex = new RegExp(informal, 'gi');
      refined = refined.replace(regex, formal);
    }
    
    // Step 3: Remove slang and casual expressions
    refined = refined
      .replace(/\bplz\b/gi, 'please')
      .replace(/\bpls\b/gi, 'please')
      .replace(/\bu\b/gi, 'you')
      .replace(/\bur\b/gi, 'your')
      .replace(/\br\b/gi, 'are')
      .replace(/\bthnx\b/gi, 'thank you')
      .replace(/\bthanks\b/gi, 'thank you')
      .replace(/\basap\b/gi, 'as soon as possible')
      .replace(/\bomg\b/gi, '')
      .replace(/\bwtf\b/gi, '')
      .replace(/\bdamn\b/gi, '')
      .replace(/\bhell\b/gi, '');
    
    // Step 4: Structure the complaint formally
    // Capitalize first letter
    refined = refined.charAt(0).toUpperCase() + refined.slice(1);
    
    // Ensure proper sentence ending
    if (!refined.endsWith('.') && !refined.endsWith('!') && !refined.endsWith('?')) {
      refined += '.';
    }
    
    // Step 5: Add professional framing if description is short or lacks structure
    const wordCount = refined.split(' ').length;
    
    if (wordCount < 15) {
      // Short description - add professional context
      refined = `This is to bring to your attention that ${refined.charAt(0).toLowerCase() + refined.slice(1)} This matter requires prompt inspection and necessary corrective action by the concerned department to restore normal conditions and ensure public safety.`;
    } else if (wordCount < 25) {
      // Medium description - add formal closure
      if (!refined.toLowerCase().includes('request') && !refined.toLowerCase().includes('kindly')) {
        refined += ' We request the concerned authorities to take immediate action to resolve this matter.';
      }
    }
    
    // Step 6: Add technical context based on keywords
    const lowerRefined = refined.toLowerCase();
    
    if (lowerRefined.includes('pothole') || lowerRefined.includes('road')) {
      if (!lowerRefined.includes('safety') && !lowerRefined.includes('hazard')) {
        refined += ' This poses a safety hazard to vehicular traffic and pedestrians.';
      }
    }
    
    if (lowerRefined.includes('water') && lowerRefined.includes('leak')) {
      if (!lowerRefined.includes('wastage')) {
        refined += ' This results in significant water wastage and requires urgent repair.';
      }
    }
    
    if (lowerRefined.includes('garbage') || lowerRefined.includes('waste')) {
      if (!lowerRefined.includes('health') && !lowerRefined.includes('hygiene')) {
        refined += ' This creates unhygienic conditions and poses public health concerns.';
      }
    }
    
    if (lowerRefined.includes('electric') || lowerRefined.includes('wire')) {
      if (!lowerRefined.includes('safety') && !lowerRefined.includes('hazard')) {
        refined += ' This constitutes an electrical safety hazard requiring immediate attention.';
      }
    }
    
    // Step 7: Final cleanup
    refined = refined
      .replace(/\s+/g, ' ') // Remove any double spaces created
      .replace(/\.\./g, '.') // Remove double periods
      .replace(/\s\./g, '.') // Remove space before period
      .trim();

    res.json({
      refinedDescription: refined,
      originalLength: description.length,
      refinedLength: refined.length,
      aiRefined: true,
      transformationType: 'professional_municipal_coordinator'
    });

  } catch (error) {
    console.error('Description refinement error:', error);
    res.status(500).json({ 
      error: 'Failed to refine description',
      refinedDescription: req.body.description,
      aiRefined: false
    });
  }
});

// AI-based severity prediction
router.post('/predict-severity', async (req, res) => {
  try {
    const { title, description, department } = req.body;

    if (!title && !description) {
      return res.status(400).json({ error: 'Title or description is required' });
    }

    const text = `${title || ''} ${description || ''}`.toLowerCase();
    
    // Critical keywords (severity 5)
    const criticalKeywords = [
      'fire', 'flood', 'accident', 'death', 'life risk', 'life threatening',
      'collapse', 'explosion', 'gas leak', 'electric shock', 'electrocution',
      'major accident', 'severe injury', 'emergency', 'urgent', 'critical',
      'dangerous', 'hazardous', 'fatal', 'immediate danger', 'exposed wire',
      'live wire', 'building collapse', 'bridge collapse', 'landslide'
    ];

    // High severity keywords (severity 4)
    const highKeywords = [
      'burst', 'pipeline burst', 'water burst', 'road collapse', 'major crack',
      'deep pothole', 'sewage overflow', 'contamination', 'major leakage',
      'power outage', 'no electricity', 'transformer issue', 'pole fallen',
      'major damage', 'blocked drain', 'flooding', 'waterlogging',
      'broken main pipe', 'major repair needed', 'unsafe', 'risk'
    ];

    // Medium severity keywords (severity 3)
    const mediumKeywords = [
      'leakage', 'water leakage', 'minor crack', 'pothole', 'streetlight',
      'garbage', 'waste', 'drainage', 'clogged', 'blocked', 'repair',
      'maintenance', 'broken', 'damaged', 'not working', 'issue',
      'problem', 'complaint', 'needs attention', 'poor condition'
    ];

    // Low severity keywords (severity 2)
    const lowKeywords = [
      'minor', 'small', 'slight', 'little', 'cosmetic', 'paint',
      'cleaning', 'trimming', 'pruning', 'beautification', 'improvement',
      'suggestion', 'request', 'inquiry', 'information'
    ];

    let severity = 3; // Default medium
    let confidence = 0.6;
    let reason = 'Default severity based on general assessment';

    // Check for critical keywords
    for (const keyword of criticalKeywords) {
      if (text.includes(keyword)) {
        severity = 5;
        confidence = 0.95;
        reason = `Critical issue detected: "${keyword}"`;
        break;
      }
    }

    // Check for high severity if not critical
    if (severity !== 5) {
      for (const keyword of highKeywords) {
        if (text.includes(keyword)) {
          severity = 4;
          confidence = 0.85;
          reason = `High severity issue detected: "${keyword}"`;
          break;
        }
      }
    }

    // Check for medium severity if not high or critical
    if (severity === 3) {
      let mediumMatch = false;
      for (const keyword of mediumKeywords) {
        if (text.includes(keyword)) {
          mediumMatch = true;
          confidence = 0.75;
          reason = `Medium severity issue detected: "${keyword}"`;
          break;
        }
      }

      // Check for low severity
      if (!mediumMatch) {
        for (const keyword of lowKeywords) {
          if (text.includes(keyword)) {
            severity = 2;
            confidence = 0.7;
            reason = `Low severity issue detected: "${keyword}"`;
            break;
          }
        }
      }
    }

    // Department-specific adjustments
    if (department === 'electricity' && text.includes('wire')) {
      severity = Math.max(severity, 4);
      confidence = 0.9;
      reason = 'Electrical wire issue - elevated to high severity';
    }

    if (department === 'water' && (text.includes('contamination') || text.includes('drinking water'))) {
      severity = Math.max(severity, 4);
      confidence = 0.9;
      reason = 'Water contamination - elevated to high severity';
    }

    // Length-based confidence adjustment
    const wordCount = text.split(' ').length;
    if (wordCount < 5) {
      confidence = Math.max(0.5, confidence - 0.2);
    }

    res.json({
      severity,
      confidence: Math.round(confidence * 100),
      reason,
      aiSuggested: true
    });

  } catch (error) {
    console.error('Severity prediction error:', error);
    res.status(500).json({ 
      error: 'Failed to predict severity',
      severity: 3,
      confidence: 50,
      reason: 'AI prediction failed, using default',
      aiSuggested: false
    });
  }
});

// AI-based description generation
router.post('/generate-description', async (req, res) => {
  try {
    const { title, department } = req.body;

    if (!title || !department) {
      return res.status(400).json({ error: 'Title and department are required' });
    }

    // Template-based generation (can be replaced with OpenAI API)
    const templates = {
      road: [
        `There is a significant ${title.toLowerCase()} in the area that requires immediate attention. This issue is causing inconvenience to commuters and poses a safety risk to vehicles and pedestrians. The road condition is deteriorating, and urgent repair work is needed to prevent accidents and further damage. We request the Road Department to inspect and resolve this matter at the earliest.`,
        `We are facing a serious problem of ${title.toLowerCase()} which is affecting daily traffic movement. The damaged road surface is creating difficulties for residents and increasing the risk of vehicle damage. This situation demands prompt action from the authorities. Kindly arrange for immediate inspection and necessary repair work to restore normal road conditions.`
      ],
      water: [
        `There is a ${title.toLowerCase()} causing significant water wastage and inconvenience to residents. Clean drinking water is being lost continuously, and the surrounding area is becoming waterlogged. This issue needs urgent attention to prevent further water loss and potential damage to nearby infrastructure. We request the Water Department to take immediate action and repair the damaged pipeline.`,
        `We are experiencing ${title.toLowerCase()} which is resulting in water supply disruption and wastage. The leaking water is creating unhygienic conditions and affecting the daily lives of residents. Immediate inspection and repair are essential to restore proper water supply and prevent health hazards. Kindly prioritize this complaint for quick resolution.`
      ],
      electricity: [
        `There is ${title.toLowerCase()} in our locality causing power supply issues and safety concerns. Residents are facing difficulties due to irregular electricity supply, and the exposed electrical components pose a serious risk. This situation requires immediate attention from the Electricity Department to prevent potential accidents and restore normal power supply. We urge for prompt inspection and repair work.`,
        `We are reporting ${title.toLowerCase()} which is affecting the entire neighborhood. The electrical infrastructure is in poor condition and poses a safety hazard to residents. Continuous power interruptions are causing inconvenience and potential damage to electrical appliances. We request urgent action to fix this issue and ensure safe and reliable electricity supply.`
      ],
      sanitation: [
        `There is ${title.toLowerCase()} creating unhygienic conditions and health hazards in the area. The accumulated waste and poor sanitation are affecting the quality of life for residents and attracting disease-carrying pests. This situation demands immediate attention from the Sanitation Department. We request prompt action to clean the area and implement regular waste management to maintain public health and hygiene.`,
        `We are facing a serious sanitation issue of ${title.toLowerCase()} which is causing environmental pollution and health risks. The unsanitary conditions are unbearable and affecting the well-being of the community. Urgent intervention is needed to address this problem and restore cleanliness. Kindly arrange for immediate cleaning and establish proper waste disposal mechanisms.`
      ],
      finance: [
        `We are submitting a complaint regarding ${title.toLowerCase()} which requires attention from the Finance Department. This matter involves financial discrepancies or billing issues that need to be reviewed and resolved. We request a thorough investigation and prompt action to address this concern. Kindly look into this matter and provide a satisfactory resolution at the earliest.`,
        `There is an issue of ${title.toLowerCase()} that needs to be addressed by the Finance Department. This financial matter is causing inconvenience and requires proper verification and correction. We request the concerned authorities to examine this complaint carefully and take necessary action to resolve the issue. Your prompt attention to this matter would be highly appreciated.`
      ]
    };

    const departmentTemplates = templates[department] || templates.road;
    const randomTemplate = departmentTemplates[Math.floor(Math.random() * departmentTemplates.length)];

    res.json({
      description: randomTemplate,
      aiGenerated: true,
      department
    });

  } catch (error) {
    console.error('Description generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate description',
      description: '',
      aiGenerated: false
    });
  }
});

// AI-based department prediction
router.post('/predict-department', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title && !description) {
      return res.status(400).json({ error: 'Title or description is required' });
    }

    const text = `${title || ''} ${description || ''}`.toLowerCase();
    
    // Department keywords with weights
    const departmentKeywords = {
      road: {
        keywords: [
          'pothole', 'road', 'street', 'highway', 'bridge', 'footpath', 'pavement',
          'traffic', 'signal', 'streetlight', 'street light', 'lamp', 'road crack',
          'asphalt', 'concrete', 'divider', 'zebra crossing', 'speed breaker',
          'manhole', 'road damage', 'uneven road', 'broken road', 'road repair'
        ],
        weight: 1.0
      },
      water: {
        keywords: [
          'water', 'pipeline', 'pipe', 'leakage', 'leak', 'tap', 'supply',
          'drinking water', 'water supply', 'no water', 'water shortage',
          'water pressure', 'water tank', 'overhead tank', 'water connection',
          'water meter', 'water bill', 'contamination', 'dirty water', 'sewer',
          'drainage', 'drain', 'waterlogging', 'flood', 'overflow'
        ],
        weight: 1.0
      },
      electricity: {
        keywords: [
          'electricity', 'electric', 'power', 'current', 'voltage', 'transformer',
          'pole', 'wire', 'cable', 'meter', 'power cut', 'blackout', 'outage',
          'no electricity', 'no power', 'power supply', 'electric shock',
          'short circuit', 'fuse', 'mcb', 'electric pole', 'power line',
          'exposed wire', 'hanging wire', 'electric meter', 'electricity bill'
        ],
        weight: 1.0
      },
      sanitation: {
        keywords: [
          'garbage', 'waste', 'trash', 'rubbish', 'litter', 'dustbin',
          'sanitation', 'cleaning', 'sweeping', 'dirty', 'filth', 'smell',
          'stink', 'odor', 'hygiene', 'unhygienic', 'waste collection',
          'garbage collection', 'waste disposal', 'dump', 'dumping',
          'plastic', 'compost', 'bio waste', 'dry waste', 'wet waste'
        ],
        weight: 1.0
      },
      finance: {
        keywords: [
          'payment', 'bill', 'billing', 'charge', 'fee', 'tax', 'receipt',
          'refund', 'money', 'amount', 'online payment', 'portal', 'website',
          'login', 'account', 'transaction', 'bank', 'upi', 'card',
          'financial', 'finance', 'administrative', 'office', 'document'
        ],
        weight: 1.0
      }
    };

    // Calculate scores for each department
    const scores = {};
    let maxScore = 0;
    let predictedDepartment = 'road'; // default

    for (const [dept, data] of Object.entries(departmentKeywords)) {
      let score = 0;
      let matchedKeywords = [];

      for (const keyword of data.keywords) {
        if (text.includes(keyword)) {
          score += data.weight;
          matchedKeywords.push(keyword);
        }
      }

      scores[dept] = {
        score,
        matchedKeywords
      };

      if (score > maxScore) {
        maxScore = score;
        predictedDepartment = dept;
      }
    }

    // Calculate confidence (0-100)
    const totalMatches = Object.values(scores).reduce((sum, s) => sum + s.score, 0);
    const confidence = totalMatches > 0 
      ? Math.min(Math.round((maxScore / totalMatches) * 100), 95)
      : 50;

    // If no clear match, default to 'road' with low confidence
    if (maxScore === 0) {
      predictedDepartment = 'road';
    }

    // Get matched keywords for the predicted department
    const matchedKeywords = scores[predictedDepartment].matchedKeywords;
    const reason = matchedKeywords.length > 0
      ? `Detected keywords: ${matchedKeywords.slice(0, 3).join(', ')}`
      : 'Based on general context';

    res.json({
      department: predictedDepartment,
      confidence,
      reason,
      aiSuggested: true,
      allScores: scores // For debugging
    });

  } catch (error) {
    console.error('Department prediction error:', error);
    res.status(500).json({ 
      error: 'Failed to predict department',
      department: 'road',
      confidence: 50,
      reason: 'AI prediction failed, using default',
      aiSuggested: false
    });
  }
});

// AI-based image validation
router.post('/validate-image', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ 
        isValid: false,
        message: 'Image data is required' 
      });
    }

    // Basic validation - check if it's a valid base64 image
    if (!image.startsWith('data:image/')) {
      return res.status(400).json({ 
        isValid: false,
        message: 'Invalid image format. Please upload a valid image file.' 
      });
    }

    // In production, you would:
    // 1. Check image content using AI to ensure it's a civic issue
    // 2. Verify it's not inappropriate content
    // 3. Check image quality and clarity
    
    // For now, accept all valid image formats
    res.json({
      isValid: true,
      message: 'Image validated successfully',
      confidence: 85
    });

  } catch (error) {
    console.error('Image validation error:', error);
    res.status(500).json({ 
      isValid: false,
      message: 'Failed to validate image. Please try again.',
      error: error.message
    });
  }
});

// AI-based image classification
router.post('/classify-image', async (req, res) => {
  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image data is required' });
    }

    // Simple image classification based on common patterns
    // In production, this would call the Python AI service
    // For now, we'll use a mock classification that returns varied results
    
    // Extract image type from base64 header
    const imageType = imageBase64.substring(imageBase64.indexOf(':') + 1, imageBase64.indexOf(';'));
    
    // Mock classification with varied, specific titles and descriptions
    // In production, send to Python AI service for actual image analysis
    const classifications = [
      {
        department: 'road',
        title: 'Damaged road surface with potholes',
        category: 'pothole',
        confidence: 78,
        reason: 'Visual analysis detected irregular road surface patterns consistent with pothole damage',
        aiDescription: 'The image shows visible road deterioration with uneven surface, cracks, and depression areas. The damage appears to affect vehicle movement and poses safety risks to commuters.'
      },
      {
        department: 'road',
        title: 'Broken or non-functional streetlight',
        category: 'streetlight',
        confidence: 82,
        reason: 'Image analysis identified street lighting infrastructure with potential malfunction',
        aiDescription: 'A streetlight pole is visible in the image showing signs of damage or non-operation. The lighting fixture appears to be broken or not illuminating, creating safety concerns during nighttime.'
      },
      {
        department: 'water',
        title: 'Water pipeline leakage detected',
        category: 'water_leak',
        confidence: 85,
        reason: 'Visual indicators suggest active water leakage from underground or surface pipeline',
        aiDescription: 'The image reveals water accumulation and wet patches indicating an active leak from water supply infrastructure. Continuous water flow is visible, suggesting pipeline damage requiring immediate repair.'
      },
      {
        department: 'water',
        title: 'Drainage blockage or overflow',
        category: 'drainage',
        confidence: 73,
        reason: 'Image shows water stagnation patterns typical of blocked drainage systems',
        aiDescription: 'Standing water and overflow patterns are visible, indicating blocked or clogged drainage infrastructure. The stagnant water may lead to unhygienic conditions and mosquito breeding.'
      },
      {
        department: 'electricity',
        title: 'Exposed or hanging electrical wires',
        category: 'electrical_hazard',
        confidence: 88,
        reason: 'Critical safety hazard detected - exposed electrical infrastructure visible',
        aiDescription: 'The image shows electrical wires that are exposed, hanging loose, or damaged. This poses an immediate safety risk of electrocution and requires urgent attention from electrical authorities.'
      },
      {
        department: 'electricity',
        title: 'Damaged electrical pole or transformer',
        category: 'electrical_infrastructure',
        confidence: 76,
        reason: 'Electrical infrastructure damage detected in visual analysis',
        aiDescription: 'An electrical pole or transformer shows visible signs of damage, tilting, or structural compromise. This infrastructure issue affects power supply reliability and poses safety concerns.'
      },
      {
        department: 'sanitation',
        title: 'Accumulated garbage and waste',
        category: 'garbage',
        confidence: 91,
        reason: 'High confidence detection of waste accumulation requiring sanitation intervention',
        aiDescription: 'The image clearly shows accumulated garbage, waste materials, and litter in the area. The waste pile appears to be uncollected for an extended period, creating unhygienic conditions and foul odor.'
      },
      {
        department: 'sanitation',
        title: 'Overflowing waste bin or dumpster',
        category: 'waste_overflow',
        confidence: 84,
        reason: 'Visual analysis indicates waste management infrastructure overflow',
        aiDescription: 'A waste collection bin or dumpster is shown overflowing with garbage. The excess waste is spilling onto surrounding areas, indicating inadequate collection frequency or insufficient capacity.'
      },
      {
        department: 'road',
        title: 'Road surface cracks and deterioration',
        category: 'road_damage',
        confidence: 71,
        reason: 'Image analysis detected road surface degradation patterns',
        aiDescription: 'The road surface displays multiple cracks, wear patterns, and deterioration. While not as severe as potholes, the damage is progressive and requires maintenance to prevent further degradation.'
      },
      {
        department: 'sanitation',
        title: 'Open sewage or drainage issue',
        category: 'sewage',
        confidence: 79,
        reason: 'Visual indicators suggest sewage system malfunction or exposure',
        aiDescription: 'The image shows signs of sewage exposure or drainage system failure with visible contamination. This creates serious health hazards and requires immediate sanitation department intervention.'
      }
    ];

    // Return a random classification for demo (in production, use actual AI)
    const randomClassification = classifications[Math.floor(Math.random() * classifications.length)];

    res.json({
      ...randomClassification,
      aiClassified: true,
      imageAnalyzed: true
    });

  } catch (error) {
    console.error('Image classification error:', error);
    res.status(500).json({ 
      error: 'Failed to classify image',
      department: 'road',
      title: 'Issue detected in image',
      confidence: 50,
      reason: 'AI classification failed, using default',
      aiClassified: false,
      aiDescription: 'Unable to analyze image. Please provide manual description.'
    });
  }
});

// AI-based work assignment engine
router.post('/assign-work', async (req, res) => {
  try {
    const { complaintType, location, description, impact, imageSummary } = req.body;

    if (!complaintType || !description) {
      return res.status(400).json({ error: 'Complaint type and description are required' });
    }

    // Call the AI service work assignment endpoint
    const assignment = await assignWork({
      complaintType,
      location: location || 'Unknown',
      description,
      impact: impact || '',
      imageSummary: imageSummary || ''
    });

    res.json({
      ...assignment,
      aiAssigned: true,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Work assignment error:', error);
    
    // Fallback to basic assignment if AI service fails
    const fallbackAssignment = {
      priority: 'MEDIUM',
      sla_hours: 24,
      resources: ['Machinery'],
      reason: 'AI service unavailable, using default assignment',
      aiAssigned: false
    };
    
    res.json(fallbackAssignment);
  }
});

module.exports = router;
