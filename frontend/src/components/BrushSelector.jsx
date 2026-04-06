/**
 * BrushSelector — Vertical brush-type picker on the right side of the canvas.
 *
 * Displays all available brushes as icon buttons. Clicking (or gesture-hovering)
 * selects the active brush type. The current brush is highlighted with a glow.
 */

import React from 'react';

export const BRUSHES = [
  {
    id: 'pen',
    label: 'Pen',
    icon: '🖊️',
    description: 'Thin & precise',
  },
  {
    id: 'neon',
    label: 'Neon',
    icon: '✨',
    description: 'Glow effect',
  },
  {
    id: 'marker',
    label: 'Marker',
    icon: '🖍️',
    description: 'Bold strokes',
  },
  {
    id: 'chalk',
    label: 'Chalk',
    icon: '🪨',
    description: 'Rough texture',
  },
  {
    id: 'spray',
    label: 'Spray',
    icon: '💨',
    description: 'Scatter dots',
  },
  {
    id: 'rainbow',
    label: 'Rainbow',
    icon: '🌈',
    description: 'Hue cycling',
  },
  {
    id: 'calligraphy',
    label: 'Calligraphy',
    icon: '🪶',
    description: 'Variable width',
  },
];

const BrushSelector = ({ currentBrush, onBrushSelect }) => {
  return (
    <div className="brush-selector" role="toolbar" aria-label="Brush types">
      <span className="brush-selector-label">BRUSH</span>

      {BRUSHES.map((brush) => {
        const isActive = currentBrush === brush.id;
        return (
          <button
            key={brush.id}
            id={`brush-${brush.id}`}
            className={`brush-btn ${isActive ? 'active' : ''}`}
            onClick={() => onBrushSelect(brush.id)}
            title={`${brush.label} — ${brush.description}`}
            aria-pressed={isActive}
          >
            <span className="brush-icon">{brush.icon}</span>
            <span className="brush-label">{brush.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default BrushSelector;
