import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axiosInstance from '../utils/axiosConfig';
import NotificationBell from '../components/common/NotificationBell';

const CitizenDashboardEnhanced = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [grievances, setGrievances] = useState([]);
  const [filteredGrievances, setFilteredGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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
    
    fetchGrievances();
  }, []);

  useEffect(() => {
    filterGrievances();
  }, [activeFilter, searchQuery, grievances]);

  const fetchGrievances = async () => {
    try {
      // DEBUG: Check user object
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const token = localStorage.getItem('token');
      console.log('🔍 DEBUG - User object:', user);
      console.log('🔍 DEBUG - User ID:', user.id);
      console.log('🔍 DEBUG - User ID type:', typeof user.id);
      console.log('🔍 DEBUG - Token exists:', !!token);
      
      // Additional debug: Check if user.id is valid ObjectId format
      const isObjectIdFormat = /^[0-9a-fA-F]{24}$/.test(user.id);
      console.log('🔍 DEBUG - User ID is ObjectId format:', isObjectIdFormat);
      
      // Validate user session before making API call
      if (!user.id || !token) {
        console.error('❌ Invalid user session - missing user.id or token');
        alert('Your session has expired. Please login again.');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }
      
      const response = await axiosInstance.get('/city-issues/my-tickets');

      console.log('🔍 DEBUG - API Response:', response.data);
      console.log('🔍 DEBUG - Tickets count:', response.data.tickets?.length);

      if (response.data.success) {
        console.log('Grievances data:', response.data.tickets);
        if (response.data.tickets.length > 0) {
          console.log('First grievance images:', response.data.tickets[0].images);
          console.log('First grievance citizenId:', response.data.tickets[0].citizenId);
          console.log('First grievance citizenId type:', typeof response.data.tickets[0].citizenId);
        } else {
          console.log('⚠️ No tickets found for this user');
        }
        setGrievances(response.data.tickets);
      }
    } catch (error) {
      console.error('Fetch grievances error:', error);
      console.error('Error details:', error.response?.data);
      
      // Handle authentication errors
      if (error.response?.status === 401) {
        console.error('❌ Authentication failed - forcing re-login');
        alert('Your session has expired. Please login again.');
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTicket = async (ticketId, e) => {
    e.stopPropagation(); // Prevent card click navigation

    if (!window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await axiosInstance.delete(`/city-issues/${ticketId}`);

      if (response.data.success) {
        // Remove ticket from state
        setGrievances(prev => prev.filter(g => g._id !== ticketId));
        alert('Ticket deleted successfully');
      }
    } catch (error) {
      console.error('Delete ticket error:', error);
      alert(error.response?.data?.error || 'Failed to delete ticket');
    }
  };

  const filterGrievances = () => {
    let filtered = grievances;

    if (activeFilter !== 'all') {
      filtered = filtered.filter(g => g.status === activeFilter);
    }

    if (searchQuery) {
      filtered = filtered.filter(g =>
        g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        g.address.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredGrievances(filtered);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      assigned: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      'in-progress': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      resolved: 'bg-green-500/20 text-green-400 border-green-500/30',
      escalated: 'bg-red-500/20 text-red-400 border-red-500/30',
      overdue: 'bg-red-500/20 text-red-400 border-red-500/30'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  };

  const getPriorityColor = (score) => {
    if (score >= 8) return 'text-red-400';
    if (score >= 5) return 'text-yellow-400';
    return 'text-green-400';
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
    return icons[category] || '📋';
  };

  const filters = [
    { key: 'all', label: 'All', count: grievances.length },
    { key: 'pending', label: 'Pending', count: grievances.filter(g => g.status === 'pending').length },
    { key: 'in-progress', label: 'In Progress', count: grievances.filter(g => g.status === 'in-progress').length },
    { key: 'resolved', label: 'Resolved', count: grievances.filter(g => g.status === 'resolved').length },
    { key: 'escalated', label: 'Escalated', count: grievances.filter(g => g.status === 'escalated' || g.status === 'overdue').length }
  ];

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
                Citizen Dashboard
              </h1>
              <p className="text-sm text-gray-400 mt-0.5">Welcome back, {user?.fullName || user?.name || 'User'}</p>
            </div>
            <div className="flex gap-3 items-center">
              <NotificationBell />
              <button
                onClick={() => navigate('/profile')}
                className="px-4 py-2 rounded-lg border border-purple-500 text-purple-400 hover:bg-purple-500/10 transition"
              >
                👤 Profile
              </button>
              <button
                onClick={async () => {
                  try {
                    const response = await axiosInstance.get('/city-issues/debug-user');
                    console.log('🔍 DEBUG USER RESPONSE:', response.data);
                    alert('Check console for debug info');
                  } catch (error) {
                    console.error('Debug error:', error);
                    alert('Debug failed - check console');
                  }
                }}
                className="px-4 py-2 rounded-lg border border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 transition text-sm"
              >
                🐛 Debug
              </button>
              <button
                onClick={() => navigate('/map')}
                className="px-4 py-2 rounded-lg border border-indigo-500 text-indigo-400 hover:bg-indigo-500/10 transition"
              >
                🗺️ Map
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="px-4 py-2 rounded-lg border border-red-500 text-red-400 hover:bg-red-500/10 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-20 max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <button
            onClick={() => navigate('/report-city-issue')}
            className="w-full px-8 py-6 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-2xl font-bold shadow-lg shadow-cyan-500/40 hover:scale-[1.02] transition-all text-lg flex items-center justify-center gap-3"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Report New Issue
          </button>
        </div>

        <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6 shadow-lg">
          <div className="mb-6">
            <input
              type="text"
              placeholder="Search by title or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:border-cyan-500 text-white placeholder-gray-500"
            />
          </div>

          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {filters.map(filter => (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap transition ${
                  activeFilter === filter.key
                    ? 'bg-cyan-500 text-white'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {filter.label} ({filter.count})
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-gray-400">Loading your tickets...</p>
            </div>
          ) : filteredGrievances.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-20 h-20 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-400 text-lg">No tickets found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGrievances.map(grievance => (
                <div
                  key={grievance._id}
                  onClick={() => navigate(`/ticket/${grievance._id}`)}
                  className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 hover:scale-[1.02] transition-all cursor-pointer"
                >
                  {grievance.images && grievance.images.length > 0 && (
                    <img
                      src={
                        typeof grievance.images[0] === 'string' 
                          ? grievance.images[0].startsWith('http') 
                            ? grievance.images[0]
                            : `http://localhost:3000${grievance.images[0]}`
                          : grievance.images[0].url?.startsWith('http')
                            ? grievance.images[0].url
                            : `http://localhost:3000${grievance.images[0].url || ''}`
                      }
                      alt="Grievance"
                      className="w-full h-40 object-cover rounded-lg mb-4"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  )}

                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{getCategoryIcon(grievance.category)}</span>
                      <span className={`px-2 py-1 rounded text-xs border ${getStatusColor(grievance.status)}`}>
                        {grievance.status}
                      </span>
                    </div>
                    <span className={`text-sm font-bold ${getPriorityColor(grievance.priorityScore)}`}>
                      P{grievance.priorityScore}
                    </span>
                  </div>

                  <h3 className="font-bold text-lg mb-2 line-clamp-2">{grievance.title}</h3>
                  <p className="text-sm text-gray-400 mb-3 line-clamp-2">{grievance.address}</p>

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>#{grievance._id.slice(-8).toUpperCase()}</span>
                    <span>{new Date(grievance.createdAt).toLocaleDateString()}</span>
                  </div>

                  {/* Delete Button - Only for resolved tickets */}
                  {grievance.status === 'resolved' && (
                    <button
                      onClick={(e) => handleDeleteTicket(grievance._id, e)}
                      className="mt-3 w-full px-3 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Ticket
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CitizenDashboardEnhanced;
