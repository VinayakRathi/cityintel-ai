import React, { useState } from 'react';
import axios from 'axios';
import GrammarCorrectedInput from './GrammarCorrectedInput';

const ReportCityIssueWithGrammar = () => {
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    location: '',
    landmark: '',
    priority: 'medium'
  });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const categories = [
    'Water Supply',
    'Road Maintenance',
    'Street Lights',
    'Garbage Collection',
    'Drainage',
    'Other'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('category', formData.category);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('location', formData.location);
      formDataToSend.append('landmark', formData.landmark);
      formDataToSend.append('priority', formData.priority);

      images.forEach((image) => {
        formDataToSend.append('images', image);
      });

      const response = await axios.post('/api/city-issues', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.data.success) {
        setMessage('Complaint submitted successfully!');
        // Reset form
        setFormData({
          category: '',
          description: '',
          location: '',
          landmark: '',
          priority: 'medium'
        });
        setImages([]);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="mb-0">
                <i className="bi bi-megaphone me-2"></i>
                Report City Issue
              </h4>
              <small>AI-powered grammar correction enabled</small>
            </div>
            <div className="card-body">
              {message && (
                <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-danger'}`}>
                  {message}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Category */}
                <div className="mb-3">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Description with Grammar Correction */}
                <div className="mb-3">
                  <label className="form-label">
                    Description *
                    <span className="badge bg-info ms-2">
                      <i className="bi bi-magic"></i> AI Grammar Check
                    </span>
                  </label>
                  <GrammarCorrectedInput
                    value={formData.description}
                    onChange={(value) => setFormData({ ...formData, description: value })}
                    placeholder="Describe the issue in detail. Don't worry about spelling or grammar - our AI will help correct it!"
                    minLength={10}
                    showPreview={true}
                    autoCorrect={true}
                  />
                  <small className="text-muted">
                    Type naturally - AI will suggest corrections automatically
                  </small>
                </div>

                {/* Location */}
                <div className="mb-3">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Enter location"
                    required
                  />
                </div>

                {/* Landmark */}
                <div className="mb-3">
                  <label className="form-label">Nearby Landmark</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.landmark}
                    onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                    placeholder="Enter nearby landmark (optional)"
                  />
                </div>

                {/* Priority */}
                <div className="mb-3">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                {/* Images */}
                <div className="mb-3">
                  <label className="form-label">Upload Images (Optional)</label>
                  <input
                    type="file"
                    className="form-control"
                    multiple
                    accept="image/*"
                    onChange={(e) => setImages(Array.from(e.target.files))}
                  />
                  {images.length > 0 && (
                    <small className="text-muted">
                      {images.length} image(s) selected
                    </small>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send me-2"></i>
                      Submit Complaint
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Info Card */}
          <div className="card mt-3 border-info">
            <div className="card-body">
              <h6 className="card-title">
                <i className="bi bi-info-circle me-2"></i>
                AI Grammar Correction
              </h6>
              <p className="card-text small mb-0">
                Our AI automatically detects and corrects spelling mistakes, grammar errors, 
                and converts informal language to professional text. Just type naturally, 
                and we'll help make your complaint clear and professional!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportCityIssueWithGrammar;
