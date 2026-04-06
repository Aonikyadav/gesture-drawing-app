/**
 * Navbar — Top navigation bar
 * Shows branding, save/clear buttons, gallery link, and auth state
 */

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ onSave, onClear, onGalleryOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      {/* Brand */}
      <Link to="/" className="navbar-brand">
        <span className="brand-icon">✋</span>
        <div className="brand-text">
          <span>AIR DRAW</span>
        </div>
      </Link>

      {/* Actions */}
      <div className="navbar-actions">
        {/* Save drawing button */}
        <button
          id="btn-save"
          className="btn btn-primary"
          onClick={onSave}
          title="Save Drawing (Ctrl+S)"
        >
          <span>💾</span>
          <span>Save</span>
        </button>

        {/* Gallery button */}
        <button
          id="btn-gallery"
          className="btn btn-secondary"
          onClick={onGalleryOpen}
          title="View Saved Drawings"
        >
          <span>🖼️</span>
          <span>Gallery</span>
        </button>

        {/* Clear button */}
        <button
          id="btn-clear"
          className="btn btn-danger"
          onClick={onClear}
          title="Clear Canvas"
        >
          <span>🗑️</span>
          <span>Clear</span>
        </button>

        {/* Auth: show user badge or login button */}
        {user ? (
          <>
            <div className="user-badge">
              <div className="avatar">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <span>{user.username}</span>
            </div>
            <button
              id="btn-logout"
              className="btn btn-ghost btn-icon"
              onClick={handleLogout}
              title="Logout"
            >
              🚪
            </button>
          </>
        ) : (
          <Link to="/login" className="btn btn-ghost">
            <span>🔑</span>
            <span>Login</span>
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
