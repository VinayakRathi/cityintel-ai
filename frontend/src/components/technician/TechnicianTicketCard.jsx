import React, { useState } from 'react';
import axios from 'axios';
import ResolutionUploadModal from './ResolutionUploadModal';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

function TechnicianTicketCard({ ticket, onUpdate }) {
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  const handleStartWork = async () => {
    if (!window.confirm('Mark this ticket as "In Progress"?')) return;

    try {
      setUpdating(true);
      await axios.patch(`${API_URL}/technician/tickets/${ticket._id}/status`, {
        status: 'in-progress'
      });
      onUpdate();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      'assigned': 'bg-yellow-100 text-yellow-800',
      'in-progress': 'bg-blue-100 text-blue-800',
      'resolved': 'bg-green-100 text-green-800'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getPriorityBadge = (priority) => {
    const badges = {
      'critical': 'bg-red-100 text-red-800',
      'high': 'bg-orange-100 text-orange-800',
      'medium': 'bg-yellow-100 text-yellow-800',
      'low': 'bg-green-100 text-green-800'
    };
    return badges[priority] || 'bg-gray-100 text-gray-800';
  };

  const hasUploadedPhotos = ticket.temp_resolved_photos && ticket.temp_resolved_photos.length > 0;

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {ticket.title}
            </h3>
            <p className="text-sm text-gray-500">
              Ticket #{ticket._id.slice(-6)}
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(ticket.status)}`}>
              {ticket.status.replace('-', ' ').toUpperCase()}
            </span>
            {ticket.assignmentDetails?.priority && (
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityBadge(ticket.assignmentDetails.priority)}`}>
                {ticket.assignmentDetails.priority.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-gray-700 text-sm mb-4 line-clamp-2">
          {ticket.refinedDescription || ticket.description}
        </p>

        {/* Location */}
        <div className="flex items-start gap-2 mb-4 text-sm">
          <svg className="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="text-gray-600">{ticket.address}</span>
        </div>

        {/* Evidence Photos */}
        {ticket.images && ticket.images.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-700 mb-2">Evidence Photos:</p>
            <div className="flex gap-2 overflow-x-auto">
              {ticket.images.slice(0, 3).map((img, idx) => (
                <img
                  key={idx}
                  src={`${API_URL.replace('/api', '')}${img.url}`}
                  alt={`Evidence ${idx + 1}`}
                  className="w-20 h-20 object-cover rounded-lg border"
                />
              ))}
              {ticket.images.length > 3 && (
                <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600 text-xs font-semibold">
                  +{ticket.images.length - 3}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Special Instructions */}
        {ticket.assignmentDetails?.specialInstructions && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs font-semibold text-blue-900 mb-1">Special Instructions:</p>
            <p className="text-sm text-blue-800">{ticket.assignmentDetails.specialInstructions}</p>
          </div>
        )}

        {/* Upload Status */}
        {hasUploadedPhotos && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800 font-semibold">
              ✓ Resolution photos uploaded ({ticket.temp_resolved_photos.length})
            </p>
            <p className="text-xs text-green-600 mt-1">Awaiting JE verification</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          {ticket.status === 'assigned' && (
            <button
              onClick={handleStartWork}
              disabled={updating}
              className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 text-sm font-semibold"
            >
              {updating ? 'Updating...' : 'Start Work'}
            </button>
          )}

          {ticket.status === 'in-progress' && !hasUploadedPhotos && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition text-sm font-semibold"
            >
              Upload Resolution Photos
            </button>
          )}

          {hasUploadedPhotos && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 transition text-sm font-semibold"
            >
              Update Photos
            </button>
          )}
        </div>

        {/* Assignment Info */}
        <div className="mt-4 pt-4 border-t text-xs text-gray-500">
          Assigned: {new Date(ticket.assignmentDetails?.assignedAt).toLocaleDateString()}
        </div>
      </div>

      {showUploadModal && (
        <ResolutionUploadModal
          ticket={ticket}
          onClose={() => setShowUploadModal(false)}
          onSuccess={() => {
            setShowUploadModal(false);
            onUpdate();
          }}
        />
      )}
    </>
  );
}

export default TechnicianTicketCard;
