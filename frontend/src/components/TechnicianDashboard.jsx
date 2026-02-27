import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import TechnicianTicketCard from './technician/TechnicianTicketCard';
import HeatmapView from './common/HeatmapView';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

function TechnicianDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  const [tickets, setTickets] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tickets'); // 'tickets' or 'heatmap'
  const [filter, setFilter] = useState('all');
  const [heatmapFilter, setHeatmapFilter] = useState('assigned'); // 'assigned' or 'in-progress'

  useEffect(() => {
    if (!token || user.role !== 'technician') {
      navigate('/technician-login');
      return;
    }

    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    fetchProfile();
    fetchTickets();
    
    // Auto-refresh tickets every 30 seconds
    const intervalId = setInterval(() => {
      console.log('🔄 Auto-refreshing tickets...');
      fetchTickets();
    }, 30000);
    
    // Cleanup interval on unmount
    return () => clearInterval(intervalId);
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/technicians/profile`);
      console.log('👤 Technician profile:', response.data);
      setProfile(response.data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      // Fallback: use user data from localStorage
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      setProfile({
        name: storedUser.name || 'Technician',
        department: storedUser.department || 'general',
        active_task_count: 0
      });
    }
  };

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/technician/tickets/assigned`);
      console.log('📋 Assigned tickets:', response.data);
      setTickets(response.data);
      
      // Update profile with actual ticket count
      setProfile(prev => ({
        ...prev,
        active_task_count: response.data.length
      }));
    } catch (error) {
      console.error('Error fetching tickets:', error);
      // Show error message to user
      if (error.response?.status === 401) {
        alert('Session expired. Please login again.');
        navigate('/technician-login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    navigate('/');
  };

  const filteredTickets = filter === 'all' 
    ? tickets 
    : tickets.filter(t => t.status === filter);

  // Heatmap filtered tickets
  const heatmapTickets = tickets.filter(t => t.status === heatmapFilter);

  // Get ward center coordinates (default to city center if not available)
  const getWardCenter = () => {
    if (profile?.wardCenter) {
      return profile.wardCenter;
    }
    // Default center (adjust based on your city)
    return { lat: 20.88, lng: 76.20 };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Technician Dashboard
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Welcome back, {profile?.name || user.name}
              </p>
              <p className="text-xs text-gray-500">
                {profile?.department && `${profile.department.charAt(0).toUpperCase() + profile.department.slice(1)} Department`}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg font-semibold">
                Active Tasks: {profile?.active_task_count || 0}
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <StatCard 
            title="Total Assigned" 
            value={tickets.length} 
            icon="📋"
            color="bg-blue-500"
          />
          <StatCard 
            title="Assigned" 
            value={tickets.filter(t => t.status === 'assigned').length} 
            icon="📌"
            color="bg-yellow-500"
          />
          <StatCard 
            title="In Progress" 
            value={tickets.filter(t => t.status === 'in-progress').length} 
            icon="⚙️"
            color="bg-orange-500"
          />
          <StatCard 
            title="Workload" 
            value={profile?.active_task_count >= 5 ? 'Full' : 'Available'} 
            icon={profile?.active_task_count >= 5 ? '🔴' : '🟢'}
            color={profile?.active_task_count >= 5 ? 'bg-red-500' : 'bg-green-500'}
          />
        </div>

        {/* Main Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('tickets')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'tickets'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📋 Tickets
            </button>
            <button
              onClick={() => setActiveTab('heatmap')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'heatmap'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🗺️ Heatmap
            </button>
          </div>
        </div>

        {/* Tickets Tab Content */}
        {activeTab === 'tickets' && (
          <>
            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
              <div className="flex gap-2 overflow-x-auto">
                {['all', 'assigned', 'in-progress'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition whitespace-nowrap ${
                      filter === status
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status === 'in-progress' ? 'In Progress' : status}
                  </button>
                ))}
              </div>
            </div>

            {/* Tickets */}
            {filteredTickets.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
                <div className="text-6xl mb-4">✅</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No tasks found</h3>
                <p className="text-gray-600">
                  {filter === 'all' 
                    ? 'You have no assigned tasks at the moment.' 
                    : `No tasks with status "${filter}"`}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredTickets.map((ticket) => (
                  <TechnicianTicketCard 
                    key={ticket._id} 
                    ticket={ticket}
                    onUpdate={fetchTickets}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Heatmap Tab Content */}
        {activeTab === 'heatmap' && (
          <>
            {/* Heatmap Sub-tabs */}
            <div className="bg-white rounded-xl shadow-sm p-2 mb-6">
              <div className="flex gap-2">
                <button
                  onClick={() => setHeatmapFilter('assigned')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    heatmapFilter === 'assigned'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Assigned
                </button>
                <button
                  onClick={() => setHeatmapFilter('in-progress')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    heatmapFilter === 'in-progress'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  In Progress
                </button>
              </div>
            </div>

            {/* Heatmap Container */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden" style={{ height: '600px' }}>
              {heatmapTickets.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">🗺️</div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No tickets to display</h3>
                    <p className="text-gray-600">
                      No {heatmapFilter} tickets found for the heatmap view.
                    </p>
                  </div>
                </div>
              ) : (
                <HeatmapView
                  tickets={heatmapTickets}
                  defaultCenter={getWardCenter()}
                  defaultZoom={14}
                  userRole="technician"
                  userWard={profile?.wardNumber}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-xs text-gray-600 mt-1">{title}</div>
        </div>
        <div className={`${color} text-white p-3 rounded-lg text-2xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export default TechnicianDashboard;
