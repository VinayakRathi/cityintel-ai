import React, { useState } from 'react';
import axios from 'axios';

const ImageValidationUpload = ({ requiredClass = 'garbage', onValidationSuccess, onValidationFailure }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [error, setError] = useState(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or WEBP)');
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      return;
    }

    setSelectedFile(file);
    setError(null);
    setValidationResult(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const validateImage = async () => {
    if (!selectedFile) {
      setError('Please select an image first');
      return;
    }

    setLoading(true);
    setError(null);
    setValidationResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('required_class', requiredClass);

      const response = await axios.post(
        `${API_URL}/api/image-validation/validate`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          timeout: 30000
        }
      );

      const result = response.data;
      setValidationResult(result);

      if (result.success && result.data.accepted) {
        // Image validated successfully
        if (onValidationSuccess) {
          onValidationSuccess(selectedFile, result.data);
        }
      } else {
        // Image rejected
        if (onValidationFailure) {
          onValidationFailure(result.message);
        }
      }

    } catch (err) {
      const errorMessage = err.response?.data?.message || 
                          err.message || 
                          'Failed to validate image';
      setError(errorMessage);
      
      if (onValidationFailure) {
        onValidationFailure(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setPreview(null);
    setValidationResult(null);
    setError(null);
  };

  return (
    <div className="image-validation-upload">
      <div className="upload-container">
        <h3>Upload Image for Validation</h3>
        <p className="required-class">Required Object: <strong>{requiredClass}</strong></p>

        {/* File Input */}
        <div className="file-input-wrapper">
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileSelect}
            disabled={loading}
            id="image-upload"
            style={{ display: 'none' }}
          />
          <label htmlFor="image-upload" className="file-input-label">
            {selectedFile ? 'Change Image' : 'Select Image'}
          </label>
        </div>

        {/* Image Preview */}
        {preview && (
          <div className="image-preview">
            <img src={preview} alt="Preview" />
            <p className="file-name">{selectedFile.name}</p>
          </div>
        )}

        {/* Validation Button */}
        {selectedFile && !validationResult && (
          <button
            onClick={validateImage}
            disabled={loading}
            className="validate-button"
          >
            {loading ? 'Validating...' : 'Validate Image'}
          </button>
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="loading-indicator">
            <div className="spinner"></div>
            <p>Analyzing image with AI...</p>
          </div>
        )}

        {/* Validation Result */}
        {validationResult && (
          <div className={`validation-result ${validationResult.success ? 'success' : 'error'}`}>
            <div className="result-icon">
              {validationResult.success ? '✅' : '❌'}
            </div>
            <div className="result-content">
              <h4>{validationResult.success ? 'Image Accepted' : 'Image Rejected'}</h4>
              <p>{validationResult.message}</p>
              {validationResult.data?.confidence && (
                <p className="confidence">
                  Confidence: {(validationResult.data.confidence * 100).toFixed(1)}%
                </p>
              )}
            </div>
            <button onClick={clearSelection} className="clear-button">
              Upload Another Image
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            <p>{error}</p>
          </div>
        )}

        {/* Validation Guidelines */}
        <div className="validation-guidelines">
          <h4>Image Requirements:</h4>
          <ul>
            <li>✓ Clear, focused image (not blurry)</li>
            <li>✓ Minimum resolution: 300x300 pixels</li>
            <li>✓ Must contain visible {requiredClass}</li>
            <li>✓ File format: JPEG, PNG, or WEBP</li>
            <li>✓ Maximum file size: 10MB</li>
          </ul>
        </div>
      </div>

      <style jsx>{`
        .image-validation-upload {
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }

        .upload-container {
          background: white;
          border-radius: 8px;
          padding: 30px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        h3 {
          margin-top: 0;
          color: #333;
        }

        .required-class {
          color: #666;
          margin-bottom: 20px;
        }

        .file-input-wrapper {
          margin: 20px 0;
        }

        .file-input-label {
          display: inline-block;
          padding: 12px 24px;
          background: #007bff;
          color: white;
          border-radius: 4px;
          cursor: pointer;
          transition: background 0.3s;
        }

        .file-input-label:hover {
          background: #0056b3;
        }

        .image-preview {
          margin: 20px 0;
          text-align: center;
        }

        .image-preview img {
          max-width: 100%;
          max-height: 400px;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .file-name {
          margin-top: 10px;
          color: #666;
          font-size: 14px;
        }

        .validate-button {
          width: 100%;
          padding: 14px;
          background: #28a745;
          color: white;
          border: none;
          border-radius: 4px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.3s;
        }

        .validate-button:hover:not(:disabled) {
          background: #218838;
        }

        .validate-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .loading-indicator {
          text-align: center;
          padding: 20px;
        }

        .spinner {
          border: 4px solid #f3f3f3;
          border-top: 4px solid #007bff;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
          margin: 0 auto 10px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .validation-result {
          margin: 20px 0;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
        }

        .validation-result.success {
          background: #d4edda;
          border: 1px solid #c3e6cb;
        }

        .validation-result.error {
          background: #f8d7da;
          border: 1px solid #f5c6cb;
        }

        .result-icon {
          font-size: 48px;
          margin-bottom: 10px;
        }

        .result-content h4 {
          margin: 10px 0;
          color: #333;
        }

        .result-content p {
          color: #666;
          margin: 5px 0;
        }

        .confidence {
          font-weight: 600;
          color: #28a745;
        }

        .clear-button {
          margin-top: 15px;
          padding: 10px 20px;
          background: #6c757d;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          transition: background 0.3s;
        }

        .clear-button:hover {
          background: #5a6268;
        }

        .error-message {
          margin: 20px 0;
          padding: 15px;
          background: #f8d7da;
          border: 1px solid #f5c6cb;
          border-radius: 4px;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .error-icon {
          font-size: 24px;
        }

        .error-message p {
          margin: 0;
          color: #721c24;
        }

        .validation-guidelines {
          margin-top: 30px;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .validation-guidelines h4 {
          margin-top: 0;
          color: #333;
        }

        .validation-guidelines ul {
          list-style: none;
          padding: 0;
          margin: 10px 0 0 0;
        }

        .validation-guidelines li {
          padding: 5px 0;
          color: #666;
        }
      `}</style>
    </div>
  );
};

export default ImageValidationUpload;
