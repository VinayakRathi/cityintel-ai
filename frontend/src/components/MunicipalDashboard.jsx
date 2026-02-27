import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import PriorityBadge from './admin/PriorityBadge';
import TicketDetailModal from './municipal/TicketDetailModal';

const API_URL = process.env.REACT_APP_API_URL;

const MunicipalDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Navigation States
  const [activeStatusTab, setActiveStatusTab] = useState('all');
  const [activeDepartment, setActiveDepartment] = useState('all');
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  
  // Get user from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      navigate('/admin-login');
    }
  }, [navigate]);

  // Fetch tickets
  useEffect(() => {
    if (user) {
      fetchTickets();
    }
  }, [user]);

  // Filter tickets when navigation changes
  useEffect(() => {
    filterTickets();
  }, [activeStatusTab, activeDepartment, tickets]);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API_URL}/grievances`);
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    if (!window.confirm('Are you sure you want to delete this ticket? This action cannot be undone.')) {
      return;
    }

    try {
      const token = user.token;
      await axios.delete(`${API_URL}/city-issues/${ticketId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      alert('Ticket deleted successfully');
      
      // Remove the deleted ticket from the state
      setTickets(prev => prev.filter(ticket => ticket._id !== ticketId));
    } catch (error) {
      console.error('Delete ticket error:', error);
      alert(error.response?.data?.error || 'Failed to delete ticket');
    }
  };

  const filterTickets = () => {
    let filtered = [...tickets];

    // Role-based filtering
    if (user?.role === 'admin' && user?.department) {
      // Admin (JE) sees only their department tickets at admin level
      filtered = filtered.filter(t => 
        t.department === user.department && 
        t.currentLevel === 'admin'
      );
    } else if (user?.role === 'ward-officer') {
      // Ward Officer sees tickets escalated to ward level
      filtered = filtered.filter(t => t.currentLevel === 'ward-officer');
    } else if (user?.role === 'commissioner') {
      // Commissioner sees tickets escalated to commissioner level
      filtered = filtered.filter(t => t.currentLevel === 'commissioner');
    }

    // Status filtering
    if (activeStatusTab !== 'all') {
      if (activeStatusTab === 'overdue') {
        filtered = filtered.filter(t => t.status === 'overdue' || t.escalationType === 'auto-sla');
      } else if (activeStatusTab === 'critical') {
        filtered = filtered.filter(t => t.escalationType === 'critical' || t.priorityScore >= 8);
      } else if (activeStatusTab === 'escalated-sent' && user?.role === 'admin') {
        filtered = filtered.filter(t => 
          t.escalatedFrom?.userRole === 'admin' && 
          t.currentLevel !== 'admin'
        );
      } else {
        filtered = filtered.filter(t => t.status === activeStatusTab);
      }
    }

    // Department filtering
    if (activeDepartment !== 'all') {
      filtered = filtered.filter(t => t.department === activeDepartment);
    }

    setFilteredTickets(filtered);
  };

  // Status tabs based on role
  const getStatusTabs = () => {
    if (user?.role === 'admin') {
      return [
        { id: 'all', label: 'All', icon: '📋' },
        { id: 'pending', label: 'Pending', icon: '⏳' },
        { id: 'assigned', label: 'Assigned', icon: '👤' },
        { id: 'in-progress', label: 'In Progress', icon: '🔧' },
        { id: 'escalated-sent', label: 'Escalated (Sent)', icon: '⬆️' },
        { id: 'resolved', label: 'Resolved', icon: '✅' }
      ];
    } else {
      // Ward Officer & Commissioner
      return [
        { id: 'all', label: 'All', icon: '📋' },
        { id: 'pending', label: 'Pending', icon: '⏳' },
        { id: 'critical', label: 'Critical', icon: '🚨' },
        { id: 'overdue', label: 'Overdue (Auto-SLA)', icon: '⚠️' },
        { id: 'resolved', label: 'Resolved', icon: '✅' }
      ];
    }
  };

  // Department filters
  const departments = [
    { id: 'all', label: 'All Departments', icon: '🏢' },
    { id: 'water', label: 'Water Supply', icon: '💧' },
    { id: 'road', label: 'Roads / Potholes', icon: '🛣️' },
    { id: 'sanitation', label: 'Waste Management', icon: '🗑️' },
    { id: 'electricity', label: 'Electricity', icon: '⚡' },
    { id: 'finance', label: 'Finance', icon: '💰' }
  ];

  const getStatusColor = (status) => {
    const colors = {
      'pending': 'bg-gray-100 text-gray-800',
      'assigned': 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      'resolved': 'bg-green-100 text-green-800',
      'escalated': 'bg-orange-100 text-orange-800',
      'overdue': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getLevelBadge = (level) => {
    const badges = {
      'citizen': { label: 'Citizen', color: 'bg-gray-100 text-gray-700' },
      'admin': { label: 'Admin (JE)', color: 'bg-blue-100 text-blue-700' },
      'ward-officer': { label: 'Ward Officer', color: 'bg-purple-100 text-purple-700' },
      'commissioner': { label: 'Commissioner', color: 'bg-red-100 text-red-700' }
    };
    return badges[level] || badges.citizen;
  };

  const getEscalationBadge = (ticket) => {
    if (ticket.escalationType === 'auto-sla') {
      return (
        <div className="flex items-center gap-2 px-3 py-1 bg-red-50 border-2 border-red-300 rounded-lg animate-pulse">
          <span className="text-red-600 font-bold">🚨 AUTO-ESCALATED</span>
          <span className="text-xs text-red-600">
            Due to inaction by {ticket.escalatedFrom?.userName || 'Previous Officer'}
          </span>
        </div>
      );
    } else if (ticket.escalationType === 'critical') {
      return (
        <div className="px-3 py-1 bg-orange-50 border border-orange-300 rounded-lg">
          <span className="text-orange-700 font-semibold">⚠️ CRITICAL ESCALATION</span>
        </div>
      );
    }
    return null;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation - Status Tabs */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-full px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Municipal Dashboard</h1>
              <p className="text-sm text-gray-600">
                {user?.name} • {user?.role?.toUpperCase()} • {user?.department?.toUpperCase()}
              </p>
            </div>
            <button
              onClick={() => {
                localStorage.clear();
                navigate('/');
              }}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Logout
            </button>
          </div>

          {/* Horizontal Status Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {getStatusTabs().map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveStatusTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
                  activeStatusTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeStatusTab === tab.id ? 'bg-white text-indigo-600' : 'bg-white text-gray-700'
                }`}>
                  {filteredTickets.filter(t => {
                    if (tab.id === 'all') return true;
                    if (tab.id === 'overdue') return t.status === 'overdue' || t.escalationType === 'auto-sla';
                    if (tab.id === 'critical') return t.escalationType === 'critical' || t.priorityScore >= 8;
                    if (tab.id === 'escalated-sent') return t.escalatedFrom?.userRole === 'admin' && t.currentLevel !== 'admin';
                    return t.status === tab.id;
                  }).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar - Department Filters */}
        <div className="w-64 bg-white border-r border-gray-200 min-h-screen sticky top-[140px] self-start">
          <div className="p-4">
            <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Departments</h3>
            <div className="space-y-1">
              {departments.map(dept => {
                // Hide departments not assigned to Admin
                if (user?.role === 'admin' && dept.id !== 'all' && dept.id !== user.department) {
                  return null;
                }
                
                const count = filteredTickets.filter(t => 
                  dept.id === 'all' ? true : t.department === dept.id
                ).length;

                return (
                  <button
                    key={dept.id}
                    onClick={() => setActiveDepartment(dept.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all ${
                      activeDepartment === dept.id
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{dept.icon}</span>
                      <span className="text-sm">{dept.label}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      activeDepartment === dept.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content - Ticket Table */}
        <div className="flex-1 p-6">
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Ticket ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Department</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Priority</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Current Level</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">SLA Deadline</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-6 py-12 text-center text-gray-500">
                        <div className="text-6xl mb-4">📭</div>
                        <p className="text-lg font-semibold">No tickets found</p>
                        <p className="text-sm">Try changing your filters</p>
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map(ticket => {
                      const levelBadge = getLevelBadge(ticket.currentLevel);
                      
                      return (
                        <tr key={ticket._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-mono font-semibold text-gray-900">
                                #{ticket._id.slice(-6).toUpperCase()}
                              </span>
                              {getEscalationBadge(ticket)}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="capitalize text-gray-700">{ticket.category}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium capitalize">
                              {ticket.department}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <PriorityBadge score={ticket.priorityScore} />
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(ticket.status)}`}>
                              {ticket.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${levelBadge.color}`}>
                              {levelBadge.label}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm">
                              <div className="font-semibold text-gray-900">{formatDate(ticket.slaDeadline)}</div>
                              {new Date() > new Date(ticket.slaDeadline) && ticket.status !== 'resolved' && (
                                <div className="text-red-600 font-bold">OVERDUE</div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => setSelectedTicketId(ticket._id)}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                              >
                                View Details
                              </button>
                              
                              {/* Delete Button - Only for resolved tickets */}
                              {ticket.status === 'resolved' && (
                                <button
                                  onClick={() => handleDeleteTicket(ticket._id)}
                                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center gap-1"
                                  title="Delete Ticket"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Detail Modal */}
      {selectedTicketId && (
        <TicketDetailModal
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
          onUpdate={fetchTickets}
        />
      )}
    </div>
  );
};

export default MunicipalDashboard;
