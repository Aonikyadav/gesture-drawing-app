/**
 * API helper functions for drawings
 * All calls go through Vite's proxy → backend at localhost:5000
 */

import axios from 'axios';

const BASE = '/api/drawings';

/**
 * Save a drawing to the database
 * @param {Object} data - { imageData: string (base64), title: string }
 * @param {string} token - JWT token
 */
export const saveDrawing = async (data, token) => {
  const res = await axios.post(BASE, data, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

/**
 * Get all drawings for the currently logged-in user
 * @param {string} token - JWT token
 * @param {number} page - Page number for pagination
 */
export const getMyDrawings = async (token, page = 1) => {
  const res = await axios.get(`${BASE}/my?page=${page}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

/**
 * Get all public drawings for the gallery (no auth required)
 * @param {number} page - Page number for pagination
 */
export const getPublicDrawings = async (page = 1) => {
  const res = await axios.get(`${BASE}/public?page=${page}`);
  return res.data;
};

/**
 * Delete a drawing by ID (must be owned by the current user)
 * @param {string} id - Drawing MongoDB ObjectId
 * @param {string} token - JWT token
 */
export const deleteDrawing = async (id, token) => {
  const res = await axios.delete(`${BASE}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

/**
 * Auth API calls
 */
export const registerUser = async (data) => {
  const res = await axios.post('/api/auth/register', data);
  return res.data;
};

export const loginUser = async (data) => {
  const res = await axios.post('/api/auth/login', data);
  return res.data;
};
