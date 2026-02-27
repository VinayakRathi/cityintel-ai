import React, { useState } from 'react';
import axios from 'axios';

const StrictComplaintInput = ({ onComplaintCleaned }) => {
  const [inputText, setInputText] = useState('');
  const [cleanedText, setCleanedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const processComplaint = async () => {
    if (!inputText.trim()) {
      setError('Please enter a complaint');
      return;
    }

    setIsProcessing(true);
    setError('');
    setCleanedText('');

    try {
      const response = await axios.post('/api/strict-complaint-processor/process', {
        text: inputText
      });

      if (response.data.success) {
        const cleaned = response.data.cleaned;
        setCleanedText(cleaned);
        
        // Notify parent component if callback provided
        if (onComplaintCleaned) {
          onComplaintCleaned(cleaned);
        }
      } else {
        setError(response.data.error || 'Processing failed');
      }
    } catch (err) {
      console.error('Processing error:', err);
      setError(
        err.response?.data?.error || 
        'Failed to process complaint. Please ensure the service is running.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      processComplaint();
    }
  };

  const clearAll = () => {
    setInputText('');
    setCleanedText('');
    setError('');
  };

  const useCleanedText = () => {
    setInputText(cleanedText);
    setCleanedText('');
  };

  return (
    <div className="strict-complaint-input">
      <style>{`
        .strict-complaint-input {
          max-width: 800px;
          margin: 20px auto;
          padding: 20px;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .strict-header {
          margin-bottom: 20px;
        }

        .strict-header h3 {
          margin: 0 0 8px 0;
          color: #2c3e50;
          font-size: 20px;
        }

        .strict-header p {
          margin: 0;
          color: #7f8c8d;
          font-size: 14px;
        }

        .input-section {
          margin-bottom: 20px;
        }

        .input-label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          color: #34495e;
          font-size: 14px;
        }

        .complaint-textarea {
          width: 100%;
          min-height: 120px;
          padding: 12px;
          border: 2px solid #e0e0e0;
          border-radius: 6px;
          font-size: 15px;
          font-family: inherit;
          resize: vertical;
          transition: border-color 0.3s;
        }

        .complaint-textarea:focus {
          outline: none;
          border-color: #3498db;
        }

        .char-count {
          text-align: right;
          font-size: 12px;
          color: #95a5a6;
          margin-top: 4px;
        }

        .button-group {
          display: flex;
          gap: 10px;
          margin-bottom: 20px;
        }

        .btn {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .btn-primary {
          background: #3498db;
          color: white;
        }

        .btn-primary:hover:not(:disabled) {
          background: #2980b9;
        }

        .btn-secondary {
          background: #95a5a6;
          color: white;
        }

        .btn-secondary:hover:not(:disabled) {
          background: #7f8c8d;
        }

        .btn-success {
          background: #27ae60;
          color: white;
        }

        .btn-success:hover {
          background: #229954;
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .error-message {
          padding: 12px;
          background: #fee;
          border: 1px solid #fcc;
          border-radius: 6px;
          color: #c33;
          margin-bottom: 20px;
          font-size: 14px;
        }

        .output-section {
          background: #f8f9fa;
          border: 2px solid #27ae60;
          border-radius: 6px;
          padding: 16px;
          margin-bottom: 20px;
        }

        .output-label {
          font-weight: 600;
          color: #27ae60;
          margin-bottom: 8px;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .output-text {
          background: white;
          padding: 12px;
          border-radius: 4px;
          font-size: 15px;
          line-height: 1.6;
          color: #2c3e50;
          min-height: 60px;
        }

        .rules-info {
          background: #e8f4f8;
          border-left: 4px solid #3498db;
          padding: 12px;
          margin-top: 20px;
          font-size: 13px;
          color: #34495e;
        }

        .rules-info strong {
          display: block;
          margin-bottom: 8px;
          color: #2c3e50;
        }

        .rules-info ul {
          margin: 8px 0 0 20px;
          padding: 0;
        }

        .rules-info li {
          margin: 4px 0;
        }

        .hint {
          font-size: 12px;
          color: #7f8c8d;
          margin-top: 8px;
        }
      `}</style>

      <div className="strict-header">
        <h3>🏛️ Municipal Complaint Processor</h3>
        <p>Enter your complaint in any language. It will be cleaned and standardized for official records.</p>
      </div>

      <div className="input-section">
        <label className="input-label">
          Your Complaint (any language, any format)
        </label>
        <textarea
          className="complaint-textarea"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Example: lekage of waer pipelean on main road&#10;या&#10;मुख्य सड़क पर पानी का पाइप लीक हो रहा है"
          disabled={isProcessing}
        />
        <div className="char-count">
          {inputText.length} characters
        </div>
        <div className="hint">
          💡 Tip: Press Ctrl+Enter to process quickly
        </div>
      </div>

      <div className="button-group">
        <button
          className="btn btn-primary"
          onClick={processComplaint}
          disabled={isProcessing || !inputText.trim()}
        >
          {isProcessing ? (
            <>
              <div className="spinner" />
              Processing...
            </>
          ) : (
            <>
              ✨ Clean & Standardize
            </>
          )}
        </button>
        <button
          className="btn btn-secondary"
          onClick={clearAll}
          disabled={isProcessing}
        >
          🗑️ Clear
        </button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {cleanedText && (
        <div className="output-section">
          <div className="output-label">
            ✅ Cleaned & Standardized Complaint
          </div>
          <div className="output-text">
            {cleanedText}
          </div>
          <div className="button-group" style={{ marginTop: '12px', marginBottom: 0 }}>
            <button
              className="btn btn-success"
              onClick={useCleanedText}
            >
              ✓ Use This Text
            </button>
          </div>
        </div>
      )}

      <div className="rules-info">
        <strong>✓ Automatic Processing Rules:</strong>
        <ul>
          <li>Detects and translates Hindi/regional languages to English</li>
          <li>Corrects 100% of spelling and grammar mistakes</li>
          <li>Adds missing articles (the, a, an)</li>
          <li>Converts informal language to formal municipal terminology</li>
          <li>Removes profanity and inappropriate content</li>
          <li>Formats for official municipal records</li>
        </ul>
      </div>
    </div>
  );
};

export default StrictComplaintInput;
