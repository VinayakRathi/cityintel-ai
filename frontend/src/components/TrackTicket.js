import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL;

function TrackTicket() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackTicket, setFeedbackTicket] = useState(null);
  const [feedback, setFeedback] = useState({
    rating: 0,
    comment: '',
    wouldRecommend: null
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [resolvedNotifications, setResolvedNotifications] = useState([]);

  useEffect(() => {
    // Check if user object has valid id field
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    
    if (!storedUser.id || !token) {
      console.warn('⚠️ Invalid user session detected. Forcing re-login...');
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      navigate('/login');
      return;
    }
    
    loadMyTickets();
    
    // Check for resolved tickets every 30 seconds
    const interval = setInterval(() => {
      checkForResolvedTickets();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const checkForResolvedTickets = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/city-issues/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const userTickets = response.data.tickets;
        
        // Find newly resolved tickets (resolved in last 24 hours without feedback)
        const newlyResolved = userTickets.filter(ticket => 
          ticket.status === 'resolved' && 
          ticket.resolvedAt &&
          !ticket.feedback &&
          (new Date() - new Date(ticket.resolvedAt)) < 24 * 60 * 60 * 1000
        );
        
        if (newlyResolved.length > 0) {
          setResolvedNotifications(newlyResolved);
        }
      }
    } catch (err) {
      console.error('Error checking for resolved tickets:', err);
    }
  };

  const loadMyTickets = async () => {
    setLoading(true);
    setError('');
    setSearchQuery('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/city-issues/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        const userTickets = response.data.tickets;
        
        // Sort by creation date (newest first)
        userTickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        setTickets(userTickets);
        
        if (userTickets.length === 0) {
          setError('You have not submitted any tickets yet. Report a grievance to get started!');
        }
        
        // Check for resolved tickets
        checkForResolvedTickets();
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
      setError('Error fetching tickets: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async () => {
    if (feedback.rating === 0) {
      alert('Please provide a rating');
      return;
    }
    
    setSubmittingFeedback(true);
    
    try {
      await axios.patch(`${API_URL}/grievances/${feedbackTicket._id}/feedback`, {
        feedback: {
          rating: feedback.rating,
          comment: feedback.comment,
          wouldRecommend: feedback.wouldRecommend,
          submittedAt: new Date()
        }
      });
      
      // Remove from notifications
      setResolvedNotifications(prev => 
        prev.filter(t => t._id !== feedbackTicket._id)
      );
      
      // Reset feedback form
      setFeedback({ rating: 0, comment: '', wouldRecommend: null });
      setShowFeedbackModal(false);
      setFeedbackTicket(null);
      
      // Reload tickets
      loadMyTickets();
      
      alert('Thank you for your feedback!');
    } catch (err) {
      alert('Error submitting feedback: ' + err.message);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleDeleteTicket = async (ticketId, e) => {
    if (e) e.stopPropagation(); // Prevent card expansion

    if (!window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_URL}/city-issues/${ticketId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // Remove ticket from state
        setTickets(prev => prev.filter(t => t._id !== ticketId));
        alert('Ticket deleted successfully');
      }
    } catch (error) {
      console.error('Delete ticket error:', error);
      alert(error.response?.data?.error || 'Failed to delete ticket');
    }
  };

  const openFeedbackModal = (ticket) => {
    setFeedbackTicket(ticket);
    setShowFeedbackModal(true);
    setFeedback({ rating: 0, comment: '', wouldRecommend: null });
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  const searchTickets = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/city-issues/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data.success) {
        let userTickets = response.data.tickets;

        // If search query exists, filter by ID or title
        if (searchQuery.trim()) {
          userTickets = userTickets.filter(ticket => 
            ticket._id.includes(searchQuery) || 
            ticket.title.toLowerCase().includes(searchQuery.toLowerCase())
          );
        }
        
        setTickets(userTickets);
        
        if (userTickets.length === 0 && searchQuery.trim()) {
          setError('No tickets found matching your search');
        } else if (response.data.tickets.length === 0) {
          setError('You have not submitted any tickets yet');
        }
      }
    } catch (err) {
      console.error('Error searching tickets:', err);
      setError('Error fetching tickets: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'resolved': return 'bg-green-100 text-green-800 border-green-300';
      case 'in-progress': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'assigned': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'escalated': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getPriorityColor = (score) => {
    if (score >= 8) return 'text-red-600';
    if (score >= 6) return 'text-orange-600';
    if (score >= 4) return 'text-yellow-600';
    return 'text-green-600';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      {/* Glowing Blobs */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      {/* Resolved Ticket Notifications */}
      {resolvedNotifications.length > 0 && (
        <div className="fixed top-4 right-4 z-50 space-y-3 max-w-md">
          {resolvedNotifications.map((ticket) => (
            <div
              key={ticket._id}
              className="bg-white/5 backdrop-blur-xl border-2 border-green-500 rounded-xl shadow-2xl p-4 animate-bounce"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-white mb-1">Problem Resolved! 🎉</h4>
                  <p className="text-sm text-gray-300 mb-3">{ticket.title}</p>
                  <button
                    onClick={() => openFeedbackModal(ticket)}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold text-sm"
                  >
                    Share Your Feedback
                  </button>
                </div>
                <button
                  onClick={() => setResolvedNotifications(prev => prev.filter(t => t._id !== ticket._id))}
                  className="text-gray-400 hover:text-gray-200"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="relative z-20 bg-white/5 backdrop-blur-xl shadow-lg border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">Track Your Tickets</h1>
              <p className="text-sm text-gray-300 mt-1">Welcome back, {user.name}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 bg-white/10 text-gray-200 rounded-lg hover:bg-white/20 transition text-sm font-medium backdrop-blur-sm border border-white/10"
              >
                Home
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-lg hover:scale-105 transition text-sm font-medium shadow-lg shadow-cyan-500/30"
              >
                Report Grievance
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500/80 text-white rounded-lg hover:bg-red-600 transition text-sm font-medium backdrop-blur-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search Section */}
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl shadow-lg p-6 border border-white/10 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-white">My Tickets</h2>
              <p className="text-sm text-gray-300">View all your submitted tickets or search by ID/title</p>
            </div>
            <button
              onClick={loadMyTickets}
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:scale-105 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-lg shadow-purple-500/30"
            >
              Load All My Tickets
            </button>
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && searchTickets()}
              placeholder="Search by ticket ID or title (optional)..."
              className="flex-1 px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 backdrop-blur-sm transition"
            />
            <button
              onClick={searchTickets}
              disabled={loading}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-600 text-white rounded-xl hover:scale-105 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-cyan-500/30"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Loading...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mt-4 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-100 text-sm backdrop-blur-sm">
              {error}
            </div>
          )}
        </div>

        {/* Results Section */}
        {tickets.length > 0 && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl shadow-lg p-6 border border-white/10">
            <h3 className="text-lg font-bold text-white mb-4">
              Found {tickets.length} ticket{tickets.length !== 1 ? 's' : ''}
            </h3>

            <div className="space-y-4">
              {tickets.map((ticket) => (
                <div
                  key={ticket._id}
                  className="border-2 border-white/10 bg-white/5 rounded-xl p-5 hover:border-cyan-500/50 transition cursor-pointer backdrop-blur-sm"
                  onClick={() => setSelectedTicket(selectedTicket?._id === ticket._id ? null : ticket)}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-2">
                        <div className={`px-3 py-1 rounded-lg text-xs font-bold border-2 ${getStatusColor(ticket.status)}`}>
                          {ticket.status.toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-bold text-white text-lg">{ticket.title}</h4>
                          <p className="text-sm text-gray-300 mt-1">ID: {ticket._id}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                        <div>
                          <p className="text-xs text-gray-400">Priority Score</p>
                          <p className={`text-2xl font-bold ${getPriorityColor(ticket.priorityScore)}`}>
                            {ticket.priorityScore}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Department</p>
                          <p className="text-sm font-semibold text-white capitalize">{ticket.department}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Severity</p>
                          <p className="text-sm font-semibold text-white">{ticket.severity}/5</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Created</p>
                          <p className="text-sm font-semibold text-white">
                            {new Date(ticket.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    <button className="text-cyan-400 hover:text-cyan-300">
                      <svg 
                        className={`w-6 h-6 transition-transform ${selectedTicket?._id === ticket._id ? 'rotate-180' : ''}`}
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>

                  {/* Expanded Details */}
                  {selectedTicket?._id === ticket._id && (
                    <div className="mt-4 pt-4 border-t-2 border-white/10 space-y-4">
                      {/* Tracking Timeline */}
                      <div className="bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 rounded-xl p-4 border-2 border-indigo-500/30 backdrop-blur-sm">
                        <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                          <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                          Tracking Timeline
                        </h4>
                        
                        <div className="space-y-3">
                          {/* Created */}
                          <div className="flex gap-3">
                            <div className="flex flex-col items-center">
                              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                              {ticket.status !== 'pending' && <div className="w-0.5 h-8 bg-green-500"></div>}
                            </div>
                            <div className="flex-1 pb-2">
                              <p className="font-semibold text-white">Ticket Created</p>
                              <p className="text-xs text-gray-300">{formatDate(ticket.createdAt)}</p>
                            </div>
                          </div>

                          {/* Assigned */}
                          {(ticket.status === 'assigned' || ticket.status === 'in-progress' || ticket.status === 'resolved') && (
                            <div className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                                {(ticket.status === 'in-progress' || ticket.status === 'resolved') && <div className="w-0.5 h-8 bg-blue-500"></div>}
                              </div>
                              <div className="flex-1 pb-2">
                                <p className="font-semibold text-white">Technician Assigned</p>
                                <p className="text-xs text-gray-300">{ticket.assignedTo || 'Assigned'}</p>
                                {ticket.assignmentDetails?.assignedAt && (
                                  <p className="text-xs text-gray-400">{formatDate(ticket.assignmentDetails.assignedAt)}</p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* In Progress */}
                          {(ticket.status === 'in-progress' || ticket.status === 'resolved') && (
                            <div className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center">
                                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                                {ticket.status === 'resolved' && <div className="w-0.5 h-8 bg-yellow-500"></div>}
                              </div>
                              <div className="flex-1 pb-2">
                                <p className="font-semibold text-white">Work In Progress</p>
                                <p className="text-xs text-gray-300">Technician is working on the issue</p>
                              </div>
                            </div>
                          )}

                          {/* Resolved */}
                          {ticket.status === 'resolved' && (
                            <div className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center">
                                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-green-400">Problem Resolved!</p>
                                <p className="text-xs text-gray-300">{formatDate(ticket.resolvedAt)}</p>
                              </div>
                            </div>
                          )}

                          {/* Pending State */}
                          {ticket.status === 'pending' && (
                            <div className="flex gap-3">
                              <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center animate-pulse">
                                  <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </div>
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-gray-300">Awaiting Assignment</p>
                                <p className="text-xs text-gray-400">Your ticket is being reviewed</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-gray-400 mb-1">Description</p>
                        <p className="text-sm text-gray-200">{ticket.description}</p>
                      </div>
                      
                      {/* Images Section */}
                      {ticket.images && ticket.images.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-2">Evidence Photos ({ticket.images.length})</p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {ticket.images.map((image, index) => (
                              <div key={index} className="relative group">
                                <img
                                  src={image.url || image}
                                  alt={`Evidence ${index + 1}`}
                                  className="w-full h-32 object-cover rounded-lg border-2 border-cyan-500/30 hover:border-cyan-500 transition cursor-pointer"
                                  onClick={() => window.open(image.url || image, '_blank')}
                                  onError={(e) => {
                                    e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23333" width="200" height="200"/%3E%3Ctext fill="%23999" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EImage Not Found%3C/text%3E%3C/svg%3E';
                                  }}
                                />
                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-lg">
                                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                                  </svg>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-1">Location</p>
                          <p className="text-sm text-gray-200">{ticket.address}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-1">Coordinates</p>
                          <p className="text-sm text-gray-200">
                            {ticket.location.coordinates[1].toFixed(4)}°N, {ticket.location.coordinates[0].toFixed(4)}°E
                          </p>
                        </div>
                      </div>

                      {ticket.assignedTo && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-1">Assigned To</p>
                          <p className="text-sm text-gray-200">{ticket.assignedTo}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-semibold text-gray-400 mb-1">SLA Deadline</p>
                          <p className="text-sm text-gray-200">{formatDate(ticket.slaDeadline)}</p>
                        </div>
                        {ticket.resolvedAt && (
                          <div>
                            <p className="text-xs font-semibold text-gray-400 mb-1">Resolved At</p>
                            <p className="text-sm text-green-400 font-semibold">{formatDate(ticket.resolvedAt)}</p>
                          </div>
                        )}
                      </div>

                      {ticket.status === 'resolved' && (
                        <div className="bg-green-500/20 border-2 border-green-500 rounded-lg p-4 backdrop-blur-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <svg className="w-6 h-6 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <div>
                                <p className="font-bold text-green-300">Ticket Resolved!</p>
                                <p className="text-sm text-green-200">This issue has been successfully resolved.</p>
                              </div>
                            </div>
                            {!ticket.feedback && (
                              <button
                                onClick={() => openFeedbackModal(ticket)}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold text-sm whitespace-nowrap"
                              >
                                Give Feedback
                              </button>
                            )}
                          </div>
                          {ticket.feedback && (
                            <div className="mt-3 pt-3 border-t border-green-400/30">
                              <p className="text-sm text-green-300 font-semibold">✓ Feedback submitted - Thank you!</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Delete Button - Only for resolved tickets */}
                      {ticket.status === 'resolved' && (
                        <button
                          onClick={(e) => handleDeleteTicket(ticket._id, e)}
                          className="w-full px-4 py-3 bg-red-500/20 text-red-400 border-2 border-red-500/30 rounded-lg hover:bg-red-500/30 transition font-semibold flex items-center justify-center gap-2"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete Ticket
                          </button>
                        )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && tickets.length === 0 && !error && (
          <div className="bg-white/5 backdrop-blur-xl rounded-2xl shadow-lg p-12 border border-white/10 text-center">
            <svg className="w-20 h-20 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className="text-xl font-bold text-white mb-2">No Tickets Yet</h3>
            <p className="text-gray-300 mb-4">Search for a ticket using ID or title to track its status</p>
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && feedbackTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-6 rounded-t-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Share Your Feedback</h2>
                  <p className="text-sm opacity-90">Help us improve our service</p>
                </div>
                <button
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setFeedbackTicket(null);
                    setFeedback({ rating: 0, comment: '', wouldRecommend: null });
                  }}
                  className="text-white hover:bg-white/20 rounded-lg p-2 transition"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Ticket Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">Ticket</p>
                <p className="font-semibold text-gray-900">{feedbackTicket.title}</p>
                <p className="text-xs text-gray-500 mt-1">ID: {feedbackTicket._id}</p>
              </div>

              {/* Rating */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  How satisfied are you with the resolution? <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFeedback(prev => ({ ...prev, rating: star }))}
                      className="transition-transform hover:scale-110"
                    >
                      <svg
                        className={`w-12 h-12 ${
                          star <= feedback.rating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                        />
                      </svg>
                    </button>
                  ))}
                </div>
                {feedback.rating > 0 && (
                  <p className="text-center text-sm text-gray-600 mt-2">
                    {feedback.rating === 5 && '⭐ Excellent!'}
                    {feedback.rating === 4 && '😊 Very Good'}
                    {feedback.rating === 3 && '🙂 Good'}
                    {feedback.rating === 2 && '😐 Fair'}
                    {feedback.rating === 1 && '😞 Poor'}
                  </p>
                )}
              </div>

              {/* Would Recommend */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-3">
                  Would you recommend our service?
                </label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setFeedback(prev => ({ ...prev, wouldRecommend: true }))}
                    className={`flex-1 px-4 py-3 rounded-xl border-2 transition ${
                      feedback.wouldRecommend === true
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-200 hover:border-green-300'
                    }`}
                  >
                    <span className="text-2xl mb-1 block">👍</span>
                    <span className="font-semibold">Yes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedback(prev => ({ ...prev, wouldRecommend: false }))}
                    className={`flex-1 px-4 py-3 rounded-xl border-2 transition ${
                      feedback.wouldRecommend === false
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-gray-200 hover:border-red-300'
                    }`}
                  >
                    <span className="text-2xl mb-1 block">👎</span>
                    <span className="font-semibold">No</span>
                  </button>
                </div>
              </div>

              {/* Comment */}
              <div>
                <label className="block text-sm font-bold text-gray-900 mb-2">
                  Additional Comments (Optional)
                </label>
                <textarea
                  rows="4"
                  value={feedback.comment}
                  onChange={(e) => setFeedback(prev => ({ ...prev, comment: e.target.value }))}
                  placeholder="Tell us more about your experience..."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                onClick={submitFeedback}
                disabled={submittingFeedback || feedback.rating === 0}
                className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submittingFeedback ? (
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
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Submit Feedback
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrackTicket;
