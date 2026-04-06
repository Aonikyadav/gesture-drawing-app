/**
 * AuthContext — Global authentication state
 *
 * Provides: user, token, login(), logout(), loading
 * Persists token in localStorage so user stays logged in after refresh
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// Create the context
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);       // { id, username, email }
  const [token, setToken] = useState(null);     // JWT string
  const [loading, setLoading] = useState(true); // true while checking localStorage

  // On mount, check if a token exists in localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('gesture_drawing_token');
    const storedUser = localStorage.getItem('gesture_drawing_user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        // If JSON.parse fails, clear corrupted storage
        localStorage.removeItem('gesture_drawing_token');
        localStorage.removeItem('gesture_drawing_user');
      }
    }
    setLoading(false);
  }, []);

  /**
   * login() — called after successful /api/auth/login or /api/auth/register
   * Stores token and user in state + localStorage
   */
  const login = useCallback((authData) => {
    const { token: newToken, user: newUser } = authData;
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('gesture_drawing_token', newToken);
    localStorage.setItem('gesture_drawing_user', JSON.stringify(newUser));

    // Set default Authorization header for all axios requests
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  }, []);

  /**
   * logout() — clears all auth state
   */
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('gesture_drawing_token');
    localStorage.removeItem('gesture_drawing_user');
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for easy access to auth context
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
