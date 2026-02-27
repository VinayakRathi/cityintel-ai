import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import TicketCard from "./admin/TicketCard";
import HeatmapView from "./common/HeatmapView";

const API_URL = process.env.REACT_APP_API_URL;

function AdminDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("tickets"); // 'tickets' or 'heatmap'
  const [filter, setFilter] = useState("all");
  const [heatmapFilter, setHeatmapFilter] = useState("all"); // For heatmap status filtering
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    resolved: 0,
    escalated: 0,
  });

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/");
  };

  useEffect(() => {
    fetchGrievances();
  }, [filter]);

  const fetchGrievances = async () => {
    try {
      setLoading(true);

      const params = filter !== "all" ? { status: filter } : {};
      const response = await axios.get(`${API_URL}/grievances`, { params });
      setGrievances(response.data);

      // Fetch all for stats
      const allResponse = await axios.get(`${API_URL}/grievances`);
      const all = allResponse.data;

      setStats({
        total: all.length,
        pending: all.filter((g) => g.status === "pending").length,
        inProgress: all.filter((g) => g.status === "in-progress").length,
        resolved: all.filter((g) => g.status === "resolved").length,
        escalated: all.filter((g) => g.status === "escalated").length,
      });
    } catch (error) {
      console.error("Error fetching grievances:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTicketDeleted = (deletedTicketId) => {
    // Remove the deleted ticket from the state
    setGrievances(prev => prev.filter(ticket => ticket._id !== deletedTicketId));
    
    // Update stats
    setStats(prev => ({
      ...prev,
      total: prev.total - 1,
      resolved: prev.resolved - 1
    }));
  };

  const handleTicketUpdated = () => {
    // Refresh tickets after assignment or status change
    console.log('🔄 Refreshing tickets after update...');
    fetchGrievances();
  };

  // Get heatmap tickets based on filter
  const heatmapTickets = heatmapFilter === 'all' 
    ? grievances 
    : grievances.filter(g => g.status === heatmapFilter);

  // Get city center coordinates (adjust based on your city)
  const getCityCenter = () => {
    // Default center (adjust based on your city)
    return { lat: 20.88, lng: 76.20 };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading tickets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      
      {/* Grid Background */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #1f2937 1px, transparent 1px), linear-gradient(to bottom, #1f2937 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      ></div>

      {/* Glow Effects */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      {/* Header */}
      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
                {user.department
                  ? `${user.department.charAt(0).toUpperCase() + user.department.slice(1)} Department`
                  : "Ticket Management"}
              </h1>
              <p className="text-sm text-gray-300 mt-1">
                Welcome back, {user.name || "Admin"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
             

              <button
                onClick={() => navigate("/map")}
                className="px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 rounded-lg hover:bg-cyan-500/20 transition text-sm font-medium"
              >
                🗺️ View Map
              </button>

              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/20 transition text-sm font-medium"
              >
                Logout
              </button>
            </div>

          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <StatCard title="Total Tickets" value={stats.total} />
          <StatCard title="Pending" value={stats.pending} />
          <StatCard title="In Progress" value={stats.inProgress} />
          <StatCard title="Resolved" value={stats.resolved} />
          <StatCard title="Escalated" value={stats.escalated} />
        </div>

        {/* Main Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-6 text-black">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('tickets')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'tickets'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📋 Tickets
            </button>
            <button
              onClick={() => setActiveTab('heatmap')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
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
            <div className="bg-white rounded-xl shadow-sm p-2 mb-6 overflow-x-auto text-black">
              <div className="flex gap-2 min-w-max">
                {["all", "pending", "assigned", "in-progress", "escalated", "resolved"].map(
                  (status) => (
                    <button
                      key={status}
                      onClick={() => setFilter(status)}
                      className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all ${
                        filter === status
                          ? "bg-indigo-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {status === "in-progress" ? "In Progress" : status}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Tickets */}
            {grievances.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-sm p-12 text-center text-black">
                <div className="text-6xl mb-4">📋</div>
                <h3 className="text-xl font-semibold mb-2">No tickets found</h3>
                <p>There are no tickets matching your filter criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {grievances.map((grievance) => (
                  <TicketCard 
                    key={grievance._id} 
                    ticket={grievance} 
                    onTicketDeleted={handleTicketDeleted}
                    onTicketUpdated={handleTicketUpdated}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Heatmap Tab Content */}
        {activeTab === 'heatmap' && (
          <>
            {/* Heatmap Filters */}
            <div className="bg-white rounded-xl shadow-sm p-2 mb-6 text-black">
              <div className="flex gap-2 overflow-x-auto">
                {["all", "pending", "assigned", "in-progress", "escalated"].map((status) => (
                  <button
                    key={status}
                    onClick={() => setHeatmapFilter(status)}
                    className={`px-4 py-2 rounded-lg capitalize text-sm font-medium transition-all whitespace-nowrap ${
                      heatmapFilter === status
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status === "in-progress" ? "In Progress" : status}
                  </button>
                ))}
              </div>
            </div>

            {/* Heatmap Container */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden" style={{ height: '600px' }}>
              {heatmapTickets.length === 0 ? (
                <div className="flex items-center justify-center h-full text-black">
                  <div className="text-center">
                    <div className="text-6xl mb-4">🗺️</div>
                    <h3 className="text-xl font-semibold mb-2">No tickets to display</h3>
                    <p className="text-gray-600">
                      No {heatmapFilter === 'all' ? '' : heatmapFilter} tickets found for the heatmap view.
                    </p>
                  </div>
                </div>
              ) : (
                <HeatmapView
                  tickets={heatmapTickets}
                  defaultCenter={getCityCenter()}
                  defaultZoom={13}
                  userRole={user.role}
                  userWard={user.wardNumber}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* Small Reusable Stat Card */
function StatCard({ title, value }) {
  return (
    <div className="bg-white text-black rounded-xl shadow-sm p-4">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs mt-1">{title}</div>
    </div>
  );
}

export default AdminDashboard;