import { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

const EvidenceUpload = ({ onFilesChange, onImageClassification }) => {
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [previews, setPreviews] = useState([]);
  const [classifying, setClassifying] = useState(false);
  const [classificationResult, setClassificationResult] = useState(null);

  const handleFiles = async (newFiles) => {
    const fileArray = Array.from(newFiles);
    const validFiles = fileArray.filter(file => 
      ['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)
    );

    if (validFiles.length !== fileArray.length) {
      alert('Only JPG, JPEG, and PNG files are allowed');
    }

    // Create preview URLs
    const newPreviews = validFiles.map(file => ({
      file,
      url: URL.createObjectURL(file),
      name: file.name,
      size: (file.size / 1024).toFixed(2) // KB
    }));

    const updatedFiles = [...files, ...validFiles];
    const updatedPreviews = [...previews, ...newPreviews];

    setFiles(updatedFiles);
    setPreviews(updatedPreviews);
    onFilesChange(updatedFiles);

    // Classify the first image if onImageClassification callback is provided
    if (validFiles.length > 0 && onImageClassification) {
      classifyImage(validFiles[0]);
    }
  };

  const classifyImage = async (file) => {
    setClassifying(true);
    setClassificationResult(null);

    try {
      // Convert image to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Image = reader.result;
          
          // Call AI classification endpoint
          const response = await axios.post(`${API_URL}/ai/classify-image`, {
            imageBase64: base64Image
          });

          const result = response.data;
          setClassificationResult(result);
          
          // Pass result to parent component
          if (onImageClassification) {
            onImageClassification(result);
          }
        } catch (error) {
          console.error('Image classification failed:', error);
          setClassificationResult(null);
        } finally {
          setClassifying(false);
        }
      };
      
      reader.onerror = () => {
        console.error('Failed to read image file');
        setClassifying(false);
      };
      
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Image classification error:', error);
      setClassifying(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const removeFile = (index) => {
    const newFiles = files.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    
    // Revoke URL to free memory
    URL.revokeObjectURL(previews[index].url);
    
    setFiles(newFiles);
    setPreviews(newPreviews);
    onFilesChange(newFiles);
  };

  return (
    <div className="space-y-4">
      {/* AI Classification Result */}
      {classifying && (
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-200 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <svg className="animate-spin h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <div>
              <p className="font-bold text-purple-900">🤖 AI Analyzing Image...</p>
              <p className="text-sm text-purple-700">Detecting problem type and department</p>
            </div>
          </div>
        </div>
      )}

      {classificationResult && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <p className="font-bold text-green-900">🤖 AI Image Classification</p>
                <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs font-bold rounded">
                  {classificationResult.confidence}% Confidence
                </span>
              </div>
              <div className="space-y-2">
                <div className="bg-white rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Detected Issue</p>
                  <p className="text-sm font-semibold text-gray-900">{classificationResult.title}</p>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Department</p>
                  <p className="text-sm font-semibold text-gray-900 capitalize">{classificationResult.department}</p>
                </div>
                {classificationResult.aiDescription && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">AI Analysis</p>
                    <p className="text-xs text-gray-700 leading-relaxed">{classificationResult.aiDescription}</p>
                  </div>
                )}
                <p className="text-xs text-green-700 mt-2">{classificationResult.reason}</p>
              </div>
              <p className="text-xs text-green-600 mt-3 italic">
                ✨ Form fields have been auto-filled. You can modify them if needed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all ${
          dragActive 
            ? 'border-indigo-500 bg-indigo-50' 
            : 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          accept="image/jpeg,image/jpg,image/png"
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        
        <div className="pointer-events-none">
          <div className="mx-auto w-16 h-16 mb-4 text-indigo-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Upload Evidence Photos
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Drag and drop your images here, or click to browse
          </p>
          <p className="text-xs text-gray-500">
            Supports: JPG, JPEG, PNG (Max 5MB per file)
          </p>
        </div>
      </div>

      {/* Preview Grid */}
      {previews.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Uploaded Photos ({previews.length})
          </h4>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {previews.map((preview, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200">
                  <img
                    src={preview.url}
                    alt={preview.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Overlay with file info */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-all rounded-lg flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
                
                {/* File name */}
                <div className="mt-2">
                  <p className="text-xs text-gray-600 truncate" title={preview.name}>
                    {preview.name}
                  </p>
                  <p className="text-xs text-gray-500">{preview.size} KB</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <h4 className="text-sm font-semibold text-blue-900 mb-1">Photo Tips & AI Classification</h4>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Take clear photos showing the problem clearly</li>
              <li>• Include surrounding area for context</li>
              <li>• Multiple angles help identify the issue faster</li>
              <li>• 🤖 AI will automatically detect the problem type and suggest department</li>
              <li>• You can always modify AI suggestions manually</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EvidenceUpload;
