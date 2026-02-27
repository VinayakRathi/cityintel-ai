import React, { useState } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

function JEVerificationPanel({ ticket, technicianDetails, onClose, onUpdate }) {
  const [rejecting, setRejecting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [resolutionDescription, setResolutionDescription] = useState('');

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    if (!window.confirm('Are you sure you want to reject this work? The technician will be notified.')) {
      return;
    }

    try {
      setRejecting(true);
      await axios.post(`${API_URL}/je/reject/${ticket._id}`, {
        reason: rejectReason
      });
      alert('Work rejected. Technician has been notified for rework.');
      onUpdate();
      onClose();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to reject work');
    } finally {
      setRejecting(false);
    }
  };

  const handleApprove = async () => {
    if (!window.confirm('Approve this resolution? The ticket will be marked as resolved and citizen will be notified.')) {
      return;
    }

    try {
      setApproving(true);
      await axios.post(`${API_URL}/je/approve/${ticket._id}`, {
        resolutionDescription: resolutionDescription || 'Issue resolved successfully'
      });
      alert('Resolution approved! Ticket marked as resolved.');
      onUpdate();
      onClose();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to approve resolution');
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full my-8">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">JE Verification</h2>
              <p className="text-sm text-gray-600 mt-1">
                Ticket #{ticket._id.slice(-6)} - {ticket.title}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Technician Info */}
          {technicianDetails && (
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Technician Details:</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-blue-700">Name:</span>
                  <span className="ml-2 text-blue-900 font-medium">{technicianDetails.name}</span>
                </div>
                <div>
                  <span className="text-blue-700">Phone:</span>
                  <span className="ml-2 text-blue-900 font-medium">{technicianDetails.phone}</span>
                </div>
                <div>
                  <span className="text-blue-700">Email:</span>
                  <span className="ml-2 text-blue-900 font-medium">{technicianDetails.email}</span>
                </div>
                <div>
                  <span className="text-blue-700">Department:</span>
                  <span className="ml-2 text-blue-900 font-medium capitalize">{technicianDetails.department}</span>
                </div>
              </div>
            </div>
          )}

          {/* Before Photos */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Before (Evidence Photos):</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {ticket.images && ticket.images.map((img, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={`${API_URL.replace('/api', '')}${img.url}`}
                    alt={`Evidence ${idx + 1}`}
                    className="w-full h-32 object-cover rounded-lg border cursor-pointer hover:opacity-90 transition"
                    onClick={() => window.open(`${API_URL.replace('/api', '')}${img.url}`, '_blank')}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* After Photos (Resolution) */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">
              After (Resolution Photos) - {ticket.temp_resolved_photos?.length || 0} photos:
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {ticket.temp_resolved_photos && ticket.temp_resolved_photos.map((photo, idx) => (
                <div key={idx} className="relative group">
                  <img
                    src={`${API_URL.replace('/api', '')}${photo.url}`}
                    alt={`Resolution ${idx + 1}`}
                    className="w-full h-32 object-cover rounded-lg border-2 border-green-500 cursor-pointer hover:opacity-90 transition"
                    onClick={() => window.open(`${API_URL.replace('/api', '')}${photo.url}`, '_blank')}
                  />
                  <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                    NEW
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Resolution Description */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Resolution Description (Optional):
            </label>
            <textarea
              value={resolutionDescription}
              onChange={(e) => setResolutionDescription(e.target.value)}
              placeholder="Add any notes about the resolution..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              rows="3"
            />
          </div>

          {/* Reject Form */}
          {showRejectForm && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <label className="block text-sm font-semibold text-red-900 mb-2">
                Reason for Rejection:
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why the work is not satisfactory..."
                className="w-full px-4 py-3 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                rows="3"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
            >
              Close
            </button>
            
            {!showRejectForm ? (
              <>
                <button
                  onClick={() => setShowRejectForm(true)}
                  className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold"
                >
                  Reject Work
                </button>
                <button
                  onClick={handleApprove}
                  disabled={approving}
                  className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold disabled:opacity-50"
                >
                  {approving ? 'Approving...' : 'Approve & Resolve'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setShowRejectForm(false);
                    setRejectReason('');
                  }}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
                >
                  Cancel Reject
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejecting || !rejectReason.trim()}
                  className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold disabled:opacity-50"
                >
                  {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default JEVerificationPanel;
