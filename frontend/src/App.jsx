import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import DrawingApp from './pages/DrawingApp';
import Gallery from './pages/Gallery';
import Login from './pages/Login';
import Register from './pages/Register';

/**
 * ProtectedRoute — wraps routes that require authentication
 * Redirects to /login if user is not logged in
 */
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Main drawing page — accessible to everyone */}
          <Route path="/" element={<DrawingApp />} />

          {/* Gallery — accessible to everyone (shows public drawings) */}
          <Route path="/gallery" element={<Gallery />} />

          {/* Auth pages — redirect to home if already logged in */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
