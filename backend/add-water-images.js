require('dotenv').config();
const mongoose = require('mongoose');
const Grievance = require('./models/Grievance');

// Image descriptions based on what I can see
const waterIssueImages = [
  {
    description: 'Water tap leakage - dripping water from outdoor tap',
    issueType: 'water_leak',
    severity: 3,
    filename: 'water-tap-leak.jpg'
  },
  {
    description: 'Major water pipeline burst - large water overflow on street',
    issueType: 'pipeline_burst',
    severity: 5,
    filename: 'pipeline-burst.jpg'
  },
  {
    description: 'Water pipeline leak causing street flooding',
    issueType: 'water_leak',
    severity: 4,
    filename: 'street-water-leak.jpg'
  },
  {
    description: 'Water shortage - citizens collecting water from tanker',
    issueType: 'water_shortage',
    severity: 4,
    filename: 'water-shortage-tanker.jpg'
  },
  {
    description: 'Sewage water discharge into water body - pollution',
    issueType: 'sewage_discharge',
    severity: 5,
    filename: 'sewage-discharge.jpg'
  },
  {
    description: 'Industrial wastewater discharge - water contamination',
    issueType: 'water_contamination',
    severity: 5,
    filename: 'wastewater-discharge.jpg'
  }
];

async function addWaterIssueImages() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all water department tickets
    const waterTickets = await Grievance.find({
      department: 'water',
      status: { $in: ['pending', 'assigned', 'in-progress'] }
    }).sort({ createdAt: -1 });

    console.log(`\n📊 Found ${waterTickets.length} water department tickets`);

    if (waterTickets.length === 0) {
      console.log('\n⚠️  No water tickets found. Creating sample tickets...');
      
      // Create sample water tickets with images
      for (const imageData of waterIssueImages) {
        const ticket = new Grievance({
          title: imageData.description,
          description: `Reported issue: ${imageData.description}. This requires immediate attention from the water department.`,
          originalDescription: imageData.description,
          refinedDescription: `Reported issue: ${imageData.description}. This requires immediate attention from the water department.`,
          issueType: imageData.issueType,
          category: imageData.issueType,
          department: 'water',
          
          location: {
            type: 'Point',
            coordinates: [
              76.2000 + (Math.random() - 0.5) * 0.1,
              20.8833 + (Math.random() - 0.5) * 0.1
            ]
          },
          address: `Sample Address ${Math.floor(Math.random() * 100)}, Water Issue Area`,
          wardId: 'ward-1',
          
          images: [{
            url: `/uploads/water-issues/${imageData.filename}`,
            publicId: imageData.filename,
            uploadedAt: new Date()
          }],
          
          severity: imageData.severity,
          priorityScore: imageData.severity * 2,
          status: 'pending',
          
          slaDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000),
          escalationDeadline: new Date(Date.now() + 48 * 60 * 60 * 1000),
          currentLevel: 'admin',
          
          citizenId: 'citizen_' + Date.now(),
          citizenName: 'Concerned Citizen',
          citizenEmail: 'citizen@example.com',
          
          aiSummary: `Water department issue: ${imageData.description}`,
          aiDescription: `This is a ${imageData.severity === 5 ? 'critical' : imageData.severity >= 4 ? 'high priority' : 'medium priority'} water-related issue that needs immediate attention.`,
          aiDetectedCategory: imageData.issueType,
          
          reportCount: 1,
          frequency: 1
        });

        await ticket.save();
        console.log(`✅ Created ticket: ${imageData.description}`);
      }
      
      console.log(`\n✅ Successfully created ${waterIssueImages.length} water department tickets with images`);
    } else {
      // Add images to existing tickets
      let updatedCount = 0;
      
      for (let i = 0; i < Math.min(waterTickets.length, waterIssueImages.length); i++) {
        const ticket = waterTickets[i];
        const imageData = waterIssueImages[i];
        
        // Add image if not already present
        const imageUrl = `/uploads/water-issues/${imageData.filename}`;
        const imageExists = ticket.images.some(img => img.url === imageUrl);
        
        if (!imageExists) {
          ticket.images.push({
            url: imageUrl,
            publicId: imageData.filename,
            uploadedAt: new Date()
          });
          
          // Update issue type and severity if needed
          if (!ticket.issueType || ticket.issueType === 'other') {
            ticket.issueType = imageData.issueType;
            ticket.category = imageData.issueType;
          }
          
          if (ticket.severity < imageData.severity) {
            ticket.severity = imageData.severity;
            ticket.priorityScore = imageData.severity * 2;
          }
          
          await ticket.save();
          updatedCount++;
          console.log(`✅ Added image to ticket: ${ticket.title}`);
        }
      }
      
      console.log(`\n✅ Successfully updated ${updatedCount} water department tickets with images`);
    }

    // Display summary
    const updatedTickets = await Grievance.find({
      department: 'water',
      'images.0': { $exists: true }
    });

    console.log('\n📊 Summary:');
    console.log(`   Total water tickets with images: ${updatedTickets.length}`);
    console.log('\n   Issue Types:');
    
    const issueTypes = {};
    updatedTickets.forEach(ticket => {
      issueTypes[ticket.issueType] = (issueTypes[ticket.issueType] || 0) + 1;
    });
    
    Object.entries(issueTypes).forEach(([type, count]) => {
      console.log(`   - ${type}: ${count} tickets`);
    });

    console.log('\n✅ Water issue images added successfully!');
    console.log('\n📝 Note: The actual image files should be placed in backend/uploads/water-issues/');
    console.log('   with the following filenames:');
    waterIssueImages.forEach(img => {
      console.log(`   - ${img.filename}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

// Run the script
addWaterIssueImages();
