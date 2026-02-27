import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

const WorkAssignmentForm = ({ ticket, onClose, onSuccess }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [technicians, setTechnicians] = useState([]);
  const [loadingTechnicians, setLoadingTechnicians] = useState(true);
  const [technicianError, setTechnicianError] = useState(null);
  const [loadingAI, setLoadingAI] = useState(true);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [formData, setFormData] = useState({
    technicianId: '',
    technicianName: '',
    technicianStatus: '',
    priority: 'High',
    slaDeadline: '',
    requiredResources: [],
    specialInstructions: ''
  });
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Check if ticket is escalated
  const isEscalated = ticket?.status === 'escalated' || 
                      ticket?.currentLevel === 'ward-officer' || 
                      ticket?.currentLevel === 'commissioner' || 
                      ticket?.escalatedTo;

  useEffect(() => {
    fetchTechnicians();
    fetchAIAssignment();
  }, [ticket?.department]);

  const fetchAIAssignment = async () => {
    try {
      setLoadingAI(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.post(`${API_URL}/ai/assign-work`, {
        complaintType: ticket?.category || ticket?.title || 'other',
        location: ticket?.address || 'Unknown',
        description: ticket?.description || ticket?.title || '',
        impact: ticket?.impact || '',
        imageSummary: ticket?.images?.length > 0 ? 'Images provided' : ''
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('🤖 AI Assignment Response:', response.data);
      
      setAiSuggestion(response.data);
      
      // Auto-fill form with AI suggestions
      setFormData(prev => ({
        ...prev,
        priority: response.data.priority || 'High',
        slaDeadline: response.data.sla_hours?.toString() || '24',
        requiredResources: response.data.resources || [],
        specialInstructions: response.data.reason || ''
      }));
      
    } catch (error) {
      console.error('AI assignment error:', error);
      // Use defaults if AI fails
      setFormData(prev => ({
        ...prev,
        priority: 'High',
        slaDeadline: '24',
        requiredResources: []
      }));
    } finally {
      setLoadingAI(false);
    }
  };

  const fetchTechnicians = async () => {
    try {
      setLoadingTechnicians(true);
      setTechnicianError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/technicians/sorted`, {
        params: { department: ticket?.department },
        headers: { Authorization: `Bearer ${token}` }
      });
      setTechnicians(response.data);
    } catch (error) {
      console.error('Error fetching technicians:', error);
      if (error.response?.data?.error === 'INSUFFICIENT_TECHNICIANS') {
        setTechnicianError(error.response.data);
      }
    } finally {
      setLoadingTechnicians(false);
    }
  };

  // Filter technicians by status
  const availableTechnicians = technicians.filter(t => t.status === 'AVAILABLE');
  const workingTechnicians = technicians.filter(t => t.status === 'WORKING');
  const busyTechnicians = technicians.filter(t => t.status === 'BUSY');

  const filteredAvailable = availableTechnicians.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredWorking = workingTechnicians.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredBusy = busyTechnicians.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleResourceToggle = (resource) => {
    setFormData(prev => ({
      ...prev,
      requiredResources: prev.requiredResources.includes(resource)
        ? prev.requiredResources.filter(r => r !== resource)
        : [...prev.requiredResources, resource]
    }));
  };

  const handleTechnicianSelect = (tech) => {
    if (tech.isDisabled) return; // Prevent selection of busy technicians
    
    setFormData(prev => ({
      ...prev,
      technicianId: tech._id,
      technicianName: tech.name,
      technicianStatus: tech.status,
      active_count: tech.active_count,
      statusLabel: tech.statusLabel,
      statusColor: tech.statusColor
    }));
    setSearchTerm('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate technician selection
    if (!formData.technicianId) {
      alert('Please select a technician before submitting.');
      return;
    }
    
    // Validate technician can be assigned
    if (formData.active_count > 3) {
      alert('Cannot assign to busy technicians. Please select an available or working technician.');
      return;
    }
    
    setLoading(true);

    try {
      // Get current user info from localStorage
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      const token = localStorage.getItem('token');
      
      console.log('🚀 Submitting assignment:', {
        ticketId: ticket._id,
        technicianId: formData.technicianId,
        technicianName: formData.technicianName,
        priority: formData.priority,
        slaDeadline: formData.slaDeadline
      });
      
      // Update ticket with assignment details
      const response = await axios.patch(`${API_URL}/grievances/${ticket._id}/assign`, {
        technicianId: formData.technicianId,
        technicianName: formData.technicianName,
        technicianStatus: formData.technicianStatus,
        priority: formData.priority,
        slaDeadline: formData.slaDeadline,
        requiredResources: formData.requiredResources,
        specialInstructions: formData.specialInstructions,
        status: 'assigned', // Set to 'assigned' initially
        assignedByUserId: user?._id || user?.id || 'admin',
        assignedByUserName: user?.fullName || user?.name || 'Admin',
        assignedByUserRole: user?.role || 'admin'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('✅ Assignment response:', response.data);

      // Show success animation
      setShowSuccess(true);
      
      // Wait for animation then callback
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        }
        if (onClose) {
          onClose();
        }
      }, 2000);

    } catch (error) {
      console.error('❌ Error assigning technician:', error);
      console.error('Error response:', error.response?.data);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          'Failed to assign technician. Please try again.';
      
      alert(errorMessage);
      setLoading(false);
    }
  };

  const formatTicketId = (id) => {
    return `#CTY-${id?.slice(-4).toUpperCase()}`;
  };

  const getDepartmentIcon = (dept) => {
    const icons = {
      road: '🛣️',
      water: '💧',
      electricity: '⚡',
      sanitation: '🗑️',
      finance: '💰'
    };
    return icons[dept] || '📋';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Success Overlay */}
        {showSuccess && (
          <div className="absolute inset-0 bg-white bg-opacity-95 flex flex-col items-center justify-center z-50 rounded-2xl">
            <div className="animate-bounce mb-4">
              <svg className="w-24 h-24 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Technician Dispatched Successfully!</h3>
            <p className="text-gray-600">Ticket status updated to In-Progress</p>
          </div>
        )}

        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-3xl font-bold">Municipal Work Assignment</h2>
                {loadingAI ? (
                  <span className="px-3 py-1 bg-white/20 rounded-full text-xs font-semibold flex items-center gap-2 animate-pulse">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    AI Analyzing...
                  </span>
                ) : aiSuggestion?.aiAssigned ? (
                  <span className="px-3 py-1 bg-green-400 text-green-900 rounded-full text-xs font-bold flex items-center gap-1">
                    🤖 AI Assigned
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-mono bg-white/20 px-4 py-2 rounded-lg">
                  {formatTicketId(ticket?._id)}
                </span>
                <div className="text-left">
                  <p className="text-sm opacity-90">Department</p>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    <span>{getDepartmentIcon(ticket?.department)}</span>
                    {ticket?.department?.toUpperCase()}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Escalation Warning */}
          {isEscalated && (
            <div className="mb-6 p-4 bg-red-50 border-2 border-red-300 rounded-xl">
              <div className="flex items-start gap-3">
                <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <p className="font-bold text-red-900 mb-1">⚠️ Assignment Locked - Ticket Escalated</p>
                  <p className="text-sm text-red-800">
                    This ticket has been escalated to higher authority ({ticket?.currentLevel?.replace('-', ' ').toUpperCase() || 'HIGHER LEVEL'}). 
                    Technician assignment and reassignment are not allowed at this stage.
                  </p>
                  {ticket?.escalationReason && (
                    <p className="text-xs text-red-700 mt-2">
                      <strong>Reason:</strong> {ticket.escalationReason}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Technician Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">
              Select Technician <span className="text-red-500">*</span>
            </label>
            
            {/* Search Input */}
            <div className="relative mb-3">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search technician by name..."
                disabled={isEscalated}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition pl-10 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-3 top-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Selected Technician Display */}
            {formData.technicianId && (
              <div className={`mb-3 p-4 border-2 rounded-xl flex items-center justify-between ${
                formData.statusColor === 'green' ? 'bg-green-50 border-green-200' :
                formData.statusColor === 'yellow' ? 'bg-yellow-50 border-yellow-200' :
                'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                    formData.statusColor === 'green' ? 'bg-green-500' :
                    formData.statusColor === 'yellow' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}>
                    {formData.statusColor === 'green' ? '🟢' : formData.statusColor === 'yellow' ? '🟡' : '🔴'}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{formData.technicianName}</p>
                    <p className="text-xs text-gray-600">{formData.statusLabel}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ 
                    ...prev, 
                    technicianId: '', 
                    technicianName: '', 
                    technicianStatus: '', 
                    active_count: 0,
                    statusLabel: '',
                    statusColor: ''
                  }))}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Change
                </button>
              </div>
            )}

            {/* Minimum Technician Requirement Error */}
            {technicianError && (
              <div className="mb-3 p-4 bg-red-50 border-2 border-red-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div>
                    <p className="font-bold text-red-900 mb-1">Insufficient Technicians</p>
                    <p className="text-sm text-red-800">{technicianError.message}</p>
                    <p className="text-xs text-red-700 mt-2">
                      Current: {technicianError.currentCount} | Required: {technicianError.requiredCount}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Technician List */}
            {(searchTerm || !formData.technicianId) && !technicianError && !isEscalated && (
              <div className="border-2 border-gray-200 rounded-xl max-h-64 overflow-y-auto">
                {loadingTechnicians ? (
                  <div className="px-4 py-8 text-center text-gray-500">
                    <svg className="animate-spin h-8 w-8 mx-auto mb-2 text-indigo-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Loading technicians...
                  </div>
                ) : (
                  <>
                    {/* Available Technicians (Green) */}
                    {filteredAvailable.length > 0 && (
                      <div>
                        <div className="bg-green-50 px-4 py-2 border-b border-gray-200 sticky top-0">
                          <p className="text-sm font-bold text-green-800 flex items-center gap-2">
                            🟢 Available Technicians
                          </p>
                        </div>
                        {filteredAvailable.map(tech => (
                          <button
                            key={tech._id}
                            type="button"
                            onClick={() => handleTechnicianSelect(tech)}
                            className="w-full px-4 py-3 hover:bg-green-50 transition flex items-center justify-between border-b border-gray-100 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-lg">🟢</span>
                              <div>
                                <p className="font-medium text-gray-900">{tech.name}</p>
                                <p className="text-xs text-gray-600">{tech.statusLabel}</p>
                              </div>
                            </div>
                            <span className="text-xs text-green-700 bg-green-100 px-3 py-1 rounded-full font-semibold">
                              {tech.active_count} Jobs
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Working Technicians (Yellow) */}
                    {filteredWorking.length > 0 && (
                      <div>
                        <div className="bg-yellow-50 px-4 py-2 border-b border-gray-200 sticky top-0">
                          <p className="text-sm font-bold text-yellow-800 flex items-center gap-2">
                            🟡 Working Technicians
                          </p>
                        </div>
                        {filteredWorking.map(tech => (
                          <button
                            key={tech._id}
                            type="button"
                            onClick={() => handleTechnicianSelect(tech)}
                            className="w-full px-4 py-3 hover:bg-yellow-50 transition flex items-center justify-between border-b border-gray-100 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-lg">🟡</span>
                              <div>
                                <p className="font-medium text-gray-900">{tech.name}</p>
                                <p className="text-xs text-gray-600">{tech.statusLabel}</p>
                              </div>
                            </div>
                            <span className="text-xs text-yellow-700 bg-yellow-100 px-3 py-1 rounded-full font-semibold">
                              {tech.active_count} Jobs
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Busy Technicians (Red - Disabled) */}
                    {filteredBusy.length > 0 && (
                      <div>
                        <div className="bg-red-50 px-4 py-2 border-b border-gray-200 sticky top-0">
                          <p className="text-sm font-bold text-red-800 flex items-center gap-2">
                            🔴 Busy (Cannot Assign)
                          </p>
                        </div>
                        {filteredBusy.map(tech => (
                          <div
                            key={tech._id}
                            className="w-full px-4 py-3 bg-gray-50 opacity-60 cursor-not-allowed flex items-center justify-between border-b border-gray-100"
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-lg">🔴</span>
                              <div>
                                <p className="font-medium text-gray-900">{tech.name}</p>
                                <p className="text-xs text-gray-600">{tech.statusLabel}</p>
                              </div>
                            </div>
                            <span className="text-xs text-red-700 bg-red-100 px-3 py-1 rounded-full font-bold">
                              {tech.active_count} Jobs
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {filteredAvailable.length === 0 && filteredWorking.length === 0 && filteredBusy.length === 0 && !loadingTechnicians && (
                      <div className="px-4 py-8 text-center text-gray-500">
                        <svg className="w-12 h-12 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        No technicians found
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Workload Warning */}
            {formData.active_count >= 2 && formData.active_count <= 3 && (
              <div className="mt-3 p-3 bg-yellow-50 border-2 border-yellow-200 rounded-lg flex items-start gap-2">
                <svg className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-sm text-yellow-800">
                  <strong>Moderate Workload:</strong> This technician currently has {formData.active_count} active jobs.
                </p>
              </div>
            )}
          </div>

          {/* Priority */}
          <div>
            {/* AI Suggestion Info */}
            {aiSuggestion && aiSuggestion.aiAssigned && (
              <div className="mb-4 p-4 bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-xl">🤖</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-indigo-900 mb-1 flex items-center gap-2">
                      AI Assignment Recommendation
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-semibold">
                        Auto-filled
                      </span>
                    </p>
                    <p className="text-sm text-indigo-800 mb-2">{aiSuggestion.reason}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2 py-1 bg-white rounded-lg font-semibold text-indigo-700">
                        Priority: {aiSuggestion.priority}
                      </span>
                      <span className="px-2 py-1 bg-white rounded-lg font-semibold text-indigo-700">
                        SLA: {aiSuggestion.sla_hours}h
                      </span>
                      {aiSuggestion.resources?.length > 0 && (
                        <span className="px-2 py-1 bg-white rounded-lg font-semibold text-indigo-700">
                          Resources: {aiSuggestion.resources.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <label className="block text-sm font-bold text-gray-900 mb-2">
              Priority Level <span className="text-red-500">*</span>
              {aiSuggestion?.aiAssigned && (
                <span className="ml-2 text-xs text-indigo-600 font-normal">
                  (AI Suggested: {aiSuggestion.priority})
                </span>
              )}
            </label>
            <select
              required
              value={formData.priority}
              onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
              disabled={isEscalated}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="Low">🟢 Low Priority</option>
              <option value="Medium">🟡 Medium Priority</option>
              <option value="High">🟠 High Priority</option>
              <option value="Critical">🔴 Critical Priority</option>
            </select>
          </div>

          {/* SLA Deadline */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">
              SLA Deadline (Hours) <span className="text-red-500">*</span>
              {aiSuggestion?.aiAssigned && (
                <span className="ml-2 text-xs text-indigo-600 font-normal">
                  (AI Suggested: {aiSuggestion.sla_hours}h)
                </span>
              )}
            </label>
            <input
              type="number"
              required
              min="1"
              value={formData.slaDeadline}
              onChange={(e) => setFormData(prev => ({ ...prev, slaDeadline: e.target.value }))}
              placeholder="Enter hours (e.g., 24)"
              disabled={isEscalated}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1">Expected completion time in hours</p>
          </div>

          {/* Required Resources */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-3">
              Required Resources
              {aiSuggestion?.aiAssigned && aiSuggestion.resources?.length > 0 && (
                <span className="ml-2 text-xs text-indigo-600 font-normal">
                  (AI Suggested: {aiSuggestion.resources.join(', ')})
                </span>
              )}
            </label>
            <div className="space-y-2">
              {['Barricades', 'Machinery', 'Raw Materials'].map(resource => (
                <label
                  key={resource}
                  className="flex items-center gap-3 p-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer transition"
                >
                  <input
                    type="checkbox"
                    checked={formData.requiredResources.includes(resource)}
                    onChange={() => handleResourceToggle(resource)}
                    disabled={isEscalated}
                    className="w-5 h-5 text-indigo-600 rounded focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed"
                  />
                  <span className="font-medium text-gray-900">{resource}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Special Instructions */}
          <div>
            <label className="block text-sm font-bold text-gray-900 mb-2">
              Special Instructions
            </label>
            <textarea
              rows="4"
              value={formData.specialInstructions}
              onChange={(e) => setFormData(prev => ({ ...prev, specialInstructions: e.target.value }))}
              placeholder="Add additional instructions for technician..."
              disabled={isEscalated}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.technicianId || technicianError || isEscalated}
              className="flex-1 px-6 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl hover:from-indigo-700 hover:to-blue-700 transition font-bold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Dispatching...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Dispatch Technician
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WorkAssignmentForm;
