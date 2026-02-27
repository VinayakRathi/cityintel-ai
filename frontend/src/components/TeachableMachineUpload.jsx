/**
 * Teachable Machine Image Upload Component
 * Validates civic issue images using custom Teachable Machine model
 * Integrates seamlessly with existing ReportCityIssue form
 */
import React, { useState } from 'react';
import axios from 'axios';
import imageCompression from 'browser-image-compression';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

const TeachableMachineUpload = ({ 
  issueType, 
  onValidationSuccess, 
  onValidationFailure,
  maxImages = 5,
  maxSizeKB = 100
}) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [validating, setValidating] = useState(false);
  const [validationResults, setValidationResults] = useState([]);
  const [error, setError] = useState(null);

  // Issue type to class mapping for Teachable Machine
  const ISSUE_TYPE_MAPPING = {
    'pothole': 'pothole',
    'garbage': 'garbage',
    'water_leakage': 'water_leakage',
    'water': 'water_leakage',
    'drainage': 'drainage',
    'streetlight': 'streetlight',
    'road_damage': 'road_damage',
    'road': 'road_damage'
  };

  const handleFileSelect = async (event) => {
    const files = Array.from(event.target.files);
    
    if (selectedFiles.length + files.length > maxImages) {
      setError(`Maximum ${maxImages} images allowed`);
      return;
    }

    setError(null);
    const newFiles = [];
    const newPreviews = [];

    for (const file of files) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setError(`${file.name} is not an image file`);
        continue;
      }

      try {
        // Compress image
        const options = {
          maxSizeMB: maxSizeKB / 1024,
          maxWidthOrHeight: 1920,
          useWebWorker: true
        };

        const compressedFile = await imageCompression(file, options);
        
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          newPreviews.push({
            url: reader.result,
            name: file.name,
            size: (compressedFile.size / 1024).toFixed(2),
            validated: false
          });
          
          if (newPreviews.length === files.length) {
            setPreviews(prev => [...prev, ...newPreviews]);
          }
        };
        reader.readAsDataURL(compressedFile);
        
        newFiles.push(compressedFile);
      } catch (err) {
        console.error('Error compressing image:', err);
        setError(`Failed to process ${file.name}`);
      }
    }

    setSelectedFiles(prev => [...prev, ...newFiles]);
  };

  const validateImages = async () => {
    if (selectedFiles.length === 0) {
      setError('Please select at least one image');
      return;
    }

    if (!issueType) {
      setError('Please select a problem type first');
      return;
    }

    setValidating(true);
    setError(null);
    const results = [];

    try {
      // Get required class for this issue type
      const requiredClass = ISSUE_TYPE_MAPPING[issueType.toLowerCase()] || issueType;

      console.log(`[TM Validation] Validating ${selectedFiles.length} images for: ${requiredClass}`);

      // Validate each image
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        
        try {
          const formData = new FormData();
          formData.append('image', file);
          formData.append('required_class', requiredClass);

          const response = await axios.post(
            `${API_URL}/tm-validation/validate`,
            formData,
            {
              headers: { 'Content-Type': 'multipart/form-data' },
              timeout: 30000
            }
          );

          const result = response.data.data;
          
          results.push({
            index: i,
            fileName: file.name,
            accepted: result.accepted,
            confidence: result.confidence,
            predictedClass: result.predictedClass,
            requiredClass: result.requiredClass,
            message: result.message,
            allPredictions: result.allPredictions
          });

          // Update preview with validation status
          setPreviews(prev => prev.map((p, idx) => 
            idx === i ? { ...p, validated: true, accepted: result.accepted, confidence: result.confidence } : p
          ));

        } catch (err) {
          console.error(`[TM Validation] Error validating image ${i}:`, err);
          
          results.push({
            index: i,
            fileName: file.name,
            accepted: false,
            error: err.response?.data?.message || err.message || 'Validation failed'
          });

          setPreviews(prev => prev.map((p, idx) => 
            idx === i ? { ...p, validated: true, accepted: false, error: true } : p
          ));
        }
      }

      setValidationResults(results);

      // Check if all images passed validation
      const allPassed = results.every(r => r.accepted);
      const passedCount = results.filter(r => r.accepted).length;

      if (allPassed) {
        console.log(`[TM Validation] ✓ All ${results.length} images validated successfully`);
        if (onValidationSuccess) {
          onValidationSuccess(selectedFiles, results);
        }
      } else {
        const failedImages = results.filter(r => !r.accepted).map(r => r.fileName).join(', ');
        const errorMsg = `${passedCount}/${results.length} images validated. Failed: ${failedImages}`;
        setError(errorMsg);
        
        if (onValidationFailure) {
          onValidationFailure(errorMsg, results);
        }
      }

    } catch (err) {
      console.error('[TM Validation] Unexpected error:', err);
      setError('Validation service error. Please try again.');
      
      if (onValidationFailure) {
        onValidationFailure('Validation service error');
      }
    } finally {
      setValidating(false);
    }
  };

  const removeImage = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
    setValidationResults(prev => prev.filter((_, i) => i !== index));
  };

  const clearAll = () => {
    setSelectedFiles([]);
    setPreviews([]);
    setValidationResults([]);
    setError(null);
  };

  return (
    <div className="tm-upload-container">
      <div className="upload-section">
        <h3>Upload Evidence Images</h3>
        <p className="info-text">
          Selected Problem: <strong>{issueType || 'Not selected'}</strong>
        </p>

        {/* File Input */}
        <div className="file-input-wrapper">
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            onChange={handleFileSelect}
            disabled={validating || selectedFiles.length >= maxImages}
            id="tm-image-upload"
            style={{ display: 'none' }}
          />
          <label 
            htmlFor="tm-image-upload" 
            className={`file-input-label ${(validating || selectedFiles.length >= maxImages) ? 'disabled' : ''}`}
          >
            📷 Select Images ({selectedFiles.length}/{maxImages})
          </label>
        </div>

        {/* Image Previews */}
        {previews.length > 0 && (
          <div className="previews-grid">
            {previews.map((preview, index) => (
              <div key={index} className="preview-card">
                <img src={preview.url} alt={`Preview ${index + 1}`} />
                <div className="preview-info">
                  <p className="file-name">{preview.name}</p>
                  <p className="file-size">{preview.size} KB</p>
                  
                  {preview.validated && (
                    <div className={`validation-badge ${preview.accepted ? 'success' : 'error'}`}>
                      {preview.accepted ? (
                        <>
                          ✓ Validated ({(preview.confidence * 100).toFixed(0)}%)
                        </>
                      ) : (
                        <>
                          ✗ Rejected
                        </>
                      )}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => removeImage(index)} 
                  className="remove-btn"
                  disabled={validating}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Validation Button */}
        {selectedFiles.length > 0 && validationResults.length === 0 && (
          <button
            onClick={validateImages}
            disabled={validating || !issueType}
            className="validate-btn"
          >
            {validating ? '🔄 Validating with AI...' : '✓ Validate Images'}
          </button>
        )}

        {/* Loading Indicator */}
        {validating && (
          <div className="loading-indicator">
            <div className="spinner"></div>
            <p>Analyzing images with Teachable Machine AI...</p>
            <p className="loading-subtext">This may take a few seconds per image</p>
          </div>
        )}

        {/* Validation Results Summary */}
        {validationResults.length > 0 && (
          <div className="results-summary">
            <h4>Validation Results</h4>
            {validationResults.map((result, index) => (
              <div key={index} className={`result-item ${result.accepted ? 'success' : 'error'}`}>
                <span className="result-icon">{result.accepted ? '✓' : '✗'}</span>
                <div className="result-details">
                  <p className="result-file">{result.fileName}</p>
                  <p className="result-message">{result.message || result.error}</p>
                  {result.confidence && (
                    <p className="result-confidence">
                      Confidence: {(result.confidence * 100).toFixed(1)}%
                    </p>
                  )}
                </div>
              </div>
            ))}
            
            <button onClick={clearAll} className="clear-btn">
              Upload Different Images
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

        {/* Guidelines */}
        <div className="guidelines">
          <h4>📋 Image Requirements:</h4>
          <ul>
            <li>✓ Clear, focused images (not blurry)</li>
            <li>✓ Image must match selected problem type</li>
            <li>✓ Minimum 80% confidence required</li>
            <li>✓ Formats: JPEG, PNG, WEBP</li>
            <li>✓ Max size: {maxSizeKB}KB per image</li>
          </ul>
        </div>
      </div>

      <style jsx>{`
        .tm-upload-container {
          width: 100%;
          max-width: 800px;
          margin: 0 auto;
        }

        .upload-section {
          background: white;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        h3 {
          margin: 0 0 8px 0;
          color: #333;
          font-size: 20px;
        }

        .info-text {
          color: #666;
          margin-bottom: 20px;
          font-size: 14px;
        }

        .file-input-wrapper {
          margin: 20px 0;
        }

        .file-input-label {
          display: inline-block;
          padding: 12px 24px;
          background: #007bff;
          color: white;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s;
          font-weight: 500;
        }

        .file-input-label:hover:not(.disabled) {
          background: #0056b3;
          transform: translateY(-1px);
        }

        .file-input-label.disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .previews-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 16px;
          margin: 20px 0;
        }

        .preview-card {
          position: relative;
          border: 2px solid #e0e0e0;
          border-radius: 8px;
          overflow: hidden;
          background: #f9f9f9;
        }

        .preview-card img {
          width: 100%;
          height: 150px;
          object-fit: cover;
        }

        .preview-info {
          padding: 8px;
        }

        .file-name {
          font-size: 12px;
          color: #333;
          margin: 0 0 4px 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .file-size {
          font-size: 11px;
          color: #666;
          margin: 0;
        }

        .validation-badge {
          margin-top: 8px;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          text-align: center;
        }

        .validation-badge.success {
          background: #d4edda;
          color: #155724;
        }

        .validation-badge.error {
          background: #f8d7da;
          color: #721c24;
        }

        .remove-btn {
          position: absolute;
          top: 8px;
          right: 8px;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: rgba(255, 0, 0, 0.8);
          color: white;
          border: none;
          cursor: pointer;
          font-size: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }

        .remove-btn:hover:not(:disabled) {
          background: rgba(255, 0, 0, 1);
          transform: scale(1.1);
        }

        .remove-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .validate-btn {
          width: 100%;
          padding: 14px;
          background: #28a745;
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          margin: 20px 0;
        }

        .validate-btn:hover:not(:disabled) {
          background: #218838;
          transform: translateY(-1px);
        }

        .validate-btn:disabled {
          background: #ccc;
          cursor: not-allowed;
          transform: none;
        }

        .loading-indicator {
          text-align: center;
          padding: 30px;
          background: #f8f9fa;
          border-radius: 8px;
          margin: 20px 0;
        }

        .spinner {
          border: 4px solid #f3f3f3;
          border-top: 4px solid #007bff;
          border-radius: 50%;
          width: 50px;
          height: 50px;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .loading-subtext {
          font-size: 13px;
          color: #666;
          margin-top: 8px;
        }

        .results-summary {
          margin: 20px 0;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .results-summary h4 {
          margin: 0 0 16px 0;
          color: #333;
        }

        .result-item {
          display: flex;
          gap: 12px;
          padding: 12px;
          margin-bottom: 12px;
          border-radius: 6px;
          align-items: flex-start;
        }

        .result-item.success {
          background: #d4edda;
          border-left: 4px solid #28a745;
        }

        .result-item.error {
          background: #f8d7da;
          border-left: 4px solid #dc3545;
        }

        .result-icon {
          font-size: 20px;
          flex-shrink: 0;
        }

        .result-details {
          flex: 1;
        }

        .result-file {
          font-weight: 600;
          margin: 0 0 4px 0;
          font-size: 14px;
        }

        .result-message {
          margin: 0 0 4px 0;
          font-size: 13px;
          color: #555;
        }

        .result-confidence {
          margin: 0;
          font-size: 12px;
          color: #28a745;
          font-weight: 600;
        }

        .clear-btn {
          width: 100%;
          padding: 10px;
          background: #6c757d;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          margin-top: 12px;
          transition: background 0.3s;
        }

        .clear-btn:hover {
          background: #5a6268;
        }

        .error-message {
          margin: 20px 0;
          padding: 16px;
          background: #f8d7da;
          border: 1px solid #f5c6cb;
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .error-icon {
          font-size: 24px;
          flex-shrink: 0;
        }

        .error-message p {
          margin: 0;
          color: #721c24;
          font-size: 14px;
        }

        .guidelines {
          margin-top: 24px;
          padding: 16px;
          background: #e7f3ff;
          border-radius: 8px;
          border-left: 4px solid #007bff;
        }

        .guidelines h4 {
          margin: 0 0 12px 0;
          color: #333;
          font-size: 15px;
        }

        .guidelines ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .guidelines li {
          padding: 4px 0;
          color: #555;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
};

export default TeachableMachineUpload;
