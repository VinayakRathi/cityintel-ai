import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import axios from 'axios';

const HomePage = () => {
  const navigate = useNavigate();
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen bg-[#0b1120] text-white relative overflow-hidden">

      {/* ===== Animated Grid Background ===== */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>

      {/* ===== Glowing Blobs ===== */}
      <div className="absolute top-32 left-20 w-96 h-96 bg-indigo-600 rounded-full blur-[140px] opacity-20"></div>
      <div className="absolute bottom-32 right-20 w-96 h-96 bg-cyan-500 rounded-full blur-[140px] opacity-20"></div>

      {/* ================= NAVBAR ================= */}
      <nav className="relative z-20 backdrop-blur-xl bg-white/5 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-center h-16">
            
            <h1 className="text-2xl font-bold tracking-wider bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
              CityIntel AI
            </h1>

            <div className="flex gap-4">
              <button
                onClick={() => navigate("/technician-login")}
                className="px-6 py-2 rounded-lg border border-purple-500 hover:bg-purple-500/10 transition text-purple-400 hover:text-white"
              >
                Technician
              </button>

              <button
                onClick={() => navigate("/login")}
                className="px-6 py-2 rounded-lg border border-cyan-500 hover:bg-cyan-500/10 transition text-cyan-400 hover:text-white"
              >
                Login
              </button>

              <button
                onClick={() => navigate("/register")}
                className="px-6 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 hover:scale-105 transition shadow-lg shadow-cyan-500/30"
              >
                Register
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <section className="relative z-20 py-28 px-6 text-center">
        <div className="max-w-5xl mx-auto">

          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight mb-6">
            Smart City
            <span className="block bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
              AI Grievance Intelligence
            </span>
          </h1>

          <p className="text-gray-300 text-lg md:text-xl max-w-3xl mx-auto mb-12">
            Transforming urban complaint management into a real-time
            AI-powered civic intelligence platform with geospatial analytics,
            predictive prioritization, and automated accountability.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-6">
            <button
              onClick={() => navigate("/report-city-issue")}
              className="px-10 py-4 rounded-xl bg-cyan-500 hover:bg-cyan-600 transition shadow-xl shadow-cyan-500/40 font-semibold"
            >
              Report City Issue
            </button>

            <button
              onClick={() => navigate("/map")}
              className="px-10 py-4 rounded-xl border border-cyan-400 text-cyan-400 hover:bg-cyan-500/10 transition font-semibold"
            >
              Explore Smart Map
            </button>
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section className="relative z-20 py-24 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-10">

          {[
            {
              title: "AI Vision Detection",
              desc: "Deep learning automatically classifies infrastructure issues from citizen-submitted images.",
            },
            {
              title: "Geo-Spatial Intelligence",
              desc: "500m smart clustering creates dynamic urban incident hotspots.",
            },
            {
              title: "Automated SLA Engine",
              desc: "Severity + Frequency scoring triggers real-time escalation workflows.",
            },
          ].map((item, index) => (
            <div
              key={index}
              className="bg-white/5 backdrop-blur-lg border border-white/10 p-8 rounded-2xl hover:scale-105 transition shadow-lg"
            >
              <h3 className="text-xl font-bold mb-4 text-cyan-400">
                {item.title}
              </h3>
              <p className="text-gray-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= STATS DASHBOARD STYLE ================= */}
      <section className="relative z-20 py-20 px-6">
        <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-8">

          {[
            { value: "AI-Powered", label: "Image Recognition" },
            { value: "500m", label: "Cluster Radius" },
            { value: "24hr", label: "Priority SLA" },
            { value: "Real-Time", label: "Urban Dashboard" },
          ].map((stat, index) => (
            <div
              key={index}
              className="bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 border border-cyan-400/20 rounded-2xl p-8 text-center backdrop-blur-md hover:shadow-cyan-500/20 hover:shadow-xl transition"
            >
              <h3 className="text-3xl font-bold text-cyan-400">
                {stat.value}
              </h3>
              <p className="text-gray-400 mt-2">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="relative z-20 py-24 text-center px-6">
        <h2 className="text-4xl font-bold mb-6">
          Building the Future of Urban Governance
        </h2>
        <p className="text-gray-400 mb-10 text-lg">
          Empower citizens. Enable departments. Transform cities with AI.
        </p>
        <button
          onClick={() => navigate("/login")}
          className="px-12 py-4 bg-gradient-to-r from-cyan-500 to-indigo-600 rounded-xl font-semibold shadow-lg shadow-indigo-500/30 hover:scale-105 transition"
        >
          Start Smart Reporting
        </button>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="relative z-20 py-8 text-center text-gray-500 border-t border-white/10">
        © 2026 CityIntel AI — Smart City Grievance Intelligence Platform
      </footer>

      {/* ================= REGISTRATION MODAL ================= */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 relative">
            
            {/* Close Button */}
            <button
              onClick={() => {
                setShowRegisterModal(false);
                setError('');
                setFormData({ fullName: '', email: '', password: '', confirmPassword: '' });
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">
                CityIntel AI
              </h1>
              <p className="text-gray-600">
                Create your account
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                <p className="font-semibold">Error:</p>
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Google Sign-In */}
            <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
              <div className="mb-6">
                <GoogleLogin
                  onSuccess={async (credentialResponse) => {
                    try {
                      setLoading(true);
                      setError('');
                      const response = await axios.post('http://localhost:3000/api/auth/google', {
                        credential: credentialResponse.credential
                      });
                      
                      localStorage.setItem('token', response.data.token);
                      localStorage.setItem('user', JSON.stringify(response.data.user));
                      navigate('/dashboard');
                    } catch (err) {
                      setError(err.response?.data?.error || 'Google sign-in failed');
                    } finally {
                      setLoading(false);
                    }
                  }}
                  onError={() => {
                    setError('Google sign-in failed. Please try again.');
                  }}
                  useOneTap
                  theme="outline"
                  size="large"
                  text="signup_with"
                  width="100%"
                />
              </div>
            </GoogleOAuthProvider>

            {/* Divider */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500 font-medium">OR</span>
              </div>
            </div>

            {/* Registration Form */}
            <form onSubmit={async (e) => {
              e.preventDefault();
              
              if (formData.password !== formData.confirmPassword) {
                setError('Passwords do not match');
                return;
              }

              if (formData.password.length < 6) {
                setError('Password must be at least 6 characters');
                return;
              }

              try {
                setLoading(true);
                setError('');
                
                const response = await axios.post('http://localhost:3000/api/auth/register', {
                  name: formData.fullName,
                  email: formData.email,
                  password: formData.password
                });

                localStorage.setItem('token', response.data.token);
                localStorage.setItem('user', JSON.stringify(response.data.user));
                navigate('/dashboard');
              } catch (err) {
                setError(err.response?.data?.error || 'Registration failed. Please try again.');
              } finally {
                setLoading(false);
              }
            }} className="space-y-4">
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength="6"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                />
                <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength="6"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Account...' : 'Register'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setShowRegisterModal(false);
                  navigate('/login');
                }}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Already have an account? Login
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;