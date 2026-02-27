const fs = require('fs');
const path = require('path');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/**
 * Save base64 image to local storage
 * @param {string} base64Data - Base64 encoded image data
 * @returns {Promise<object>} - Returns object with url and filename
 */
async function saveBase64Image(base64Data) {
  try {
    // Extract base64 data and mime type
    const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    
    if (!matches || matches.length !== 3) {
      throw new Error('Invalid base64 string');
    }

    const mimeType = matches[1];
    const base64Image = matches[2];
    
    // Determine file extension
    const extension = mimeType.split('/')[1] || 'jpg';
    
    // Generate unique filename
    const filename = `evidence_${Date.now()}_${Math.random().toString(36).substring(7)}.${extension}`;
    const filepath = path.join(uploadsDir, filename);
    
    // Write file
    fs.writeFileSync(filepath, base64Image, 'base64');
    
    // Return URL and metadata
    return {
      url: `/uploads/${filename}`,
      filename: filename,
      uploadedAt: new Date()
    };
  } catch (error) {
    console.error('Error saving image:', error);
    throw error;
  }
}

/**
 * Delete image from local storage
 * @param {string} filename - Filename to delete
 */
function deleteImage(filename) {
  try {
    const filepath = path.join(uploadsDir, filename);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }
  } catch (error) {
    console.error('Error deleting image:', error);
  }
}

module.exports = {
  saveBase64Image,
  deleteImage
};
