import React from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

const TicketCard = ({ ticket, onTicketDeleted }) => {
  const navigate = useNavigate();

  const handleDeleteTicket = async (ticketId, e) => {
    e.stopPropagation(); // Prevent card click
    
    if (!window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = user.token;

      await axios.delete(`${API_URL}/city-issues/${ticketId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      alert('Ticket deleted successfully');
      
      // Call parent callback to refresh the list
      if (onTicketDeleted) {
        onTicketDeleted(ticketId);
      }
    } catch (error) {
      console.error('Delete ticket error:', error);
      alert(error.response?.data?.error || 'Failed to delete ticket');
    }
  };

  const getPriorityBorder = (score) => {
    if (score >= 8) return 'border-l-4 border-red-500';
    if (score >= 6) return 'border-l-4 border-orange-500';
    if (score >= 4) return 'border-l-4 border-yellow-500';
    return 'border-l-4 border-green-500';
  };

  const getPriorityBg = (score) => {
    if (score >= 8) return 'bg-red-500';
    if (score >= 6) return 'bg-orange-500';
    if (score >= 4) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-gray-100 text-gray-700 border border-gray-300',
      assigned: 'bg-blue-100 text-blue-700 border border-blue-300',
      'in-progress': 'bg-yellow-100 text-yellow-700 border border-yellow-300',
      resolved: 'bg-green-100 text-green-700 border border-green-300',
      escalated: 'bg-red-100 text-red-700 border border-red-300'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getCategoryIcon = (category) => {
    const icons = {
      pothole: '🕳️',
      streetlight: '💡',
      garbage: '🗑️',
      water: '💧',
      electricity: '⚡',
      other: '📋'
    };
    return icons[category?.toLowerCase()] || '📋';
  };

  const formatTicketId = (id) => {
    return `#CTY-${id.slice(-4).toUpperCase()}`;
  };

  return (
    <div
      onClick={() => navigate(`/admin/ticket/${ticket._id}`)}
      className={`bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 ${getPriorityBorder(ticket.priorityScore)} overflow-hidden`}
    >
      <div className="p-6">
        {/* Evidence Photo or Placeholder */}
        {ticket.images && ticket.images.length > 0 ? (
          <div className="mb-4 -mx-6 -mt-6">
            <img
              src={ticket.images[0].url}
              alt={ticket.title}
              className="w-full h-40 object-cover"
              onError={(e) => {
                // If image fails to load, hide it
                e.target.style.display = 'none';
              }}
            />
          </div>
        ) : (
          <div className="mb-4 -mx-6 -mt-6 bg-gradient-to-br from-gray-100 to-gray-200 h-40 flex flex-col items-center justify-center">
            <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-xs text-gray-500 font-medium">No Evidence Uploaded</p>
          </div>
        )}

        {/* Header Row */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-sm font-mono text-gray-500 font-semibold">
                {formatTicketId(ticket._id)}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(ticket.status)}`}>
                {ticket.status.replace('-', ' ').toUpperCase()}
              </span>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-1">
              {ticket.title}
            </h3>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="line-clamp-1">{ticket.address}</span>
            </div>
          </div>

          {/* Priority Score Circle */}
          <div className={`w-14 h-14 rounded-full ${getPriorityBg(ticket.priorityScore)} flex items-center justify-center text-white font-bold text-lg shadow-lg flex-shrink-0 ml-4`}>
            {ticket.priorityScore}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {ticket.description}
        </p>

        {/* Tags and Info Row */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-medium flex items-center gap-1">
            <span>{getCategoryIcon(ticket.category)}</span>
            {ticket.category}
          </span>
          <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-xs font-medium">
            Severity: {ticket.severity}/5
          </span>
          {ticket.frequency > 1 && (
            <span className="px-3 py-1 bg-orange-50 text-orange-700 rounded-full text-xs font-medium flex items-center gap-1">
              🔥 Hotspot ({ticket.frequency})
            </span>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/map`);
              }}
              className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              View on Map
            </button>

            {/* Delete Button - Only for resolved tickets */}
            {ticket.status === 'resolved' && (
              <button
                onClick={(e) => handleDeleteTicket(ticket._id, e)}
                className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1 ml-2"
                title="Delete Ticket"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketCard;
