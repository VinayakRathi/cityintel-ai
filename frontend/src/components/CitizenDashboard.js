import { useNavigate } from 'react-router-dom';

function CitizenDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">
      {/* Animated Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      {/* Glowing Blobs */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      {/* Header */}
      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
                Citizen Dashboard
              </h1>
              <p className="text-sm text-gray-400 mt-0.5">Welcome back, {user.name}</p>
            </div>
            <div className="flex gap-3">
             
              <button
                onClick={() => navigate('/track-ticket')}
                className="px-4 py-2 rounded-lg border border-purple-500 text-purple-400 hover:bg-purple-500/10 transition"
              >
                🎫 Track Tickets
              </button>
              <button
                onClick={() => navigate('/map')}
                className="px-4 py-2 rounded-lg border border-indigo-500 text-indigo-400 hover:bg-indigo-500/10 transition"
              >
                🗺️ View Map
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg border border-red-500 text-red-400 hover:bg-red-500/10 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-20 max-w-6xl mx-auto px-6 py-16">
        {/* Report City Issue Card */}
        <div className="bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 border border-cyan-400/20 rounded-3xl p-12 text-center backdrop-blur-md shadow-xl shadow-cyan-500/10 mb-12 hover:shadow-cyan-500/20 transition-all">
          <div className="mb-8">
            <div className="w-24 h-24 bg-gradient-to-br from-cyan-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/40">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
              Report a City Issue
            </h2>
            <p className="text-gray-300 text-lg mb-8 max-w-2xl mx-auto">
              Help improve your city by reporting issues like potholes, broken streetlights, water leaks, and more.
            </p>
          </div>
          
          <button
            onClick={() => navigate('/report-city-issue')}
            className="px-12 py-4 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-xl font-bold shadow-lg shadow-cyan-500/40 hover:scale-105 transition-all text-lg"
          >
            <span className="flex items-center gap-3 justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Report New Issue
            </span>
          </button>
        </div>

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          {/* Track Tickets Card */}
          <div 
            onClick={() => navigate('/track-ticket')}
            className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 hover:scale-105 transition-all cursor-pointer group shadow-lg hover:shadow-purple-500/20"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/40 group-hover:shadow-purple-500/60 transition">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">Track Tickets</h3>
                <p className="text-sm text-gray-400">View your reported issues</p>
              </div>
            </div>
            <p className="text-gray-300">
              Check the status of your submitted reports and see updates from the authorities.
            </p>
          </div>

          {/* View Map Card */}
          <div 
            onClick={() => navigate('/map')}
            className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 hover:scale-105 transition-all cursor-pointer group shadow-lg hover:shadow-indigo-500/20"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/40 group-hover:shadow-indigo-500/60 transition">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white">View Map</h3>
                <p className="text-sm text-gray-400">See all city issues</p>
              </div>
            </div>
            <p className="text-gray-300">
              Explore a map view of all reported issues in your city and their current status.
            </p>
          </div>
        </div>

        {/* How It Works Section */}
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 shadow-lg">
          <h3 className="text-2xl font-bold mb-6 bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
            How It Works
          </h3>
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/40">
                <span className="text-white font-bold text-lg">1</span>
              </div>
              <div>
                <p className="text-white font-semibold text-lg">Report the Issue</p>
                <p className="text-gray-300">Describe the problem, upload photos, and mark the location</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/40">
                <span className="text-white font-bold text-lg">2</span>
              </div>
              <div>
                <p className="text-white font-semibold text-lg">AI Processing</p>
                <p className="text-gray-300">Our AI analyzes and routes your report to the right department</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyan-500/40">
                <span className="text-white font-bold text-lg">3</span>
              </div>
              <div>
                <p className="text-white font-semibold text-lg">Track Progress</p>
                <p className="text-gray-300">Monitor the status and get updates until the issue is resolved</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-20 py-8 text-center text-gray-500 border-t border-white/10">
        © 2026 CityIntel AI — Smart City Grievance Intelligence Platform
      </footer>
    </div>
  );
}

export default CitizenDashboard;
