/**
 * Test script for strict image validation
 * Usage: node test-strict-validation.js <image_path> <required_class>
 * Example: node test-strict-validation.js test-image.jpg garbage
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const API_URL = process.env.API_URL || 'http://localhost:3000';

async function testValidation(imagePath, requiredClass) {
  try {
    console.log('🧪 Testing Strict Image Validation');
    console.log('=' .repeat(60));
    console.log(`📁 Image: ${imagePath}`);
    console.log(`🎯 Required Class: ${requiredClass}`);
    console.log('=' .repeat(60));
    
    // Check if file exists
    if (!fs.existsSync(imagePath)) {
      console.error(`❌ File not found: ${imagePath}`);
      return;
    }
    
    // Prepare form data
    const formData = new FormData();
    formData.append('image', fs.createReadStream(imagePath));
    formData.append('required_class', requiredClass);
    
    // Send request
    console.log('\n⏳ Sending validation request...\n');
    const startTime = Date.now();
    
    const response = await axios.post(
      `${API_URL}/api/strict-validation/validate`,
      formData,
      {
        headers: {
          ...formData.getHeaders()
        },
        timeout: 30000
      }
    );
    
    const endTime = Date.now();
    const totalTime = ((endTime - startTime) / 1000).toFixed(2);
    
    // Display results
    console.log('📊 VALIDATION RESULTS');
    console.log('=' .repeat(60));
    console.log(`Status: ${response.data.success ? '✅ SUCCESS' : '❌ FAILED'}`);
    console.log(`Message: ${response.data.message}`);
    console.log(`Total Time: ${totalTime}s`);
    
    if (response.data.data) {
      const data = response.data.data;
      console.log('\n📋 Details:');
      console.log(`  Accepted: ${data.accepted ? '✅ YES' : '❌ NO'}`);
      console.log(`  Confidence: ${(data.confidence * 100).toFixed(1)}%`);
      
      if (data.processing_time) {
        console.log(`  AI Processing Time: ${data.processing_time}s`);
      }
      
      if (data.detected_objects && data.detected_objects.length > 0) {
        console.log(`\n🔍 Detected Objects (${data.detected_objects.length}):`);
        data.detected_objects.forEach((obj, index) => {
          console.log(`  ${index + 1}. ${obj.class} - ${(obj.confidence * 100).toFixed(1)}% confidence`);
        });
      } else {
        console.log('\n🔍 No objects detected');
      }
      
      if (data.reason) {
        console.log(`\n💡 Reason: ${data.reason}`);
      }
    }
    
    console.log('=' .repeat(60));
    
  } catch (error) {
    console.error('\n❌ TEST FAILED');
    console.error('=' .repeat(60));
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Message: ${error.response.data.message || error.message}`);
      if (error.response.data.data) {
        console.error(`Details:`, JSON.stringify(error.response.data.data, null, 2));
      }
    } else if (error.code === 'ECONNREFUSED') {
      console.error('Backend server is not running. Please start it first.');
    } else {
      console.error(`Error: ${error.message}`);
    }
    
    console.error('=' .repeat(60));
  }
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length < 2) {
  console.log('Usage: node test-strict-validation.js <image_path> <required_class>');
  console.log('\nExamples:');
  console.log('  node test-strict-validation.js test-garbage.jpg garbage');
  console.log('  node test-strict-validation.js test-dog.jpg dog');
  console.log('  node test-strict-validation.js test-pothole.jpg pothole');
  console.log('\nSupported classes:');
  console.log('  garbage, pothole, dog, cat, cow, car, person, bicycle, traffic_light, bench, chair');
  process.exit(1);
}

const imagePath = args[0];
const requiredClass = args[1];

testValidation(imagePath, requiredClass);
