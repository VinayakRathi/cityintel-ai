import { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;
const MAX_DESCRIPTION_LENGTH = 1000;

function AIComplaintInput({ onProcessed, showToast }) {
  const [originalDescription, setOriginalDescription] = useState('');
  const [processedData, setProcessedData] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [showComparison, setShowComparison] = useState(false);

  const handleProcess = async () => {
    if (!originalDescription.trim()) {
      showToast('Please enter a description first', 'warning');
      return;
    }

    if (originalDescription.trim().length < 10) {
      showToast('⚠️ Please enter at least 10 characters', 'warning');
      return;
    }

    setProcessing(true);

    try {
      const response = await axios.post(`${API_URL}/ai/process-complaint`, {
        description: originalDescription
      });

      const data = response.data;
      setProcessedData(data);
      setShowComparison(true);

      // Notify parent component
      onProcessed({
        originalDescription: data.originalDescription,
        processedDescription: data.processedDescription,
        languageDetected: data.languageDetected,
        containsProfanity: data.containsProfanity,
        wasTranslated: data.wasTranslated,
        grammarCorrected: data.grammarCorrected
      });

      // Show success message with details
      let message = '✨ Description processed successfully!';
      if (data.wasTranslated) {
        message += ' (Translated from ' + data.languageDetected.toUpperCase() + ')';
      }
      if (data.containsProfanity) {
        message += ' (Inappropriate language removed)';
      }
      showToast(message, 'success');

    } catch (error) {
      console.error('Error processing complaint:', error);
      showToast('AI processing failed. Using original text.', 'error');
      
      // Fallback: Use original description
      onProcessed({
        originalDescription: originalDescription,
        processedDescription: originalDescription,
        languageDetected: 'en',
        containsProfanity: false,
        wasTranslated: false,
        grammarCorrected: false
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setProcessedData(null);
    setShowComparison(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold text-gray-300 mb-2">
          What's the problem? <span className="text-red-400">*</span>
        </label>
        <textarea
          value={originalDescription}
          onChange={(e) => {
            if (e.target.value.length <= MAX_DESCRIPTION_LENGTH) {
              setOriginalDescription(e.target.value);
              setProcessedData(null);
              setShowComparison(false);
            }
          }}
          placeholder="Describe the issue in your own words (English or Hindi)..."
          rows="6"
          className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition resize-none"
        />
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-gray-400">
            {originalDescription.length}/{MAX_DESCRIPTION_LENGTH} characters
            {originalDescription.trim().length > 0 && originalDescription.trim().length < 10 && (
              <span className="text-yellow-400 ml-2">• Need at least 10 characters</span>
            )}
          </span>
          <div className="relative group">
            <button
              onClick={handleProcess}
              disabled={processing || !originalDescription.trim() || originalDescription.trim().length < 10}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-semibold shadow-lg shadow-purple-500/40 hover:scale-105 transform"
              title="AI processes your complaint: translates Hindi, corrects grammar, removes profanity, and formats professionally"
            >
              {processing ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Process with AI ✨
                </>
              )}
            </button>
            {/* Tooltip */}
            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-72 z-50">
              <div className="bg-gray-900 text-white text-xs rounded-lg p-3 shadow-xl border border-gray-700">
                <p className="font-semibold mb-1">✨ AI Smart Processor</p>
                <ul className="text-gray-300 space-y-1">
                  <li>• Detects Hindi/English automatically</li>
                  <li>• Translates Hindi to English</li>
                  <li>• Corrects grammar & spelling</li>
                  <li>• Removes inappropriate language</li>
                  <li>• Formats professionally for officials</li>
                </ul>
                <div className="absolute top-full right-4 -mt-1">
                  <div className="border-8 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showComparison && processedData && (
        <div className="bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 border-2 border-cyan-400/20 rounded-xl p-4 backdrop-blur-md animate-fade-in">
          <div className="flex items-start gap-3 mb-3">
            <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/40">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <p className="font-bold text-cyan-100">✨ AI Processed Description</p>
                <button
                  onClick={handleReset}
                  className="text-xs text-gray-400 hover:text-white transition flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reset
                </button>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed mb-3">{processedData.processedDescription}</p>
              
              {/* Processing Details */}
              <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-cyan-400/20">
                <div className="flex items-center gap-2 text-xs">
                  <span className={processedData.wasTranslated ? 'text-green-400' : 'text-gray-400'}>
                    {processedData.wasTranslated ? '✓' : '○'}
                  </span>
                  <span className="text-gray-300">
                    {processedData.wasTranslated 
                      ? `Translated from ${processedData.languageDetected.toUpperCase()}`
                      : 'No translation needed'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={processedData.grammarCorrected ? 'text-green-400' : 'text-gray-400'}>
                    {processedData.grammarCorrected ? '✓' : '○'}
                  </span>
                  <span className="text-gray-300">
                    {processedData.grammarCorrected ? 'Grammar corrected' : 'Grammar OK'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className={processedData.profanityRemoved ? 'text-yellow-400' : 'text-green-400'}>
                    {processedData.profanityRemoved ? '⚠' : '✓'}
                  </span>
                  <span className="text-gray-300">
                    {processedData.profanityRemoved ? 'Profanity removed' : 'Language appropriate'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-cyan-400">✓</span>
                  <span className="text-gray-300">
                    Professionally formatted
                  </span>
                </div>
              </div>

              {/* Confidence Score */}
              <div className="mt-3 pt-3 border-t border-cyan-400/20">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-300">AI Confidence:</span>
                  <span className="text-cyan-100 font-semibold">{Math.round(processedData.confidence * 100)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2 mt-1">
                  <div 
                    className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${processedData.confidence * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AIComplaintInput;
