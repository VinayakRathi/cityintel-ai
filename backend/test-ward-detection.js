const axios = require('axios');

const API_URL = 'http://localhost:3000/api';

async function testWardDetection() {
  console.log('🧪 Testing Ward Detection API\n');
  
  const testCases = [
    { name: 'Ward 1 - Central Ward', lat: 20.930, lng: 77.750 },
    { name: 'Ward 2 - North Ward', lat: 20.940, lng: 77.750 },
    { name: 'Ward 3 - South Ward', lat: 20.920, lng: 77.750 },
    { name: 'Ward 4 - East Ward', lat: 20.930, lng: 77.760 },
    { name: 'Ward 5 - West Ward', lat: 20.930, lng: 77.740 },
    { name: 'Outside all wards', lat: 20.900, lng: 77.700 }
  ];

  for (const test of testCases) {
    try {
      console.log(`\n📍 Testing: ${test.name}`);
      console.log(`   Coordinates: [${test.lng}, ${test.lat}]`);
      
      const response = await axios.post(`${API_URL}/wards/detect`, {
        latitude: test.lat,
        longitude: test.lng
      });

      if (response.data.success && response.data.wardNumber !== 'Ward Not Found') {
        console.log(`   ✅ Result: Ward ${response.data.wardNumber} - ${response.data.wardName}`);
        console.log(`   📍 Area: ${response.data.area}`);
      } else {
        console.log(`   ⚠️  Result: ${response.data.wardNumber}`);
        console.log(`   💬 Message: ${response.data.message}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      if (error.response) {
        console.log(`   Response: ${JSON.stringify(error.response.data)}`);
      }
    }
  }

  console.log('\n✅ Ward detection tests completed!\n');
}

testWardDetection();
