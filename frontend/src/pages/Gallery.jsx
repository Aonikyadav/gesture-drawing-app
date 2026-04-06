/**
 * Gallery Page — Full-page public drawing gallery
 * Shows all public drawings in a masonry-style grid
 */

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublicDrawings } from '../api/drawings';

const Gallery = () => {
  const [drawings, setDrawings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [page, setPage]         = useState(1);
  const [hasMore, setHasMore]   = useState(true);

  const fetchDrawings = async (p = 1) => {
    setLoading(true);
    try {
      const { drawings: items, pagination } = await getPublicDrawings(p);
      setDrawings((prev) => (p === 1 ? items : [...prev, ...items]));
      setHasMore(p < pagination.pages);
    } catch (err) {
      console.error('Gallery page error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrawings(1);
  }, []);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchDrawings(next);
  };

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });

  return (
    <div className="gallery-page">
      {/* Simple inline navbar for the gallery page */}
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">✋</span>
          <div className="brand-text"><span>AIR DRAW</span></div>
        </Link>
        <Link to="/" className="btn btn-primary">✏️ Draw Now</Link>
      </nav>

      {/* Page header */}
      <div className="gallery-page-header">
        <h1>🎨 Community Gallery</h1>
        <p>Amazing art created with nothing but hands and air</p>
      </div>

      {/* Drawings grid */}
      {loading && drawings.length === 0 ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '80px' }}>
          <div className="spinner" />
        </div>
      ) : drawings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px', opacity: 0.4 }}>🖼️</div>
          <p>No public drawings yet. <Link to="/" style={{ color: 'var(--accent)' }}>Be the first!</Link></p>
        </div>
      ) : (
        <>
          <div className="gallery-page-grid">
            {drawings.map((drawing) => (
              <div key={drawing._id} className="gallery-card">
                <img
                  src={drawing.imageData}
                  alt={drawing.title}
                  loading="lazy"
                />
                <div className="gallery-card-info">
                  <div className="gallery-card-title">{drawing.title}</div>
                  <div className="gallery-card-meta">
                    <span style={{ color: 'var(--accent)' }}>
                      @{drawing.username || 'anonymous'}
                    </span>
                    <span>{formatDate(drawing.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Load more button */}
          {hasMore && (
            <div style={{ textAlign: 'center', padding: '0 40px 60px' }}>
              <button
                id="btn-load-more"
                className="btn btn-secondary"
                onClick={loadMore}
                disabled={loading}
                style={{ padding: '12px 32px', fontSize: '0.95rem' }}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Gallery;
