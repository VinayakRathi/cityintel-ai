import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { useNotifications } from './context/NotificationContext';
import ErrorBoundary from './components/ErrorBoundary';
import ToastContainer from './components/common/ToastContainer';
import HomePage from './components/HomePage';
import CitizenDashboardEnhanced from './pages/CitizenDashboardEnhanced';
import ReportCityIssue from './components/ReportCityIssue.jsx';
import Register from './components/Register';
import VerifyOTP from './components/VerifyOTP';
import AdminDashboard from './components/AdminDashboard';
import MunicipalDashboard from './components/MunicipalDashboard';
import GrievanceMap from './components/GrievanceMap';
import Login from './components/Login';
import AdminLogin from './components/AdminLogin';
import TechnicianLogin from './components/TechnicianLogin';
import TechnicianDashboard from './components/TechnicianDashboard';
import TicketDetailPage from './pages/TicketDetailPage';
import TicketDetailEnhanced from './pages/TicketDetailEnhanced';
import ProfilePage from './pages/ProfilePage';
import DepartmentDashboard from './components/departments/DepartmentDashboard';
import TrackTicket from './components/TrackTicket';

const ProtectedRoute = ({ children, adminOnly = false, departmentOnly = false, technicianOnly = false }) => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  if (departmentOnly && user.role !== 'admin') {
    return <Navigate to="/admin-login" replace />;
  }

  if (technicianOnly && user.role !== 'technician') {
    return <Navigate to="/technician-login" replace />;
  }
  
  return children;
};

// Wrapper component to access notification context
const AppContent = () => {
  const { toasts, removeToast } = useNotifications();

  return (
    <>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/technician-login" element={<TechnicianLogin />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <CitizenDashboardEnhanced />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/report-city-issue" 
            element={
              <ProtectedRoute>
                <ReportCityIssue />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute adminOnly={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/ticket/:id" 
            element={
              <ProtectedRoute adminOnly={true}>
                <TicketDetailPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/:department" 
            element={
              <ProtectedRoute departmentOnly={true}>
                <DepartmentDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/municipal" 
            element={
              <ProtectedRoute>
                <MunicipalDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/ticket/:id" 
            element={
              <ProtectedRoute>
                <TicketDetailEnhanced />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/citizen/ticket/:id" 
            element={
              <ProtectedRoute>
                <TicketDetailEnhanced />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/map" 
            element={
              <ProtectedRoute>
                <GrievanceMap />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/track-ticket" 
            element={
              <ProtectedRoute>
                <TrackTicket />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/technician/dashboard" 
            element={
              <ProtectedRoute technicianOnly={true}>
                <TechnicianDashboard />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </div>
    </>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <Router>
            <AppContent />
          </Router>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
