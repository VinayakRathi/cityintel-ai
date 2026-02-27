const axios = require('axios');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

async function uploadImage(imageFile) {
  try {
    const result = await cloudinary.uploader.upload(imageFile, {
      folder: 'cityintel',
      resource_type: 'image'
    });

    return {
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    throw new Error(`Image upload failed: ${error.message}`);
  }
}

async function analyzeImage(imageUrl) {
  try {
    const response = await axios.post(
      `${process.env.AI_SERVICE_URL}/predict`,
      { image_url: imageUrl },
      { timeout: 10000 }
    );

    return response.data;
  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      throw new Error('AI service timeout');
    }
    throw new Error(`AI analysis failed: ${error.message}`);
  }
}

async function assignWork(complaintData) {
  try {
    const response = await axios.post(
      `${process.env.AI_SERVICE_URL}/assign-work`,
      {
        complaint_type: complaintData.complaintType || complaintData.type || 'General',
        location: complaintData.location || 'Unknown',
        description: complaintData.description || '',
        impact: complaintData.impact || '',
        image_summary: complaintData.imageSummary || ''
      },
      { timeout: 5000 }
    );

    return response.data;
  } catch (error) {
    if (error.code === 'ECONNABORTED') {
      throw new Error('Work assignment service timeout');
    }
    throw new Error(`Work assignment failed: ${error.message}`);
  }
}

module.exports = {
  uploadImage,
  analyzeImage,
  assignWork
};
