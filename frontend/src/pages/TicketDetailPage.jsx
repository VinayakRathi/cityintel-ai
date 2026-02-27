import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import LiveSLATimer from '../components/admin/LiveSLATimer';
import PriorityBadge from '../components/admin/PriorityBadge';
import WorkAssignmentForm from '../components/admin/WorkAssignmentForm';
import ResolutionProofModal from '../components/admin/ResolutionProofModal';

const API_URL = process.env.REACT_APP_API_URL;

const TicketDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('info');
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showResolutionProofModal, setShowResolutionProofModal] = useState(false);
  const [currentTechnicianData, setCurrentTechnicianData] = useState(null);

  useEffect(() => {
    fetchTicket();
  }, [id]);

  // Fetch current technician data when ticket has assignment
  useEffect(() => {
    if (ticket?.assignmentDetails?.technicianId) {
      fetchCurrentTechnicianData();
    }
  }, [ticket?.assignmentDetails?.technicianId]);

  const fetchCurrentTechnicianData = async () => {
    if (!ticket?.assignmentDetails?.technicianId) return;
    
    try {
      const response = await axios.get(`${API_URL}/technicians/${ticket.assignmentDetails.technicianId}`);
      setCurrentTechnicianData(response.data);
    } catch (error) {
      console.error('Error fetching technician data:', error);
    }
  };

  const fetchTicket = async () => {
    try {
      // Use the specific endpoint for single ticket
      const response = await axios.get(`${API_URL}/grievances/${id}`);
      console.log('📋 Fetched ticket data:', response.data);
      console.log('📸 Images in ticket:', response.data.images);
      console.log('📸 Images count:', response.data.images?.length || 0);
      setTicket(response.data);
    } catch (error) {
      console.error('❌ Error fetching ticket:', error);
      // Fallback to fetching all and finding by ID
      try {
        const response = await axios.get(`${API_URL}/grievances`);
        const found = response.data.find(g => g._id === id);
        console.log('📋 Fetched ticket data (fallback):', found);
        console.log('📸 Images in ticket (fallback):', found?.images);
        setTicket(found);
      } catch (fallbackError) {
        console.error('❌ Fallback fetch also failed:', fallbackError);
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (status) => {
    try {
      // Get current user info from localStorage
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      
      await axios.patch(`${API_URL}/grievances/${id}/status`, { 
        status,
        userId: user?._id || user?.id || 'admin',
        userName: user?.fullName || user?.name || 'Admin',
        userRole: user?.role || 'admin',
        reason: `Status changed to ${status}`
      });
      fetchTicket();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleRemoveAssignment = async () => {
    try {
      await axios.patch(`${API_URL}/grievances/${id}/remove-assignment`);
      setShowRemoveConfirm(false);
      setCurrentTechnicianData(null);
      fetchTicket();
    } catch (error) {
      console.error('Error removing assignment:', error);
      alert('Failed to remove assignment');
    }
  };

  const handleEscalate = async () => {
    await updateStatus('escalated');
    setShowEscalateModal(false);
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

  const getStatusColor = (status) => {
    const colors = {
      'assigned': 'bg-blue-100 text-blue-800 border-blue-300',
      'in-progress': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'completed': 'bg-green-100 text-green-800 border-green-300'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getAvailabilityColor = (status) => {
    if (status === 'available') return 'bg-green-500';
    if (status === 'busy') return 'bg-yellow-500';
    if (status === 'overloaded') return 'bg-red-500';
    return 'bg-gray-500';
  };

  const getAvailabilityBadgeStyle = (status) => {
    if (status === 'available') return 'bg-green-100 text-green-800 border-green-300';
    if (status === 'busy') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (status === 'overloaded') return 'bg-red-100 text-red-800 border-red-300';
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getStatusIcon = (status) => {
    if (status === 'available') return '🟢';
    if (status === 'busy') return '🟡';
    if (status === 'overloaded') return '🔴';
    return '⚪';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading ticket details...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Ticket Not Found</h2>
          <button
            onClick={() => navigate('/admin')}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'info', label: 'Report Info', icon: '📋' },
    { id: 'evidence', label: 'Evidence', icon: '📸' },
    { id: 'assign', label: 'Assign', icon: '👤' },
    { id: 'escalate', label: 'Escalate', icon: '🚨' },
    { id: 'audit', label: 'Audit Trail', icon: '📜' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/admin')}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  #{ticket._id.slice(-4).toUpperCase()}
                </h1>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  ticket.status === 'resolved' ? 'bg-green-100 text-green-700' :
                  ticket.status === 'escalated' ? 'bg-red-100 text-red-700' :
                  ticket.status === 'in-progress' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {ticket.status.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-1">{ticket.title}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm mb-6 overflow-x-auto">
          <div className="flex border-b border-gray-200">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Ticket Information</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm text-gray-600">Ticket ID</label>
                      <div className="text-lg font-mono font-semibold">#{ticket._id.slice(-4).toUpperCase()}</div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Category</label>
                      <div className="text-lg font-semibold capitalize">{ticket.category}</div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Priority</label>
                      <div className="mt-2">
                        <PriorityBadge score={ticket.priorityScore} />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600">Report Count</label>
                      <div className="text-lg font-semibold">
                        {ticket.frequency > 1 ? `${ticket.frequency} (Hotspot 🔥)` : '1'}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">SLA & Status</h3>
                  <div className="space-y-4">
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
                      <div className="text-xs text-gray-500 mt-1">
                        📍 {ticket.location.coordinates[1].toFixed(4)}°N, {ticket.location.coordinates[0].toFixed(4)}°E
                      </div>
                      
                      {/* Inline Map */}
                      <div className="mt-3 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                        <iframe
                          width="100%"
                          height="200"
                          frameBorder="0"
                          scrolling="no"
                          marginHeight="0"
                          marginWidth="0"
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${ticket.location.coordinates[0]-0.01},${ticket.location.coordinates[1]-0.01},${ticket.location.coordinates[0]+0.01},${ticket.location.coordinates[1]+0.01}&layer=mapnik&marker=${ticket.location.coordinates[1]},${ticket.location.coordinates[0]}`}
                          title="Problem Location Map"
                        />
                      </div>
                      
                      <button
                        onClick={() => window.open(`https://www.openstreetmap.org/?mlat=${ticket.location.coordinates[1]}&mlon=${ticket.location.coordinates[0]}&zoom=16`, '_blank')}
                        className="mt-2 text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                        Open in Full Map
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-700 leading-relaxed">{ticket.description}</p>
              </div>

              {/* AI Analysis Section - Moved from separate tab */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Generated Analysis</h3>
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-lg p-6 border border-indigo-100">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="text-3xl">🤖</div>
                    <div>
                      <h4 className="font-semibold text-gray-900">AI Classification</h4>
                      <p className="text-sm text-gray-600">Powered by MobileNet CNN</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-gray-700">Detected Category</label>
                      <div className="text-lg font-semibold capitalize">{ticket.category}</div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-700">Confidence</label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 bg-white rounded-full h-2">
                          <div className="bg-indigo-600 h-2 rounded-full" style={{width: '85%'}}></div>
                        </div>
                        <span className="text-sm font-semibold">85%</span>
                      </div>
                    </div>
                    <div className="mt-4 p-4 bg-white rounded-lg">
                      <p className="text-sm text-gray-700">{ticket.description}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Department Update Section */}
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Department Assignment</h3>
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-100">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="text-3xl">🏢</div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">Current Department</h4>
                      <p className="text-sm text-gray-600 capitalize">{ticket.department}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Change Department
                      </label>
                      <select
                        value={ticket.department}
                        onChange={async (e) => {
                          const newDepartment = e.target.value;
                          if (window.confirm(`Change department to ${newDepartment}?`)) {
                            try {
                              const user = JSON.parse(localStorage.getItem('user') || '{}');
                              await axios.patch(
                                `${API_URL}/grievances/${ticket._id}/department`,
                                {
                                  department: newDepartment,
                                  userId: user.id || user._id,
                                  userName: user.name || user.fullName,
                                  userRole: user.role,
                                  reason: `Department changed to ${newDepartment}`
                                }
                              );
                              alert('Department updated successfully!');
                              fetchTicket(); // Refresh ticket data
                            } catch (error) {
                              console.error('Error updating department:', error);
                              alert(error.response?.data?.error || 'Failed to update department');
                            }
                          }
                        }}
                        className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white text-gray-900 font-medium capitalize"
                      >
                        <option value="water">💧 Water</option>
                        <option value="sanitation">🗑️ Sanitation</option>
                        <option value="electricity">⚡ Electricity</option>
                        <option value="road">🛣️ Road</option>
                      </select>
                    </div>
                    
                    <div className="bg-white rounded-lg p-4">
                      <p className="text-xs text-gray-600">
                        <strong>Note:</strong> Changing the department will update the ticket assignment and notify relevant personnel.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => updateStatus('assigned')}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Assign
                </button>
                <button
                  onClick={() => updateStatus('in-progress')}
                  className="px-6 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition"
                >
                  In Progress
                </button>
                <button
                  onClick={() => setShowResolutionProofModal(true)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Mark Resolved with Photo
                </button>
              </div>
            </div>
          )}

          {activeTab === 'evidence' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Evidence Photos</h3>
                {ticket.images && ticket.images.length > 0 && (
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm font-semibold">
                    {ticket.images.length} {ticket.images.length === 1 ? 'Photo' : 'Photos'}
                  </span>
                )}
              </div>

              {ticket.images && ticket.images.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {ticket.images.map((image, index) => (
                    <div key={index} className="relative group">
                      <div className="relative overflow-hidden rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
                        <img
                          src={image.url}
                          alt={`Evidence ${index + 1}`}
                          className="w-full h-64 object-cover cursor-pointer"
                          onClick={() => window.open(image.url, '_blank')}
                          onError={(e) => {
                            console.error('❌ Image failed to load:', image.url);
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23ddd" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EImage Not Found%3C/text%3E%3C/svg%3E';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="absolute bottom-0 left-0 right-0 p-4">
                            <p className="text-white font-semibold text-sm">Click to view full size</p>
                            {image.uploadedAt && (
                              <p className="text-white/80 text-xs mt-1">
                                Uploaded: {new Date(image.uploadedAt).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                          </svg>
                        </div>
                      </div>
                      <div className="mt-3 text-center">
                        <span className="inline-flex items-center px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          Photo {index + 1}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-12 text-center border-2 border-dashed border-gray-300">
                  <div className="text-7xl mb-4">📸</div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">No Evidence Photos</h4>
                  <p className="text-gray-600 mb-1">No photos have been uploaded for this ticket yet</p>
                  <p className="text-sm text-gray-500">Photos uploaded by citizens will appear here</p>
                </div>
              )}

              {/* Debug Info (remove in production) */}
              {process.env.NODE_ENV === 'development' && (
                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-xs font-mono text-yellow-800">
                    <strong>Debug Info:</strong><br/>
                    Images Array: {JSON.stringify(ticket.images, null, 2)}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'assign' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Technician Assignment</h3>
              
              {/* Check if ticket is assigned */}
              {ticket.assignmentDetails && ticket.assignmentDetails.technicianId ? (
                /* Assigned Technician Card */
                <div className="bg-white rounded-2xl shadow-lg border-2 border-indigo-200 overflow-hidden">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {/* Avatar */}
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl font-bold text-indigo-600">
                          {ticket.assignmentDetails.technicianName?.charAt(0) || 'T'}
                        </div>
                        <div>
                          <h4 className="text-2xl font-bold">{ticket.assignmentDetails.technicianName}</h4>
                          <p className="text-sm opacity-90">Assigned Technician</p>
                        </div>
                      </div>
                      {/* Availability Badge - Use real-time data if available */}
                      <div className="text-right">
                        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 ${
                          getAvailabilityBadgeStyle(currentTechnicianData?.status || ticket.assignmentDetails.technicianStatus)
                        } bg-white`}>
                          <span className="text-xl">
                            {getStatusIcon(currentTechnicianData?.status || ticket.assignmentDetails.technicianStatus)}
                          </span>
                          <span className="font-bold capitalize">
                            {currentTechnicianData?.status || ticket.assignmentDetails.technicianStatus}
                          </span>
                        </div>
                        <div className="mt-2 text-xs opacity-90">
                          Active: {currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0} / {currentTechnicianData?.maxCapacity ?? ticket.assignmentDetails.maxCapacity ?? 5}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Contact Info */}
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Technician ID</p>
                        <p className="font-semibold text-gray-900">{ticket.assignmentDetails.technicianId}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Phone Number</p>
                        <p className="font-semibold text-gray-900 flex items-center gap-2">
                          <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {ticket.assignmentDetails.technicianPhone || '+91 98765 43210'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Department</p>
                        <p className="font-semibold text-gray-900 capitalize">{ticket.department}</p>
                      </div>
                    </div>

                    {/* Assignment Info & Workload */}
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Assigned Date & Time</p>
                        <p className="font-semibold text-gray-900">{formatDate(ticket.assignmentDetails.assignedAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Expected Completion</p>
                        <p className="font-semibold text-gray-900">
                          {ticket.assignmentDetails.slaDeadline 
                            ? `${ticket.assignmentDetails.slaDeadline} hours from assignment`
                            : 'Not specified'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Current Work Status</p>
                        <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold border-2 ${getStatusColor(ticket.status)}`}>
                          {ticket.status.replace('-', ' ').toUpperCase()}
                        </span>
                      </div>
                      {/* Workload Display */}
                      <div className="pt-2 border-t border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs text-gray-500">Active Assignments</p>
                          <p className="text-lg font-bold text-gray-900">
                            {currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0}
                          </p>
                        </div>
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs text-gray-500">Max Capacity</p>
                          <p className="text-lg font-bold text-gray-900">
                            {currentTechnicianData?.maxCapacity ?? ticket.assignmentDetails.maxCapacity ?? 5}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-2">Workload Progress</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-3">
                              <div 
                                className={`h-3 rounded-full transition-all ${
                                  (currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0) === 0 ? 'bg-green-500' :
                                  (currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0) < 3 ? 'bg-yellow-500' :
                                  'bg-red-500'
                                }`}
                                style={{ 
                                  width: `${((currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0) / (currentTechnicianData?.maxCapacity ?? ticket.assignmentDetails.maxCapacity ?? 5)) * 100}%` 
                                }}
                              ></div>
                            </div>
                            <span className="text-sm font-bold text-gray-700 min-w-[3rem]">
                              {currentTechnicianData?.activeAssignments ?? ticket.assignmentDetails.activeAssignments ?? 0}/{currentTechnicianData?.maxCapacity ?? ticket.assignmentDetails.maxCapacity ?? 5}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Priority & Resources */}
                  {(ticket.assignmentDetails.priority || ticket.assignmentDetails.requiredResources?.length > 0) && (
                    <div className="px-6 pb-6 space-y-4">
                      {ticket.assignmentDetails.priority && (
                        <div>
                          <p className="text-xs text-gray-500 mb-2">Priority Level</p>
                          <span className="inline-flex px-4 py-2 bg-orange-100 text-orange-800 rounded-lg font-semibold">
                            {ticket.assignmentDetails.priority}
                          </span>
                        </div>
                      )}
                      
                      {ticket.assignmentDetails.requiredResources?.length > 0 && (
                        <div>
                          <p className="text-xs text-gray-500 mb-2">Required Resources</p>
                          <div className="flex flex-wrap gap-2">
                            {ticket.assignmentDetails.requiredResources.map((resource, idx) => (
                              <span key={idx} className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-sm font-medium">
                                {resource}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {ticket.assignmentDetails.specialInstructions && (
                        <div>
                          <p className="text-xs text-gray-500 mb-2">Special Instructions</p>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                            {ticket.assignmentDetails.specialInstructions}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tracking Timeline */}
                  <div className="px-6 pb-6">
                    <p className="text-xs text-gray-500 mb-3">Work Progress Timeline</p>
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
                      <div className="space-y-4">
                        {/* Assigned */}
                        <div className="relative flex items-start gap-4">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold z-10">
                            ✓
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">Assigned</p>
                            <p className="text-xs text-gray-500">{formatDate(ticket.assignmentDetails.assignedAt)}</p>
                          </div>
                        </div>
                        
                        {/* In Progress */}
                        <div className="relative flex items-start gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold z-10 ${
                            ticket.status === 'in-progress' || ticket.status === 'resolved' 
                              ? 'bg-yellow-500 text-white' 
                              : 'bg-gray-200 text-gray-500'
                          }`}>
                            {ticket.status === 'in-progress' || ticket.status === 'resolved' ? '✓' : '○'}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">In Progress</p>
                            <p className="text-xs text-gray-500">
                              {ticket.status === 'in-progress' || ticket.status === 'resolved' ? 'Work started' : 'Pending'}
                            </p>
                          </div>
                        </div>

                        {/* Completed */}
                        <div className="relative flex items-start gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold z-10 ${
                            ticket.status === 'resolved' 
                              ? 'bg-green-500 text-white' 
                              : 'bg-gray-200 text-gray-500'
                          }`}>
                            {ticket.status === 'resolved' ? '✓' : '○'}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">Completed</p>
                            <p className="text-xs text-gray-500">
                              {ticket.status === 'resolved' 
                                ? formatDate(ticket.resolvedAt) 
                                : 'Not completed yet'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="px-6 pb-6 space-y-3">
                    {/* Escalation Warning */}
                    {(ticket.status === 'escalated' || ticket.currentLevel === 'ward-officer' || ticket.currentLevel === 'commissioner' || ticket.escalatedTo) && (
                      <div className="p-4 bg-red-50 border-2 border-red-300 rounded-lg">
                        <div className="flex items-start gap-3">
                          <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          <div className="text-left">
                            <p className="font-bold text-red-900 mb-1">⚠️ Assignment Locked - Ticket Escalated</p>
                            <p className="text-sm text-red-800">
                              This ticket has been escalated to {ticket.currentLevel?.replace('-', ' ').toUpperCase() || 'HIGHER AUTHORITY'}. 
                              Reassignment and removal are not allowed.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowAssignmentForm(true)}
                        disabled={ticket.status === 'escalated' || ticket.currentLevel === 'ward-officer' || ticket.currentLevel === 'commissioner' || ticket.escalatedTo}
                        className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-indigo-600"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                        Reassign Technician
                      </button>
                      <button
                        onClick={() => setShowRemoveConfirm(true)}
                        disabled={ticket.status === 'escalated' || ticket.currentLevel === 'ward-officer' || ticket.currentLevel === 'commissioner' || ticket.escalatedTo}
                        className="flex-1 px-6 py-3 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition font-semibold flex items-center justify-center gap-2 border-2 border-red-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-red-100"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Remove Assignment
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* No Assignment - Show Assignment Button */
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl p-8 text-center border-2 border-indigo-200">
                  <div className="text-6xl mb-4">👷</div>
                  <h4 className="text-xl font-bold text-gray-900 mb-2">No Technician Assigned</h4>
                  <p className="text-gray-600 mb-6">
                    Dispatch a technician to resolve this grievance with advanced assignment options
                  </p>
                  <button
                    onClick={() => setShowAssignmentForm(true)}
                    disabled={ticket.status === 'escalated' || ticket.currentLevel === 'ward-officer' || ticket.currentLevel === 'commissioner' || ticket.escalatedTo}
                    className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition font-bold shadow-lg hover:shadow-xl flex items-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-indigo-600 disabled:hover:to-blue-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                    Open Assignment Form
                  </button>
                  
                  {/* Escalation Warning */}
                  {(ticket.status === 'escalated' || ticket.currentLevel === 'ward-officer' || ticket.currentLevel === 'commissioner' || ticket.escalatedTo) && (
                    <div className="mt-6 p-4 bg-red-50 border-2 border-red-300 rounded-lg">
                      <div className="flex items-start gap-3">
                        <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div className="text-left">
                          <p className="font-bold text-red-900 mb-1">⚠️ Assignment Locked</p>
                          <p className="text-sm text-red-800">
                            This ticket has been escalated to higher authority ({ticket.currentLevel?.replace('-', ' ').toUpperCase() || 'HIGHER LEVEL'}). 
                            Technician assignment is not allowed.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'escalate' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Manual Escalation</h3>
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="text-4xl">🚨</div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-red-900 mb-2">Escalate for Extreme Danger</h4>
                    <p className="text-sm text-red-700 mb-4">
                      Use this option only for life-threatening situations such as live electrical wires, 
                      gas leaks, or structural collapse risks.
                    </p>
                    <button
                      onClick={() => setShowEscalateModal(true)}
                      className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
                    >
                      Escalate Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Audit Trail</h3>
              <div className="space-y-4">
                {/* Display actual audit trail from handledBy array */}
                {ticket.handledBy && ticket.handledBy.length > 0 ? (
                  ticket.handledBy.map((entry, index) => {
                    const isLast = index === ticket.handledBy.length - 1;
                    
                    // Determine icon and color based on action
                    let iconColor = 'bg-blue-100';
                    let iconTextColor = 'text-blue-600';
                    let icon = (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    );
                    
                    if (entry.action.includes('Created')) {
                      iconColor = 'bg-green-100';
                      iconTextColor = 'text-green-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />;
                    } else if (entry.action.includes('Assigned')) {
                      iconColor = 'bg-indigo-100';
                      iconTextColor = 'text-indigo-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />;
                    } else if (entry.action.includes('Resolved')) {
                      iconColor = 'bg-green-100';
                      iconTextColor = 'text-green-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />;
                    } else if (entry.action.includes('Escalated')) {
                      iconColor = 'bg-red-100';
                      iconTextColor = 'text-red-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />;
                    } else if (entry.action.includes('Progress')) {
                      iconColor = 'bg-yellow-100';
                      iconTextColor = 'text-yellow-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />;
                    } else if (entry.action.includes('Classification')) {
                      iconColor = 'bg-purple-100';
                      iconTextColor = 'text-purple-600';
                      icon = <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />;
                    }
                    
                    return (
                      <div key={index} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-10 h-10 rounded-full ${iconColor} flex items-center justify-center flex-shrink-0`}>
                            <svg className={`w-5 h-5 ${iconTextColor}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              {icon}
                            </svg>
                          </div>
                          {!isLast && <div className="w-0.5 flex-1 bg-gray-200 mt-2"></div>}
                        </div>
                        <div className={`flex-1 ${!isLast ? 'pb-8' : ''}`}>
                          <div className="font-semibold text-gray-900">{entry.action}</div>
                          <div className="text-sm text-gray-600">
                            {new Date(entry.timestamp).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                          <div className="text-sm text-gray-700 mt-1">
                            <span className="font-medium">{entry.userName}</span>
                            {entry.userRole && <span className="text-gray-500"> ({entry.userRole})</span>}
                          </div>
                          {entry.reason && (
                            <div className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 rounded-lg">
                              {entry.reason}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No audit trail entries yet
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Escalate Modal */}
      {showEscalateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Confirm Escalation</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to escalate this ticket? This will mark it as high priority 
              and notify emergency response teams.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEscalateModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleEscalate}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                Escalate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Work Assignment Form Modal */}
      {showAssignmentForm && (
        <WorkAssignmentForm
          ticket={ticket}
          onClose={() => setShowAssignmentForm(false)}
          onSuccess={(updatedTechnicianData) => {
            fetchTicket();
            if (updatedTechnicianData) {
              setCurrentTechnicianData(updatedTechnicianData);
            }
            setShowAssignmentForm(false);
          }}
        />
      )}

      {/* Resolution Proof Modal */}
      {showResolutionProofModal && (
        <ResolutionProofModal
          ticket={ticket}
          onClose={() => setShowResolutionProofModal(false)}
          onSuccess={() => {
            fetchTicket();
            setShowResolutionProofModal(false);
          }}
        />
      )}

      {/* Remove Assignment Confirmation Modal */}
      {showRemoveConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Remove Assignment?</h3>
              <p className="text-gray-600">
                Are you sure you want to remove <strong>{ticket.assignmentDetails?.technicianName}</strong> from this ticket? 
                The ticket will return to pending status.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRemoveConfirm(false)}
                className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleRemoveAssignment}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition font-semibold"
              >
                Remove Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketDetailPage;
