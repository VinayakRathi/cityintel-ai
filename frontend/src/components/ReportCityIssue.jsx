import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import imageCompression from 'browser-image-compression';
import { useNotifications } from '../context/NotificationContext';

const API_URL = process.env.REACT_APP_API_URL;
const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE_KB = 100;
const MAX_DESCRIPTION_LENGTH = 1000;

function ReportCityIssue() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const { showToast } = useNotifications();
  
  // Validate user session on mount
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    
    if (!storedUser.id || !token) {
      console.warn('⚠️ Invalid user session detected. Forcing re-login...');
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      navigate('/login');
    }

    // Fetch all wards for manual selection fallback
    fetchAllWards();
  }, [navigate]);

  // Fetch all wards
  const fetchAllWards = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/wards`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setAllWards(response.data.wards);
      }
    } catch (error) {
      console.error('Error fetching wards:', error);
    }
  };
  
  // Step management
  const [currentStep, setCurrentStep] = useState(1);
  
  // Form data
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [location, setLocation] = useState({ latitude: '', longitude: '' });
  const [address, setAddress] = useState('');
  const [wardNumber, setWardNumber] = useState('');
  const [wardName, setWardName] = useState('');
  const [wardId, setWardId] = useState('');
  const [locationSource, setLocationSource] = useState('manual');
  const [allWards, setAllWards] = useState([]);
  const [manualWardSelection, setManualWardSelection] = useState(false);
  
  // Loading states
  const [uploadingImages, setUploadingImages] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [detectingWard, setDetectingWard] = useState(false);
  const [geocodingAddress, setGeocodingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Messages
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  // Step 2: Handle Image Upload with Compression and YOLOv8 Validation
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    if (images.length + files.length > MAX_IMAGES) {
      showMessage('error', `Maximum ${MAX_IMAGES} images allowed`);
      showToast(`Maximum ${MAX_IMAGES} images allowed`, 'warning');
      return;
    }

    setUploadingImages(true);

    try {
      for (const file of files) {
        // Validate file type
        if (!file.type.startsWith('image/')) {
          showMessage('error', `${file.name} is not an image file`);
          showToast(`${file.name} is not an image file`, 'error');
          continue;
        }

        // Compress image
        const options = {
          maxSizeMB: MAX_IMAGE_SIZE_KB / 1024,
          maxWidthOrHeight: 1920,
          useWebWorker: true
        };

        const compressedFile = await imageCompression(file, options);
        
        // Check if still too large
        if (compressedFile.size > MAX_IMAGE_SIZE_KB * 1024) {
          showMessage('error', `${file.name} is too large even after compression`);
          showToast(`${file.name} is too large`, 'error');
          continue;
        }

        // NEW: Validate with YOLOv8 AI Service
        try {
          // Determine required object class based on description
          const requiredClass = detectRequiredClass(description);
          
          if (requiredClass) {
            const formData = new FormData();
            formData.append('image', compressedFile);
            formData.append('required_class', requiredClass);

            const validationResponse = await axios.post(
              `${API_URL}/smart-validation/validate`,
              formData,
              {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 30000
              }
            );

            if (!validationResponse.data.success || !validationResponse.data.data?.accepted) {
              const errorMsg = validationResponse.data.message || 
                             `Image does not match the reported issue. Expected: ${requiredClass}`;
              showMessage('error', `⚠️ ${errorMsg}`);
              showToast(`❌ Image validation failed: ${errorMsg}`, 'error');
              continue;
            }

            // Image validated successfully
            const confidence = validationResponse.data.data.confidence;
            showToast(`✅ Image validated: ${requiredClass} detected (${(confidence * 100).toFixed(0)}% confidence)`, 'success');
          }
        } catch (validationError) {
          console.error('YOLOv8 validation error:', validationError);
          // If AI service is down, silently fallback to manual review
          if (validationError.code === 'ECONNREFUSED' || validationError.response?.status === 503) {
            // Silent fallback - no notification shown to user
            console.log('AI validation service unavailable - image will be manually reviewed');
          } else {
            showMessage('error', 'Image validation failed. Please ensure the image matches your description.');
            showToast('❌ Image validation failed - please upload a relevant image', 'error');
            continue;
          }
        }

        // Add image to preview
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Image = reader.result;
          
          setImages(prev => [...prev, compressedFile]);
          setImagePreviews(prev => [...prev, {
            url: base64Image,
            name: file.name,
            size: (compressedFile.size / 1024).toFixed(2)
          }]);
        };
        reader.readAsDataURL(compressedFile);
      }
    } catch (error) {
      console.error('Image processing error:', error);
      showMessage('error', 'Failed to process images');
      showToast('Failed to process images', 'error');
    } finally {
      setUploadingImages(false);
    }
  };

  // Helper function to detect required object class from description
  const detectRequiredClass = (description) => {
    if (!description) return null;
    
    const lowerDesc = description.toLowerCase();
    
    // Priority 1: Animals (most specific)
    if (lowerDesc.includes('dog') || lowerDesc.includes('stray dog') || lowerDesc.includes('dead dog')) {
      return 'dog';
    }
    if (lowerDesc.includes('cat') || lowerDesc.includes('stray cat')) {
      return 'cat';
    }
    if (lowerDesc.includes('cow') || lowerDesc.includes('cattle')) {
      return 'cow';
    }
    
    // Priority 2: Garbage/Waste
    if (lowerDesc.includes('garbage') || lowerDesc.includes('trash') || 
        lowerDesc.includes('waste') || lowerDesc.includes('litter') ||
        lowerDesc.includes('dump') || lowerDesc.includes('rubbish')) {
      return 'garbage';
    }
    
    // Priority 3: Water issues (detect context)
    if (lowerDesc.includes('water') || lowerDesc.includes('pipeline') || 
        lowerDesc.includes('leak') || lowerDesc.includes('flood') ||
        lowerDesc.includes('burst') || lowerDesc.includes('overflow')) {
      return 'water';
    }
    
    // Priority 4: Road/Pothole issues (detect vehicles as context)
    if (lowerDesc.includes('pothole') || lowerDesc.includes('road') || 
        lowerDesc.includes('crack') || lowerDesc.includes('damage') ||
        lowerDesc.includes('broken road') || lowerDesc.includes('road damage')) {
      return 'pothole';
    }
    
    // Priority 5: Electrical/Street light
    if (lowerDesc.includes('street light') || lowerDesc.includes('streetlight') ||
        lowerDesc.includes('light') || lowerDesc.includes('electricity') ||
        lowerDesc.includes('wire') || lowerDesc.includes('pole') ||
        lowerDesc.includes('power') || lowerDesc.includes('electric')) {
      return 'electricity';
    }
    
    // Priority 6: Traffic/Vehicles
    if (lowerDesc.includes('traffic') || lowerDesc.includes('signal')) {
      return 'traffic';
    }
    if (lowerDesc.includes('car') || lowerDesc.includes('vehicle') || 
        lowerDesc.includes('parking') || lowerDesc.includes('accident')) {
      return 'vehicle';
    }
    
    // Priority 7: People/Encroachment
    if (lowerDesc.includes('person') || lowerDesc.includes('people') ||
        lowerDesc.includes('crowd') || lowerDesc.includes('encroachment')) {
      return 'person';
    }
    
    // Priority 8: Other objects
    if (lowerDesc.includes('bicycle') || lowerDesc.includes('bike')) {
      return 'bicycle';
    }
    if (lowerDesc.includes('bench')) {
      return 'bench';
    }
    if (lowerDesc.includes('chair')) {
      return 'chair';
    }
    
    // For other issues, use generic validation
    return 'other';
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  // Step 3: Get Current Location with Reverse Geocoding and Ward Detection
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      showMessage('error', 'Geolocation is not supported by your browser');
      showToast('Geolocation not supported', 'error');
      return;
    }

    setDetectingLocation(true);
    setLocationSource('auto');
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        
        setLocation({
          latitude: lat,
          longitude: lng
        });
        
        // Reverse geocoding to get address
        try {
          const token = localStorage.getItem('token');
          const response = await axios.post(`${API_URL}/wards/reverse-geocode`, {
            latitude: lat,
            longitude: lng
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (response.data.success) {
            setAddress(response.data.address);
            showMessage('success', '📍 Location and address detected successfully!');
            showToast('📍 Location detected successfully!', 'success');
          } else {
            showMessage('success', '📍 Location detected! Please enter address manually.');
            showToast('📍 Location detected! Enter address manually.', 'info');
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          showMessage('success', '📍 Location detected! Please enter address manually.');
          showToast('📍 Location detected! Enter address manually.', 'info');
        }
        
        setDetectingLocation(false);
        
        // Automatically detect ward after location is set
        detectWard(lat, lng);
      },
      (error) => {
        setDetectingLocation(false);
        let errorMsg = 'Unable to get location';
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMsg = 'Location permission denied. Please enable location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMsg = 'Location information unavailable.';
            break;
          case error.TIMEOUT:
            errorMsg = 'Location request timed out.';
            break;
          default:
            errorMsg = 'An unknown error occurred.';
        }
        
        showMessage('error', errorMsg);
        showToast(errorMsg, 'error');
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // Geocode manual address to coordinates
  const handleAddressChange = async (e) => {
    const newAddress = e.target.value;
    setAddress(newAddress);
    setLocationSource('manual');

    // Debounce geocoding - only geocode when user stops typing
    if (newAddress.length > 10) {
      // Clear previous timeout
      if (window.geocodeTimeout) {
        clearTimeout(window.geocodeTimeout);
      }

      // Set new timeout
      window.geocodeTimeout = setTimeout(async () => {
        await geocodeAddress(newAddress);
      }, 1500); // Wait 1.5 seconds after user stops typing
    }
  };

  // Geocode address to get coordinates
  const geocodeAddress = async (addressText) => {
    if (!addressText || addressText.length < 10) {
      return;
    }

    setGeocodingAddress(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/wards/geocode`, {
        address: addressText
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setLocation({
          latitude: response.data.latitude.toFixed(6),
          longitude: response.data.longitude.toFixed(6)
        });

        // If ward was detected during geocoding
        if (response.data.ward) {
          setWardNumber(response.data.ward.wardNumber);
          setWardName(response.data.ward.wardName);
          setWardId(response.data.ward.wardId);
          showToast(`✅ Coordinates and Ward ${response.data.ward.wardNumber} detected!`, 'success');
        } else {
          // Detect ward separately
          detectWard(response.data.latitude, response.data.longitude);
          showToast('✅ Coordinates detected from address!', 'success');
        }
      } else {
        showToast('⚠️ Could not find coordinates for this address', 'warning');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      // Silent fail - user can still enter coordinates manually
    } finally {
      setGeocodingAddress(false);
    }
  };

  // Detect Ward from Coordinates
  const detectWard = async (lat, lng) => {
    setDetectingWard(true);
    setWardNumber('Detecting...');
    setWardName('');
    setWardId('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/wards/detect`, {
        latitude: lat,
        longitude: lng
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success && response.data.wardNumber !== 'Ward Not Found') {
        setWardNumber(response.data.wardNumber);
        setWardName(response.data.wardName);
        setWardId(response.data.wardId);
        setManualWardSelection(false);
        console.log(`✅ Ward detected: Ward ${response.data.wardNumber} - ${response.data.wardName}`);
        showToast(`✅ Ward ${response.data.wardNumber} detected!`, 'success');
      } else {
        setWardNumber('Ward Not Found');
        setWardName('');
        setWardId('');
        setManualWardSelection(true);
        console.log('⚠️ Location outside ward boundaries - manual selection enabled');
        showToast('⚠️ Ward not found. Please select manually.', 'warning');
      }
    } catch (error) {
      console.error('Ward detection error:', error);
      setWardNumber('Detection Failed');
      setWardName('');
      setWardId('');
      setManualWardSelection(true);
      showToast('⚠️ Ward detection failed. Please select manually.', 'warning');
    } finally {
      setDetectingWard(false);
    }
  };

  // Handle manual ward selection
  const handleManualWardSelect = (e) => {
    const selectedWardNumber = parseInt(e.target.value);
    const selectedWard = allWards.find(w => w.wardNumber === selectedWardNumber);
    
    if (selectedWard) {
      setWardNumber(selectedWard.wardNumber);
      setWardName(selectedWard.wardName);
      setWardId(selectedWard.wardId);
      showToast(`Ward ${selectedWard.wardNumber} selected`, 'success');
    }
  };

  // Submit Report
  const handleSubmit = async () => {
    // Validation
    if (!description.trim()) {
      showMessage('error', 'Please provide a description');
      return;
    }

    if (!location.latitude || !location.longitude) {
      showMessage('error', 'Please provide location');
      return;
    }

    if (!address.trim()) {
      showMessage('error', 'Please provide an address');
      return;
    }

    setSubmitting(true);

    try {
      // Convert images to base64
      const imagePromises = images.map(file => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });
      
      const base64Images = await Promise.all(imagePromises);

      // Submit to backend
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_URL}/city-issues`, {
        originalDescription: description,
        refinedDescription: description,
        processedDescription: null,
        languageDetected: 'en',
        containsProfanity: false,
        wasTranslated: false,
        grammarCorrected: false,
        images: base64Images,
        coordinates: [parseFloat(location.longitude), parseFloat(location.latitude)],
        address,
        wardNumber: typeof wardNumber === 'number' ? wardNumber : null,
        wardName: wardName || null,
        wardId: wardId || null,
        locationSource: locationSource,
        citizenId: user.id,
        citizenName: user.fullName || user.name || 'Anonymous',
        citizenEmail: user.email || ''
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.isDuplicate) {
        setSubmittedTicket(response.data.existingTicket);
        showMessage('info', response.data.message);
        showToast('Report added to existing issue', 'info');
      } else {
        setSubmittedTicket(response.data.ticket);
        showMessage('success', 'City issue reported successfully!');
        showToast('✅ Report Submitted Successfully!', 'success');
      }
      
      setShowSuccessModal(true);
      
    } catch (error) {
      console.error('Error submitting report:', error);
      showMessage('error', error.response?.data?.error || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 5000);
  };

  const resetForm = () => {
    setCurrentStep(1);
    setDescription('');
    setImages([]);
    setImagePreviews([]);
    setLocation({ latitude: '', longitude: '' });
    setAddress('');
    setWardNumber('');
    setWardName('');
    setWardId('');
    setLocationSource('manual');
    setManualWardSelection(false);
    setShowSuccessModal(false);
    setSubmittedTicket(null);
  };


  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      {/* Glowing Blobs */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      {/* Header */}
      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">Report City Issue</h1>
              <p className="text-sm text-gray-400 mt-0.5">Smart City Issue Reporting System</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 rounded-lg border border-cyan-500 text-cyan-400 hover:bg-cyan-500/10 transition"
              >
                Dashboard
              </button>
              <button
                onClick={() => navigate('/track-ticket')}
                className="px-4 py-2 rounded-lg border border-purple-500 text-purple-400 hover:bg-purple-500/10 transition"
              >
                🎫 Track Issues
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg border border-red-500 text-red-400 hover:bg-red-500/10 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message Alert */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-xl shadow-lg animate-fade-in backdrop-blur-md ${
            message.type === 'error' 
              ? 'bg-red-500/20 border-2 border-red-500 text-red-100'
              : message.type === 'success'
              ? 'bg-green-500/20 border-2 border-green-500 text-green-100'
              : 'bg-cyan-500/20 border-2 border-cyan-500 text-cyan-100'
          }`}>
            <div className="flex items-start gap-3">
              <div className="text-2xl">
                {message.type === 'error' ? '❌' : message.type === 'success' ? '✅' : 'ℹ️'}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{message.text}</p>
              </div>
              <button
                onClick={() => setMessage({ type: '', text: '' })}
                className="text-white hover:text-gray-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Progress Steps */}
        <div className="mb-8 bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center flex-1">
                <div className={`flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg transition-all ${
                  currentStep >= step
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/40'
                    : 'bg-gray-700 text-gray-400'
                }`}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`flex-1 h-1 mx-2 transition-all ${
                    currentStep > step ? 'bg-gradient-to-r from-cyan-500 to-indigo-600' : 'bg-gray-700'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4">
            <span className="text-sm text-gray-300 font-medium">Describe Issue</span>
            <span className="text-sm text-gray-300 font-medium">Upload Photos</span>
            <span className="text-sm text-gray-300 font-medium">Location</span>
            <span className="text-sm text-gray-300 font-medium">Review & Submit</span>
          </div>
        </div>

        {/* Step 1: Describe the Issue */}
        {currentStep === 1 && (
          <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg hover:shadow-cyan-500/20 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/40">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Describe the Issue</h2>
                <p className="text-sm text-gray-300">Tell us what's wrong in your own words</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  What's the problem? <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => {
                    if (e.target.value.length <= MAX_DESCRIPTION_LENGTH) {
                      setDescription(e.target.value);
                    }
                  }}
                  placeholder="Describe the issue in detail..."
                  rows="6"
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition resize-none"
                />
                <div className="flex justify-between items-center mt-2">
                  <span className="text-xs text-gray-400">
                    {description.length}/{MAX_DESCRIPTION_LENGTH} characters
                    {description.trim().length > 0 && description.trim().length < 10 && (
                      <span className="text-yellow-400 ml-2">• Need at least 10 characters</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setCurrentStep(2)}
                  disabled={!description.trim() || description.trim().length < 10}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-xl hover:scale-105 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg shadow-cyan-500/40 flex items-center gap-2"
                >
                  Next Step
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Step 2: Upload Photos */}
        {currentStep === 2 && (
          <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg hover:shadow-cyan-500/20 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/40">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Upload Photos</h2>
                <p className="text-sm text-gray-300">Add clear images of the issue (Max {MAX_IMAGES}, {MAX_IMAGE_SIZE_KB}KB each)</p>
              </div>
            </div>

            {/* AI Validation Info */}
            {(() => {
              const requiredClass = detectRequiredClass(description);
              return requiredClass && (
                <div className="mb-4 bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-cyan-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-semibold">🤖 AI Validation Active</p>
                      <p className="text-sm text-cyan-200">
                        Images will be validated for: <span className="font-bold text-cyan-100">"{requiredClass}"</span>
                      </p>
                      <p className="text-xs text-cyan-300 mt-1">
                        ✓ Minimum 75% confidence required • ✓ Clear, focused images only
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="space-y-4">
              {/* Upload Area */}
              <div className="border-2 border-dashed border-cyan-500/50 rounded-xl p-8 text-center hover:border-cyan-500 transition backdrop-blur-sm bg-white/5">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  disabled={images.length >= MAX_IMAGES || uploadingImages}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className={`cursor-pointer ${images.length >= MAX_IMAGES ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-white font-semibold">Click to upload images</p>
                      <p className="text-sm text-gray-400 mt-1">
                        {images.length}/{MAX_IMAGES} images uploaded
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              {/* Image Previews */}
              {imagePreviews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={preview.url}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border-2 border-cyan-500/30 hover:border-cyan-500 transition"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                        <button
                          onClick={() => removeImage(index)}
                          className="p-2 bg-red-500 rounded-full hover:bg-red-600 transition"
                        >
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                      <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 px-2 py-1 rounded text-xs text-white">
                        {preview.size} KB
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {uploadingImages && (
                <div className="flex items-center justify-center gap-3 py-4">
                  <svg className="animate-spin h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-gray-300">Processing images...</span>
                </div>
              )}

              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-6 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition font-semibold flex items-center gap-2 hover:scale-105"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Back
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-xl hover:scale-105 transition font-semibold shadow-lg shadow-cyan-500/40 flex items-center gap-2"
                >
                  Next Step
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Location */}
        {currentStep === 3 && (
          <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg hover:shadow-cyan-500/20 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/40">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Location Details</h2>
                <p className="text-sm text-gray-300">Mark the exact location of the issue</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Auto-detect Location Button */}
              <button
                onClick={getCurrentLocation}
                disabled={detectingLocation}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white py-4 rounded-xl hover:scale-105 transition font-semibold shadow-lg shadow-indigo-500/40 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {detectingLocation ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Detecting Location...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    Auto-Detect My Location
                  </>
                )}
              </button>

              {/* Coordinates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Latitude <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={location.latitude}
                    onChange={(e) => setLocation(prev => ({ ...prev, latitude: e.target.value }))}
                    placeholder="20.8833"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-2">
                    Longitude <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={location.longitude}
                    onChange={(e) => setLocation(prev => ({ ...prev, longitude: e.target.value }))}
                    placeholder="76.2000"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Address <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={address}
                    onChange={handleAddressChange}
                    placeholder="e.g., 123 Main Street, Near City Park"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  />
                  {geocodingAddress && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <svg className="animate-spin h-5 w-5 text-cyan-400" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {locationSource === 'auto' 
                    ? '✓ Address auto-detected from GPS coordinates' 
                    : geocodingAddress
                    ? '🔍 Finding coordinates for this address...'
                    : 'Type address to auto-detect coordinates and ward'}
                </p>
              </div>

              {/* Ward Number - Auto-detected or Manual Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Ward Number {manualWardSelection && <span className="text-red-400">*</span>}
                </label>
                
                {manualWardSelection ? (
                  // Manual Ward Selection Dropdown
                  <select
                    value={typeof wardNumber === 'number' ? wardNumber : ''}
                    onChange={handleManualWardSelect}
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
                  >
                    <option value="" className="bg-gray-800">Select Ward</option>
                    {allWards.map(ward => (
                      <option key={ward.wardId} value={ward.wardNumber} className="bg-gray-800">
                        Ward {ward.wardNumber} - {ward.wardName} ({ward.area})
                      </option>
                    ))}
                  </select>
                ) : (
                  // Auto-detected Ward Display
                  <div className="relative">
                    <input
                      type="text"
                      value={wardNumber ? (typeof wardNumber === 'number' ? `Ward ${wardNumber}${wardName ? ` - ${wardName}` : ''}` : wardNumber) : ''}
                      readOnly
                      placeholder={detectingWard ? 'Detecting ward...' : 'Auto-detected after location'}
                      className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none cursor-not-allowed backdrop-blur-sm transition"
                    />
                    {detectingWard && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <svg className="animate-spin h-5 w-5 text-cyan-400" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      </div>
                    )}
                    {wardNumber && typeof wardNumber === 'number' && !detectingWard && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    )}
                  </div>
                )}
                
                <p className="text-xs text-gray-400 mt-1">
                  {wardNumber && typeof wardNumber === 'number' 
                    ? manualWardSelection
                      ? '✓ Ward manually selected'
                      : '✓ Ward automatically detected from coordinates'
                    : wardNumber === 'Ward Not Found'
                    ? '⚠️ Location is outside defined ward boundaries - please select manually'
                    : wardNumber === 'Detection Failed'
                    ? '❌ Failed to detect ward - please select manually'
                    : 'Ward will be detected automatically when you set location'}
                </p>
                
                {/* Toggle Manual Selection Button */}
                {!manualWardSelection && wardNumber && typeof wardNumber === 'number' && (
                  <button
                    type="button"
                    onClick={() => setManualWardSelection(true)}
                    className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 underline"
                  >
                    Change ward manually
                  </button>
                )}
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-6 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition font-semibold flex items-center gap-2 hover:scale-105"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Back
                </button>
                <button
                  onClick={() => setCurrentStep(4)}
                  disabled={!location.latitude || !location.longitude || !address.trim()}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-xl hover:scale-105 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg shadow-cyan-500/40 flex items-center gap-2"
                >
                  Next Step
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Submit */}
        {currentStep === 4 && (
          <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg hover:shadow-cyan-500/20 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/40">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Review & Submit</h2>
                <p className="text-sm text-gray-300">Confirm all details before submitting</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Description Summary */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                  <span>📝</span> Issue Description
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-white">{description}</p>
                  </div>
                </div>
              </div>

              {/* Images Summary */}
              {imagePreviews.length > 0 && (
                <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                  <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                    <span>📸</span> Evidence Photos ({imagePreviews.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <img
                          src={preview.url}
                          alt={`Evidence ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg border-2 border-cyan-500/30 hover:border-cyan-500 transition"
                        />
                        <div className="absolute bottom-1 right-1 bg-black bg-opacity-70 px-2 py-1 rounded text-xs text-white">
                          {preview.size} KB
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Location Summary */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10">
                <h3 className="text-white font-bold mb-3 flex items-center gap-2">
                  <span>📍</span> Location Details
                </h3>
                <div className="space-y-2">
                  <div>
                    <p className="text-gray-300 text-sm">Address:</p>
                    <p className="text-white">{address}</p>
                  </div>
                  {wardNumber && typeof wardNumber === 'number' && (
                    <div className="bg-cyan-500/10 rounded-lg p-3 border border-cyan-500/20 mt-3">
                      <p className="text-gray-300 text-sm">Ward:</p>
                      <p className="text-white font-semibold">Ward {wardNumber}{wardName ? ` - ${wardName}` : ''}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4 mt-3">
                    <div>
                      <p className="text-gray-300 text-sm">Latitude:</p>
                      <p className="text-white font-mono">{location.latitude}</p>
                    </div>
                    <div>
                      <p className="text-gray-300 text-sm">Longitude:</p>
                      <p className="text-white font-mono">{location.longitude}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setCurrentStep(3)}
                className="px-6 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition font-semibold flex items-center gap-2 hover:scale-105"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:scale-105 transition disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-green-500/40 flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Submit Report
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Success Modal */}
      {showSuccessModal && submittedTicket && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl max-w-md w-full p-8 shadow-2xl shadow-cyan-500/20">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce shadow-lg shadow-green-500/40">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">
                {submittedTicket.isDuplicate ? 'Report Added to Existing Issue' : 'Issue Reported Successfully!'}
              </h3>
              <p className="text-gray-300 mb-6">
                {submittedTicket.isDuplicate 
                  ? 'Your report has been added to an existing ticket for higher priority.'
                  : 'Your city issue has been submitted and will be reviewed shortly.'}
              </p>
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 mb-6 text-left border border-white/10">
                <p className="text-sm text-gray-400 mb-1">Ticket ID</p>
                <p className="text-xl font-bold text-white">
                  #{(submittedTicket._id || submittedTicket.id || '').slice(-6).toUpperCase()}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={resetForm}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-xl hover:scale-105 transition font-semibold shadow-lg shadow-cyan-500/40"
                >
                  Report Another
                </button>
                <button
                  onClick={() => navigate('/track-ticket')}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:scale-105 transition font-semibold shadow-lg shadow-purple-500/40"
                >
                  Track Issue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportCityIssue;
