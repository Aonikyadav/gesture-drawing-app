/**
 * GalleryModal — Modal overlay showing the logged-in user's saved drawings
 * Also shows public drawings if the user scrolls down.
 */

import React, { useEffect, useState, useCallback } from 'react';
import { getMyDrawings, getPublicDrawings, deleteDrawing } from '../api/drawings';
import { useAuth } from '../context/AuthContext';

const GalleryModal = ({ onClose }) => {
  const { user, token } = useAuth();

  const [myDrawings,     setMyDrawings]     = useState([]);
  const [publicDrawings, setPublicDrawings] = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [tab,            setTab]            = useState(user ? 'my' : 'public');

  // ── Fetch drawings on open ──────────────────────────────────────────────
  const fetchDrawings = useCallback(async () => {
    setLoading(true);
    try {
      if (user && token) {
        const { drawings } = await getMyDrawings(token);
        setMyDrawings(drawings);
      }
      const { drawings: pub } = await getPublicDrawings();
      setPublicDrawings(pub);
    } catch (err) {
      console.error('Gallery fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    fetchDrawings();
  }, [fetchDrawings]);

  // ── Delete a drawing ────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this drawing?')) return;
    try {
      await deleteDrawing(id, token);
      setMyDrawings((prev) => prev.filter((d) => d._id !== id));
    } catch {
      alert('Failed to delete drawing.');
    }
  };

  // ── Format date ─────────────────────────────────────────────────────────
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const drawings = tab === 'my' ? myDrawings : publicDrawings;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label="Drawing Gallery">
        {/* ── Modal Header ────────────────────────────────────── */}
        <div className="modal-header">
          <h2 className="modal-title">🖼️ Drawing Gallery</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {/* Tab switcher */}
            {user && (
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  id="tab-my-drawings"
                  className={`btn btn-icon ${tab === 'my' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setTab('my')}
                  style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                >
                  My Drawings ({myDrawings.length})
                </button>
                <button
                  id="tab-public-drawings"
                  className={`btn btn-icon ${tab === 'public' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setTab('public')}
                  style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                >
                  Public Gallery
                </button>
              </div>
            )}
            <button
              id="btn-close-gallery"
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              aria-label="Close gallery"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Modal Body ──────────────────────────────────────── */}
        <div className="modal-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
              <div className="spinner" />
            </div>
          ) : drawings.length === 0 ? (
            <div className="gallery-empty">
              <div className="empty-icon">🎨</div>
              <p>
                {tab === 'my'
                  ? 'No drawings saved yet. Start drawing and hit Save!'
                  : 'No public drawings yet. Be the first!'}
              </p>
            </div>
          ) : (
            <div className="gallery-grid">
              {drawings.map((drawing) => (
                <div key={drawing._id} className="gallery-item">
                  <img
                    src={drawing.imageData}
                    alt={drawing.title}
                    loading="lazy"
                  />
                  <div className="gallery-item-info">
                    <div className="gallery-item-title">{drawing.title}</div>
                    <div className="gallery-item-date">
                      {tab === 'public' && drawing.username && (
                        <span style={{ color: 'var(--accent)' }}>@{drawing.username} · </span>
                      )}
                      {formatDate(drawing.createdAt)}
                    </div>
                  </div>
                  {/* Delete button (only shown for user's own drawings) */}
                  {tab === 'my' && (
                    <button
                      className="gallery-item-delete"
                      onClick={() => handleDelete(drawing._id)}
                      title="Delete drawing"
                      aria-label="Delete this drawing"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GalleryModal;
