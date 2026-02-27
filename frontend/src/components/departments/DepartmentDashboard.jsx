import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import TicketCard from '../admin/TicketCard';
import HeatmapView from '../common/HeatmapView';

const API_URL = process.env.REACT_APP_API_URL;

const DepartmentDashboard = () => {
  const { department } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [activeView, setActiveView] = useState('tickets'); // 'tickets' or 'heatmap'
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    escalated: 0
  });

  // Department info
  const departmentInfo = {
    road: { name: 'Road Department', icon: '🛣️', color: 'blue' },
    water: { name: 'Water Department', icon: '💧', color: 'cyan' },
    electricity: { name: 'Electricity Department', icon: '⚡', color: 'yellow' },
    sanitation: { name: 'Sanitation Department', icon: '🗑️', color: 'green' },
    finance: { name: 'Finance Department', icon: '💰', color: 'purple' }
  };

  const currentDept = departmentInfo[department] || departmentInfo.road;

  useEffect(() => {
    // Verify user has access to this department
    if (user.role !== 'admin' || user.department !== department) {
      navigate('/admin-login');
      return;
    }
    fetchGrievances();
  }, [filter, department, user, navigate]);

  const fetchGrievances = async () => {
    try {
      const params = { department }; // Filter by department field
      if (filter !== 'all') {
        params.status = filter;
      }
      
      const response = await axios.get(`${API_URL}/grievances`, { params });
      
      setGrievances(response.data);
      
      // Calculate stats
      setStats({
        total: response.data.length,
        pending: response.data.filter(g => g.status === 'pending').length,
        inProgress: response.data.filter(g => g.status === 'in-progress').length,
        resolved: response.data.filter(g => g.status === 'resolved').length,
        escalated: response.data.filter(g => g.status === 'escalated').length
      });
    } catch (error) {
      console.error('Error fetching grievances:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading department dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{currentDept.icon}</span>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                    {currentDept.name}
                  </h1>
                  <p className="text-sm text-gray-600 mt-1">Welcome, {user.name}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium"
              >
                Home
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* View Toggle Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveView('tickets')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition ${
                activeView === 'tickets'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📋 Tickets
            </button>
            <button
              onClick={() => setActiveView('heatmap')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition ${
                activeView === 'heatmap'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🗺️ Heatmap
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-xs text-gray-600 mt-1">Total Tickets</div>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl shadow-sm p-4 border border-gray-200">
            <div className="text-2xl font-bold text-gray-700">{stats.pending}</div>
            <div className="text-xs text-gray-600 mt-1">Pending</div>
          </div>
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl shadow-sm p-4 border border-yellow-200">
            <div className="text-2xl font-bold text-yellow-700">{stats.inProgress}</div>
            <div className="text-xs text-yellow-600 mt-1">In Progress</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl shadow-sm p-4 border border-green-200">
            <div className="text-2xl font-bold text-green-700">{stats.resolved}</div>
            <div className="text-xs text-green-600 mt-1">Resolved</div>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl shadow-sm p-4 border border-red-200">
            <div className="text-2xl font-bold text-red-700">{stats.escalated}</div>
            <div className="text-xs text-red-600 mt-1">Escalated</div>
          </div>
        </div>

        {/* Filter Tabs */}
        {activeView === 'tickets' && (
          <div className="bg-white rounded-xl shadow-sm p-2 mb-6 overflow-x-auto">
            <div className="flex gap-2 min-w-max">
              {['all', 'pending', 'assigned', 'in-progress', 'escalated', 'resolved'].map(status => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all ${
                    filter === status 
                      ? 'bg-indigo-600 text-white shadow-md' 
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {status === 'in-progress' ? 'In Progress' : status}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tickets View */}
        {activeView === 'tickets' && (
          <>
            {grievances.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
                <div className="text-6xl mb-4">{currentDept.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No tickets found</h3>
                <p className="text-gray-600">
                  There are no tickets for {currentDept.name} matching your filter criteria.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {grievances.map(grievance => (
                  <TicketCard key={grievance._id} ticket={grievance} />
                ))}
              </div>
            )}
          </>
        )}

        {/* Heatmap View */}
        {activeView === 'heatmap' && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden" style={{ height: '600px' }}>
            {grievances.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="text-6xl mb-4">{currentDept.icon}</div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No tickets to display</h3>
                  <p className="text-gray-600">
                    No tickets found for the heatmap view.
                  </p>
                </div>
              </div>
            ) : (
              <HeatmapView
                tickets={grievances}
                defaultCenter={[20.7515, 75.7139]}
                defaultZoom={13}
                userRole="admin"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentDashboard;
