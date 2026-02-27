import { useState, useEffect } from 'react';
import axios from 'axios';
import PriorityBadge from '../admin/PriorityBadge';
import LiveSLATimer from '../admin/LiveSLATimer';

const API_URL = process.env.REACT_APP_API_URL;

const TicketDetailModal = ({ ticketId, onClose, onUpdate }) => {
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [user, setUser] = useState(null);
  const [escalationReason, setEscalationReason] = useState('');
  const [showEscalateModal, setShowEscalateModal] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchTicket();
  }, [ticketId]);

  const fetchTicket = async () => {
    try {
      const response = await axios.get(`${API_URL}/grievances/${ticketId}`);
      setTicket(response.data);
    } catch (error) {
      console.error('Error fetching ticket:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEscalate = async () => {
    if (!escalationReason.trim()) {
      alert('Please provide a reason for escalation');
      return;
    }

    try {
      await axios.patch(`${API_URL}/grievances/${ticketId}/escalate`, {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        reason: escalationReason,
        escalationType: 'manual'
      });
      
      setShowEscalateModal(false);
      setEscalationReason('');
      fetchTicket();
      if (onUpdate) onUpdate();
      alert('Ticket escalated successfully');
    } catch (error) {
      console.error('Error escalating ticket:', error);
      alert(error.response?.data?.error || 'Failed to escalate ticket');
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      // Get current user info from localStorage
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      
      await axios.patch(`${API_URL}/grievances/${ticketId}/status`, {
        status: newStatus,
        userId: user?._id || user?.id || 'admin',
        userName: user?.fullName || user?.name || 'Admin',
        userRole: user?.role || 'admin',
        reason: `Status changed to ${newStatus}`
      });
      fetchTicket();
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const tabs = [
    { id: 'info', label: 'Report Info', icon: '📋' },
    { id: 'evidence', label: 'Evidence', icon: '📸' },
    { id: 'action', label: 'Action Center', icon: '⚡' },
    { id: 'audit', label: 'Audit Trail', icon: '📜' },
    { id: 'history', label: 'History', icon: '🕐' }
  ];

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">
                Ticket #{ticket._id.slice(-6).toUpperCase()}
              </h2>
              <p className="text-indigo-100 mt-1">{ticket.title}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Escalation Alert */}
          {ticket.escalationType === 'auto-sla' && (
            <div className="mt-4 bg-red-500 bg-opacity-20 border-2 border-red-300 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🚨</span>
                <div>
                  <p className="font-bold text-lg">AUTO-ESCALATED DUE TO SLA BREACH</p>
                  <p className="text-sm text-red-100">
                    No action taken by {ticket.escalatedFrom?.userName || 'Previous Officer'} ({ticket.escalatedFrom?.userRole?.toUpperCase()})
                  </p>
                  <p className="text-xs text-red-100 mt-1">
                    Reason: {ticket.escalationReason}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 bg-gray-50">
          <div className="flex overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'border-b-2 border-indigo-600 text-indigo-600 bg-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Ticket Information</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-600">Title</label>
                      <div className="text-lg font-semibold">{ticket.title}</div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Category</label>
                      <div className="text-lg font-semibold capitalize">{ticket.category}</div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Department</label>
                      <div className="text-lg font-semibold capitalize">{ticket.department}</div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Priority</label>
                      <div className="mt-2">
                        <PriorityBadge score={ticket.priorityScore} />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Current Level</label>
                      <div className="text-lg font-semibold capitalize">{ticket.currentLevel.replace('-', ' ')}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">SLA & Status</h3>
                  <LiveSLATimer
                    ticketId={ticket._id}
                    slaDeadline={ticket.slaDeadline}
                    priority={ticket.priorityScore}
                    status={ticket.status}
                    onEscalate={fetchTicket}
                  />
                  <div>
                    <label className="text-sm text-gray-600">Location</label>
                    <div className="text-sm text-gray-900 mt-1">{ticket.address}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Submitted On</label>
                    <div className="text-sm text-gray-900 mt-1">{formatDate(ticket.createdAt)}</div>
                  </div>
                </div>
              </div>

              {/* User Description */}
              <div className="bg-white border-2 border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <span>📝</span>
                  <span>Description (Citizen Input)</span>
                </h3>
                <p className="text-gray-700 leading-relaxed">{ticket.description}</p>
              </div>

              {/* AI Analysis Section */}
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-lg p-6">
                <div className="flex items-start gap-3 mb-4">
                  <div className="text-3xl">🤖</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900">AI Generated Analysis</h3>
                    <p className="text-sm text-gray-600">Automated classification and recommendations</p>
                  </div>
                </div>

                {/* AI Description in Simple Language */}
                {ticket.aiDescription && (
                  <div className="bg-white rounded-lg p-4 mb-4 border-l-4 border-indigo-500">
                    <label className="text-sm font-medium text-gray-600 flex items-center gap-2">
                      <span>💬</span>
                      <span>AI Description (Simple Language)</span>
                    </label>
                    <p className="text-gray-700 mt-2 leading-relaxed">{ticket.aiDescription}</p>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-4">
                    <label className="text-sm font-medium text-gray-600">Category</label>
                    <div className="text-lg font-semibold capitalize text-indigo-700">{ticket.aiDetectedCategory || ticket.category}</div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4">
                    <label className="text-sm font-medium text-gray-600">Severity</label>
                    <div className="text-lg font-semibold text-indigo-700">{ticket.severity || 'N/A'}/5</div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4">
                    <label className="text-sm font-medium text-gray-600">Priority Score</label>
                    <div className="text-lg font-semibold text-indigo-700">{ticket.priorityScore}</div>
                  </div>
                  
                  <div className="bg-white rounded-lg p-4">
                    <label className="text-sm font-medium text-gray-600">Frequency</label>
                    <div className="text-lg font-semibold text-indigo-700">{ticket.frequency || 1}</div>
                  </div>
                </div>

                {ticket.aiSummary && (
                  <div className="bg-white rounded-lg p-4 mt-4">
                    <label className="text-sm font-medium text-gray-600">AI Summary</label>
                    <p className="text-gray-700 mt-2">{ticket.aiSummary}</p>
                  </div>
                )}

                {ticket.aiRecommendation && (
                  <div className="bg-white rounded-lg p-4 mt-4">
                    <label className="text-sm font-medium text-gray-600">Recommended Action</label>
                    <p className="text-gray-700 mt-2">{ticket.aiRecommendation}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'evidence' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Evidence Photos</h3>
              {ticket.images && ticket.images.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ticket.images.map((image, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={image.url}
                        alt={`Evidence ${index + 1}`}
                        className="w-full h-64 object-cover rounded-lg shadow-lg cursor-pointer"
                        onClick={() => window.open(image.url, '_blank')}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <div className="text-6xl mb-4">📸</div>
                  <p className="text-gray-600">No evidence photos uploaded</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'action' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Action Center</h3>
              
              {/* Status Actions */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h4 className="font-semibold text-gray-900 mb-4">Update Status</h4>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => handleStatusChange('assigned')}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Mark as Assigned
                  </button>
                  <button
                    onClick={() => handleStatusChange('in-progress')}
                    className="px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
                  >
                    Mark In Progress
                  </button>
                  <button
                    onClick={() => handleStatusChange('resolved')}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Mark as Resolved
                  </button>
                </div>
              </div>

              {/* Escalation */}
              {ticket.currentLevel !== 'commissioner' && ticket.status !== 'resolved' && (
                <div className="bg-orange-50 border-2 border-orange-200 rounded-lg p-6">
                  <h4 className="font-semibold text-gray-900 mb-2">Escalate Ticket</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Escalate this ticket to the next authority level for urgent attention
                  </p>
                  <button
                    onClick={() => setShowEscalateModal(true)}
                    className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                  >
                    Escalate to Next Level
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Audit Trail</h3>
              <div className="space-y-4">
                {ticket.handledBy && ticket.handledBy.length > 0 ? (
                  ticket.handledBy.map((entry, index) => (
                    <div key={index} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                          <span className="text-indigo-600 font-bold">{entry.userName?.charAt(0)}</span>
                        </div>
                        {index < ticket.handledBy.length - 1 && (
                          <div className="w-0.5 h-full bg-gray-200 mt-2"></div>
                        )}
                      </div>
                      <div className="flex-1 pb-8">
                        <div className="font-semibold text-gray-900">{entry.action}</div>
                        <div className="text-sm text-gray-600">
                          by {entry.userName} ({entry.userRole?.toUpperCase()})
                        </div>
                        {entry.reason && (
                          <div className="text-sm text-gray-500 mt-1 italic">"{entry.reason}"</div>
                        )}
                        <div className="text-xs text-gray-500 mt-1">{formatDate(entry.timestamp)}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No audit trail entries yet
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Status History</h3>
              <div className="space-y-4">
                {ticket.statusHistory && ticket.statusHistory.length > 0 ? (
                  ticket.statusHistory.map((entry, index) => (
                    <div key={index} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="px-3 py-1 bg-gray-200 text-gray-700 rounded-full text-sm">
                            {entry.previousStatus}
                          </span>
                          <span className="mx-2">→</span>
                          <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                            {entry.newStatus}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500">{formatDate(entry.timestamp)}</div>
                      </div>
                      <div className="mt-2 text-sm text-gray-600">
                        Changed by {entry.changedBy} ({entry.changedByRole})
                      </div>
                      {entry.reason && (
                        <div className="mt-1 text-sm text-gray-500 italic">Reason: {entry.reason}</div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No status changes recorded
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Escalation Modal */}
      {showEscalateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Escalate Ticket</h3>
            <p className="text-sm text-gray-600 mb-4">
              Please provide a reason for escalating this ticket to the next authority level.
            </p>
            <textarea
              value={escalationReason}
              onChange={(e) => setEscalationReason(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              rows="4"
              placeholder="Enter escalation reason..."
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => {
                  setShowEscalateModal(false);
                  setEscalationReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                onClick={handleEscalate}
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Escalate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketDetailModal;
