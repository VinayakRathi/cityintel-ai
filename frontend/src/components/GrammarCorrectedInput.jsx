import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { debounce } from 'lodash';

const GrammarCorrectedInput = ({ 
  value, 
  onChange, 
  placeholder = "Describe your complaint...",
  minLength = 10,
  showPreview = true,
  autoCorrect = true
}) => {
  const [originalText, setOriginalText] = useState(value || '');
  const [correctedText, setCorrectedText] = useState('');
  const [corrections, setCorrections] = useState([]);
  const [isChecking, setIsChecking] = useState(false);
  const [showCorrected, setShowCorrected] = useState(false);
  const [confidence, setConfidence] = useState(1.0);

  // Debounced grammar check function
  const checkGrammar = useCallback(
    debounce(async (text) => {
      if (!text || text.trim().length < minLength) {
        setCorrectedText('');
        setCorrections([]);
        return;
      }

      setIsChecking(true);
      try {
        const response = await axios.post('/api/grammar/correct', {
          text: text.trim(),
          preserve_intent: true
        });

        if (response.data.success) {
          const { corrected, corrections: correctionList, confidence: conf } = response.data.data;
          setCorrectedText(corrected);
          setCorrections(correctionList || []);
          setConfidence(conf || 1.0);
          
          // Show preview if there are corrections
          if (corrected !== text.trim() && correctionList.length > 0) {
            setShowCorrected(true);
          }
        }
      } catch (error) {
        console.error('Grammar check failed:', error);
        setCorrectedText('');
        setCorrections([]);
      } finally {
        setIsChecking(false);
      }
    }, 1000),
    [minLength]
  );

  // Check grammar when text changes
  useEffect(() => {
    if (autoCorrect && originalText) {
      checkGrammar(originalText);
    }
  }, [originalText, autoCorrect, checkGrammar]);

  const handleTextChange = (e) => {
    const newText = e.target.value;
    setOriginalText(newText);
    onChange(newText);
    setShowCorrected(false);
  };

  const applyCorrectedText = () => {
    if (correctedText) {
      setOriginalText(correctedText);
      onChange(correctedText);
      setShowCorrected(false);
      setCorrections([]);
    }
  };

  const dismissCorrection = () => {
    setShowCorrected(false);
  };

  return (
    <div className="grammar-corrected-input">
      <div className="input-wrapper">
        <textarea
          value={originalText}
          onChange={handleTextChange}
          placeholder={placeholder}
          className="form-control complaint-textarea"
          rows="5"
          style={{
            borderColor: showCorrected && corrections.length > 0 ? '#ffc107' : '#ced4da'
          }}
        />
        
        {isChecking && (
          <div className="checking-indicator">
            <span className="spinner-border spinner-border-sm me-2" />
            Checking grammar...
          </div>
        )}
      </div>

      {showPreview && showCorrected && correctedText && correctedText !== originalText && (
        <div className="correction-preview mt-3">
          <div className="card border-warning">
            <div className="card-header bg-warning bg-opacity-10 d-flex justify-content-between align-items-center">
              <div>
                <i className="bi bi-magic me-2"></i>
                <strong>Suggested Correction</strong>
                <span className="badge bg-info ms-2">
                  {corrections.length} {corrections.length === 1 ? 'change' : 'changes'}
                </span>
                <span className="badge bg-success ms-2">
                  {Math.round(confidence * 100)}% confidence
                </span>
              </div>
              <button 
                type="button"
                className="btn-close btn-sm"
                onClick={dismissCorrection}
                aria-label="Dismiss"
              />
            </div>
            <div className="card-body">
              <div className="corrected-text-preview mb-3 p-3 bg-light rounded">
                {correctedText}
              </div>
              
              {corrections.length > 0 && (
                <div className="corrections-list mb-3">
                  <small className="text-muted d-block mb-2">Changes made:</small>
                  <ul className="list-unstyled mb-0">
                    {corrections.slice(0, 5).map((correction, index) => (
                      <li key={index} className="mb-1">
                        <small>
                          <span className="badge bg-secondary me-2">{correction.type}</span>
                          <span className="text-decoration-line-through text-danger">
                            {correction.original}
                          </span>
                          {' → '}
                          <span className="text-success fw-bold">
                            {correction.corrected || correction.suggestion}
                          </span>
                        </small>
                      </li>
                    ))}
                    {corrections.length > 5 && (
                      <li>
                        <small className="text-muted">
                          ...and {corrections.length - 5} more
                        </small>
                      </li>
                    )}
                  </ul>
                </div>
              )}
              
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-warning btn-sm"
                  onClick={applyCorrectedText}
                >
                  <i className="bi bi-check-circle me-1"></i>
                  Apply Correction
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={dismissCorrection}
                >
                  Keep Original
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .grammar-corrected-input {
          position: relative;
        }

        .input-wrapper {
          position: relative;
        }

        .complaint-textarea {
          width: 100%;
          resize: vertical;
          min-height: 120px;
        }

        .checking-indicator {
          position: absolute;
          top: 10px;
          right: 10px;
          background: white;
          padding: 5px 10px;
          border-radius: 4px;
          font-size: 0.85rem;
          color: #6c757d;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .correction-preview {
          animation: slideDown 0.3s ease-out;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .corrected-text-preview {
          font-size: 0.95rem;
          line-height: 1.6;
          border-left: 3px solid #28a745;
        }

        .corrections-list ul {
          max-height: 150px;
          overflow-y: auto;
        }
      `}</style>
    </div>
  );
};

export default GrammarCorrectedInput;
