/**
 * ColorPalette — Horizontal color picker bar at top of screen
 *
 * Behavior:
 * - Always visible below the navbar
 * - When in SELECTION mode (2 fingers up), glows and shows finger hover effect
 * - When fingertip hovers over a swatch in selection mode: auto-selects color
 * - Clicking a swatch also selects it (mouse fallback)
 */

import React, { useEffect, useRef } from 'react';

const PALETTE_TOP    = 64;  // px from top (below navbar)
const PALETTE_HEIGHT = 72;  // px height of palette bar
const HOVER_THRESHOLD = 50; // px distance from center of swatch to trigger hover

const ColorPalette = ({
  colors,
  currentColor,
  isErasing,
  onColorSelect,
  fingertipPos,   // { x, y } in screen coords, or null
  isSelectionMode,
}) => {
  const swatchRefs = useRef([]); // Array of refs to each swatch element
  const hoverTimerRef = useRef(null); // Timer for auto-select on hover

  // ── Gesture-based color selection ─────────────────────────────────────────
  useEffect(() => {
    if (!isSelectionMode || !fingertipPos) {
      // Clear any pending hover timer
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      return;
    }

    const { x: fx, y: fy } = fingertipPos;

    // Only activate if fingertip is in the palette zone (top area of screen)
    if (fy > PALETTE_TOP + PALETTE_HEIGHT + 20) return;

    // Check each swatch
    swatchRefs.current.forEach((el, idx) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top  + rect.height / 2;
      const dist = Math.hypot(fx - cx, fy - cy);

      if (dist < HOVER_THRESHOLD) {
        el.classList.add('finger-hover');

        // Auto-select after hovering for 600ms (dwell selection)
        if (!hoverTimerRef.current) {
          hoverTimerRef.current = setTimeout(() => {
            onColorSelect(colors[idx].value);
            hoverTimerRef.current = null;
          }, 600);
        }
      } else {
        el.classList.remove('finger-hover');
      }
    });
  }, [fingertipPos, isSelectionMode, colors, onColorSelect]);

  return (
    <div className={`color-palette ${isSelectionMode ? 'selection-active' : ''}`}>
      <span className="palette-label">Colors</span>

      {colors.map((color, idx) => {
        const isActive =
          color.value === 'eraser' ? isErasing : currentColor === color.value && !isErasing;

        if (color.value === 'eraser') {
          return (
            <button
              key="eraser"
              id="color-eraser"
              ref={(el) => (swatchRefs.current[idx] = el)}
              className={`color-swatch eraser-swatch ${isActive ? 'active' : ''}`}
              onClick={() => onColorSelect('eraser')}
              title="Eraser"
              style={isActive ? { borderColor: 'white' } : {}}
            >
              ⌫
            </button>
          );
        }

        return (
          <button
            key={color.value}
            id={`color-${color.name.toLowerCase()}`}
            ref={(el) => (swatchRefs.current[idx] = el)}
            className={`color-swatch ${isActive ? 'active' : ''}`}
            onClick={() => onColorSelect(color.value)}
            title={color.name}
            style={{
              backgroundColor: color.value,
              // Glow with the swatch's own color for the active one
              boxShadow: isActive
                ? `0 0 12px ${color.value}, 0 0 24px ${color.value}60`
                : 'none',
            }}
          />
        );
      })}
    </div>
  );
};

export default ColorPalette;
