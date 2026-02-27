const fs = require('fs');
const path = require('path');

// This script helps save the water issue images
// The images should be manually placed in backend/uploads/water-issues/ with these names:

const imageFilenames = [
  'water-tap-leak.jpg',           // Image 1: Dripping tap
  'pipeline-burst.jpg',           // Image 2: Major pipeline burst with water overflow
  'street-water-leak.jpg',        // Image 3: Street flooding from pipeline
  'water-shortage-tanker.jpg',    // Image 4: Citizens collecting water from tanker
  'sewage-discharge.jpg',         // Image 5: Sewage water discharge
  'wastewater-discharge.jpg'      // Image 6: Industrial wastewater discharge
];

const waterIssuesDir = path.join(__dirname, 'uploads', 'water-issues');

// Ensure directory exists
if (!fs.existsSync(waterIssuesDir)) {
  fs.mkdirSync(waterIssuesDir, { recursive: true });
  console.log('✅ Created directory: backend/uploads/water-issues/');
}

console.log('\n📋 Required image filenames:');
imageFilenames.forEach((filename, index) => {
  console.log(`   ${index + 1}. ${filename}`);
});

console.log('\n📝 Instructions:');
console.log('   1. Save the 6 images you provided with the above filenames');
console.log('   2. Place them in: backend/uploads/water-issues/');
console.log('   3. Run: node backend/add-water-images.js');
console.log('\n✅ Directory is ready!');
