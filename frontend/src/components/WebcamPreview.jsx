/**
 * WebcamPreview — Picture-in-picture webcam feed
 *
 * Shows a small mirrored webcam feed in the bottom-right corner.
 * Click to minimize/expand. Helps users see their hand position.
 */

import React, { useState } from 'react';

const WebcamPreview = ({ videoRef }) => {
  const [minimized, setMinimized] = useState(false);

  return (
    <div
      id="webcam-preview"
      className={`webcam-preview ${minimized ? 'minimized' : ''}`}
      onClick={() => setMinimized((m) => !m)}
      title={minimized ? 'Expand webcam preview' : 'Minimize webcam preview'}
    >
      {/* Reuses the same video element MediaPipe is already using */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ transform: 'scaleX(-1)', display: 'block',
          width: minimized ? '60px' : '180px',
          height: minimized ? '45px' : '135px',
          objectFit: 'cover' }}
      />
      {!minimized && (
        <div className="webcam-preview-label">📷 Live</div>
      )}
    </div>
  );
};

export default WebcamPreview;
