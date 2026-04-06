/**
 * DrawingApp — Main canvas drawing page with hand gesture recognition
 *
 * Architecture:
 * - useMediaPipe hook feeds hand landmarks every frame
 * - onResults callback (stabilized with refs) processes landmarks:
 *     → detectGesture() → 'DRAWING' | 'SELECTION' | 'CLEAR' | 'IDLE'
 *     → In DRAWING: draw smooth quadratic bezier curves on canvas
 *     → In SELECTION: fingertip hover activates palette colors
 *     → In CLEAR (held 1.5s): wipe canvas with progress ring
 * - Canvas is transparent; background color shows through
 * - Save composites canvas onto dark bg before sending to API
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import useMediaPipe from '../hooks/useMediaPipe';
import Navbar from '../components/Navbar';
import ColorPalette from '../components/ColorPalette';
import WebcamPreview from '../components/WebcamPreview';
import GalleryModal from '../components/GalleryModal';
import BrushSelector, { BRUSHES } from '../components/BrushSelector';
import { saveDrawing } from '../api/drawings';
import { useAuth } from '../context/AuthContext';

// ── Color Palette Definition ─────────────────────────────────────────────────
export const COLORS = [
  { name: 'Red',    value: '#FF4757' },
  { name: 'Green',  value: '#2ED573' },
  { name: 'Blue',   value: '#1E90FF' },
  { name: 'Yellow', value: '#FFA502' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'White',  value: '#F1F2F6' },
  { name: 'Cyan',   value: '#00D2FF' },
  { name: 'Pink',   value: '#FF6B81' },
  { name: 'Eraser', value: 'eraser'  },
];

const DrawingApp = () => {
  // ── Refs (bypass React re-render cycle for performance) ─────────────────
  const videoRef      = useRef(null); // Hidden <video> for webcam
  const canvasRef     = useRef(null); // Main drawing <canvas>
  const lastPointRef  = useRef(null); // Last fingertip position for smooth lines
  const clearRafRef   = useRef(null); // requestAnimationFrame ID for clear timer
  const clearStartRef = useRef(null); // Timestamp when clear gesture started
  const rainbowHueRef = useRef(0);   // Cycling hue for rainbow brush
  const frameCountRef = useRef(0);   // Frame counter for chalk texture variation

  // Refs that mirror state — used inside onResults to avoid stale closures
  const currentColorRef = useRef('#FF4757');
  const isErasingRef    = useRef(false);
  const currentBrushRef = useRef('neon');

  // ── State ────────────────────────────────────────────────────────────────
  const [currentColor, setCurrentColor] = useState('#FF4757');
  const [isErasing, setIsErasing]       = useState(false);
  const [currentBrush, setCurrentBrush] = useState('neon');
  const [gesture, setGesture]           = useState('IDLE');
  const [fingertipPos, setFingertipPos] = useState(null); // screen px position
  const [clearProgress, setClearProgress] = useState(0);  // 0–100
  const [isMediaPipeLoading, setIsMediaPipeLoading] = useState(true);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [toast, setToast]               = useState(null);  // { msg, type }

  const { user, token } = useAuth();

  // Keep refs in sync with state
  useEffect(() => { currentColorRef.current = currentColor; }, [currentColor]);
  useEffect(() => { isErasingRef.current = isErasing; }, [isErasing]);
  useEffect(() => { currentBrushRef.current = currentBrush; }, [currentBrush]);

  // ── Canvas resize to fill viewport ──────────────────────────────────────
  useEffect(() => {
    const resize = () => {
      if (!canvasRef.current) return;
      // Save existing drawing
      const ctx = canvasRef.current.getContext('2d');
      const imgData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
      canvasRef.current.width  = window.innerWidth;
      canvasRef.current.height = window.innerHeight;
      ctx.putImageData(imgData, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // ── Gesture Detection Helpers ────────────────────────────────────────────

  /**
   * Check if a finger is extended by comparing its tip y to its pip (middle knuckle) y.
   * y increases downward in MediaPipe, so tip.y < pip.y means finger is pointing up.
   *
   * Landmark indices:
   *   Index finger:  tip=8,  pip=6
   *   Middle finger: tip=12, pip=10
   *   Ring finger:   tip=16, pip=14
   *   Pinky:         tip=20, pip=18
   */
  const isFingerUp = (lm, tipIdx, pipIdx) => lm[tipIdx].y < lm[pipIdx].y;

  /**
   * Determine the current hand gesture from landmarks array.
   * Returns: 'DRAWING' | 'SELECTION' | 'CLEAR' | 'IDLE'
   */
  const detectGesture = useCallback((lm) => {
    const indexUp  = isFingerUp(lm, 8,  6);
    const middleUp = isFingerUp(lm, 12, 10);
    const ringUp   = isFingerUp(lm, 16, 14);
    const pinkyUp  = isFingerUp(lm, 20, 18);

    // 3+ fingers up → Clear gesture (hold to clear)
    if ([indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length >= 3) {
      return 'CLEAR';
    }
    // Index + Middle up → Selection mode (color picking)
    if (indexUp && middleUp && !ringUp && !pinkyUp) return 'SELECTION';
    // Only index up → Drawing mode
    if (indexUp && !middleUp && !ringUp && !pinkyUp) return 'DRAWING';

    return 'IDLE';
  }, []);

  // ── Drawing Helpers ──────────────────────────────────────────────────────

  /** Clear the canvas completely */
  const clearCanvas = useCallback(() => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    lastPointRef.current = null;
  }, []);

  /**
   * Helper: hex color -> { r, g, b }
   */
  const hexToRgb = (hex) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  };

  /**
   * Master drawSegment dispatcher — routes to a per-brush renderer.
   * All brush renderers receive (ctx, x, y, color, lx, ly) and handle
   * their own canvas state setup/teardown.
   */
  const drawSegment = useCallback((ctx, x, y) => {
    frameCountRef.current += 1;
    const brush = currentBrushRef.current;
    const color = currentColorRef.current;

    if (!lastPointRef.current) {
      lastPointRef.current = { x, y };
      return;
    }

    const lx = lastPointRef.current.x;
    const ly = lastPointRef.current.y;
    const mx = (lx + x) / 2;
    const my = (ly + y) / 2;

    // ── Reset state each segment ──
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    switch (brush) {
      // ── Pen: thin, sharp, anti-aliased ──────────────────────────
      case 'pen': {
        ctx.lineWidth   = 2;
        ctx.lineCap     = 'round';
        ctx.lineJoin    = 'round';
        ctx.strokeStyle = color;
        ctx.shadowBlur  = 0;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx, ly, mx, my);
        ctx.stroke();
        break;
      }

      // ── Neon: current default, glowing blooms ────────────────────
      case 'neon': {
        ctx.lineWidth   = 4;
        ctx.lineCap     = 'round';
        ctx.lineJoin    = 'round';
        ctx.strokeStyle = color;
        ctx.shadowBlur  = 18;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx, ly, mx, my);
        ctx.stroke();
        // Second pass: wider, softer outer glow
        ctx.lineWidth = 10;
        ctx.globalAlpha = 0.2;
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx, ly, mx, my);
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }

      // ── Marker: thick, translucent, flat cap ─────────────────────
      case 'marker': {
        const { r, g, b } = hexToRgb(color);
        ctx.lineWidth   = 18;
        ctx.lineCap     = 'square';
        ctx.lineJoin    = 'round';
        ctx.strokeStyle = `rgba(${r},${g},${b},0.45)`;
        ctx.shadowBlur  = 0;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx, ly, mx, my);
        ctx.stroke();
        break;
      }

      // ── Chalk: rough, gritty, multi-layer ───────────────────────
      case 'chalk': {
        const { r, g, b } = hexToRgb(color);
        const layers = 6;
        for (let i = 0; i < layers; i++) {
          const spread = 3;
          const ox = (Math.random() - 0.5) * spread;
          const oy = (Math.random() - 0.5) * spread;
          const alpha = 0.15 + Math.random() * 0.25;
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.lineWidth   = 2 + Math.random() * 4;
          ctx.lineCap     = 'round';
          ctx.shadowBlur  = 0;
          ctx.beginPath();
          ctx.moveTo(lx + ox, ly + oy);
          ctx.quadraticCurveTo(lx + ox, ly + oy, mx + ox, my + oy);
          ctx.stroke();
        }
        break;
      }

      // ── Spray: random scatter dots around trajectory ─────────────
      case 'spray': {
        const { r, g, b } = hexToRgb(color);
        const radius  = 22;
        const density = 30;
        for (let i = 0; i < density; i++) {
          const angle  = Math.random() * Math.PI * 2;
          const dist   = Math.random() * radius;
          const px     = mx + Math.cos(angle) * dist;
          const py     = my + Math.sin(angle) * dist;
          const alpha  = (1 - dist / radius) * 0.55;
          ctx.beginPath();
          ctx.arc(px, py, Math.random() * 1.5 + 0.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.fill();
        }
        break;
      }

      // ── Rainbow: auto-cycling hue across the hue wheel ───────────
      case 'rainbow': {
        rainbowHueRef.current = (rainbowHueRef.current + 2.5) % 360;
        const hsl = `hsl(${rainbowHueRef.current}, 100%, 62%)`;
        ctx.lineWidth   = 5;
        ctx.lineCap     = 'round';
        ctx.lineJoin    = 'round';
        ctx.strokeStyle = hsl;
        ctx.shadowBlur  = 12;
        ctx.shadowColor = hsl;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx, ly, mx, my);
        ctx.stroke();
        break;
      }

      // ── Calligraphy: variable width based on movement speed ──────────
      case 'calligraphy': {
        const speed    = Math.hypot(x - lx, y - ly);
        const maxW     = 16;
        const minW     = 1.5;
        // Faster movement → thinner; slower → thicker (like a real nib)
        const width    = Math.max(minW, maxW - speed * 0.4);
        const angle    = Math.atan2(y - ly, x - lx);
        // Draw an ellipse-shaped cap by offsetting perpendicular points
        const perpX    = Math.sin(angle) * width * 0.4;
        const perpY    = -Math.cos(angle) * width * 0.4;
        ctx.fillStyle  = color;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(lx - perpX, ly - perpY);
        ctx.lineTo(x  - perpX, y  - perpY);
        ctx.lineTo(x  + perpX, y  + perpY);
        ctx.lineTo(lx + perpX, ly + perpY);
        ctx.closePath();
        ctx.fill();
        break;
      }

      default:
        break;
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    lastPointRef.current = { x, y };
  }, []);

  // ── Show Toast ───────────────────────────────────────────────────────────
  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // ── Save Drawing ─────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (!canvasRef.current) return;

    if (!token) {
      showToast('Please login to save drawings!', 'error');
      return;
    }

    try {
      // Composite the transparent canvas onto a dark background for the saved image
      const w = canvasRef.current.width;
      const h = canvasRef.current.height;

      const tempCanvas = document.createElement('canvas');
      tempCanvas.width  = w;
      tempCanvas.height = h;
      const tempCtx = tempCanvas.getContext('2d');

      // Dark background matching the app's look
      tempCtx.fillStyle = '#07071a';
      tempCtx.fillRect(0, 0, w, h);

      // Overlay the drawing
      tempCtx.drawImage(canvasRef.current, 0, 0);

      const imageData = tempCanvas.toDataURL('image/png');
      const title = `Drawing — ${new Date().toLocaleString()}`;

      await saveDrawing({ imageData, title }, token);
      showToast('Drawing saved! 🎨', 'success');
    } catch (err) {
      console.error('Save error:', err);
      showToast('Failed to save. Please try again.', 'error');
    }
  }, [token, showToast]);

  // ── Color Selection ──────────────────────────────────────────────────────
  const handleColorSelect = useCallback((colorValue) => {
    if (colorValue === 'eraser') {
      setIsErasing(true);
      setCurrentColor('eraser');
    } else {
      setIsErasing(false);
      setCurrentColor(colorValue);
    }
  }, []);

  // ── Brush Selection ──────────────────────────────────────────────────────
  const handleBrushSelect = useCallback((brushId) => {
    setCurrentBrush(brushId);
    lastPointRef.current = null; // break current stroke when switching brushes
  }, []);

  // ── MediaPipe onResults Callback ─────────────────────────────────────────
  /**
   * This fires every frame (~30fps) with hand landmark data.
   * We use refs for mutable values (color, erasing) to avoid stale closures
   * without needing to restart MediaPipe when state changes.
   */
  const onResults = useCallback((results) => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx    = canvas.getContext('2d');
    const W      = canvas.width;
    const H      = canvas.height;

    // No hand detected this frame
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      lastPointRef.current = null;
      setGesture('IDLE');
      setFingertipPos(null);

      // Cancel clear timer if hand disappears
      if (clearRafRef.current) {
        cancelAnimationFrame(clearRafRef.current);
        clearRafRef.current = null;
        clearStartRef.current = null;
        setClearProgress(0);
      }
      return;
    }

    const lm = results.multiHandLandmarks[0]; // First hand's landmarks
    const currentGesture = detectGesture(lm);
    setGesture(currentGesture);

    // ── Index fingertip position (landmark 8) ─────────────────────
    // Mirror x because webcam is flipped (x=0 is right, x=1 is left in MediaPipe)
    const tipX = (1 - lm[8].x) * W;
    const tipY = lm[8].y * H;
    setFingertipPos({ x: tipX, y: tipY });

    // ── Handle DRAWING mode ───────────────────────────────────────
    if (currentGesture === 'DRAWING') {
      // Cancel clear timer
      if (clearRafRef.current) {
        cancelAnimationFrame(clearRafRef.current);
        clearRafRef.current  = null;
        clearStartRef.current = null;
        setClearProgress(0);
      }

      const erasing = isErasingRef.current;

      if (erasing) {
        // Eraser: draw a large erasing stroke using destination-out composite
        if (!lastPointRef.current) {
          lastPointRef.current = { x: tipX, y: tipY };
        } else {
          const lx = lastPointRef.current.x;
          const ly = lastPointRef.current.y;
          const mx = (lx + tipX) / 2;
          const my = (ly + tipY) / 2;
          ctx.globalCompositeOperation = 'destination-out';
          ctx.lineWidth   = 32;
          ctx.lineCap     = 'round';
          ctx.lineJoin    = 'round';
          ctx.strokeStyle = 'rgba(0,0,0,1)';
          ctx.shadowBlur  = 0;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.quadraticCurveTo(lx, ly, mx, my);
          ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
          lastPointRef.current = { x: tipX, y: tipY };
        }
      } else {
        // Dispatch to the current brush renderer
        drawSegment(ctx, tipX, tipY);
      }

    } else {
      // Not drawing — break the current stroke
      lastPointRef.current = null;
    }

    // ── Handle CLEAR gesture (hold for 1.5s) ───────────────────────
    if (currentGesture === 'CLEAR') {
      if (!clearStartRef.current) {
        clearStartRef.current = performance.now();
      }

      const animateClear = (now) => {
        if (!clearStartRef.current) return;
        const elapsed  = now - clearStartRef.current;
        const progress = Math.min((elapsed / 1500) * 100, 100);
        setClearProgress(progress);

        if (progress >= 100) {
          clearCanvas();
          clearStartRef.current = null;
          clearRafRef.current   = null;
          setClearProgress(0);
        } else {
          clearRafRef.current = requestAnimationFrame(animateClear);
        }
      };

      if (!clearRafRef.current) {
        clearRafRef.current = requestAnimationFrame(animateClear);
      }
    } else if (currentGesture !== 'CLEAR' && clearStartRef.current) {
      // Gesture changed before clear completed — cancel
      cancelAnimationFrame(clearRafRef.current);
      clearRafRef.current   = null;
      clearStartRef.current = null;
      setClearProgress(0);
    }
  }, [detectGesture, drawSegment, clearCanvas]);

  // ── Initialize MediaPipe ─────────────────────────────────────────────────
  useMediaPipe({
    videoRef,
    onResults,
    onLoadingChange: setIsMediaPipeLoading,
  });

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="drawing-app">
      {/* ── MediaPipe Loading Splash ─────────────────────────── */}
      {isMediaPipeLoading && (
        <div className="mediapipe-loading">
          <span style={{ fontSize: '4rem' }}>✋</span>
          <h2>Initializing Hand Tracking...</h2>
          <div className="loading-dots">
            <span /><span /><span />
          </div>
          <p>Please allow webcam access when prompted</p>
        </div>
      )}

      {/* ── Navbar ──────────────────────────────────────────── */}
      <Navbar
        onSave={handleSave}
        onClear={clearCanvas}
        onGalleryOpen={() => setIsGalleryOpen(true)}
      />

      {/* ── Color Palette ────────────────────────────────────── */}
      <ColorPalette
        colors={COLORS}
        currentColor={currentColor}
        isErasing={isErasing}
        onColorSelect={handleColorSelect}
        fingertipPos={fingertipPos}
        isSelectionMode={gesture === 'SELECTION'}
      />

      {/* ── Brush Selector ───────────────────────────────────── */}
      <BrushSelector
        currentBrush={currentBrush}
        onBrushSelect={handleBrushSelect}
      />

      {/* ── Drawing Canvas — transparent overlay ─────────────── */}
      <canvas ref={canvasRef} className="drawing-canvas" />

      {/* ── Hidden webcam video (feed to MediaPipe) ──────────── */}
      <video ref={videoRef} className="hidden-video" autoPlay muted playsInline />

      {/* ── Webcam PIP Preview ───────────────────────────────── */}
      <WebcamPreview videoRef={videoRef} />

      {/* ── Gesture Guide Card ───────────────────────────────── */}
      <div className="gesture-guide">
        <h4>✋ Gesture Guide</h4>
        <div className="gesture-item">
          <span className="gesture-icon">☝️</span>
          <div className="gesture-desc">
            <strong>Draw</strong>Index finger up
          </div>
        </div>
        <div className="gesture-item">
          <span className="gesture-icon">✌️</span>
          <div className="gesture-desc">
            <strong>Select Color</strong>2 fingers up, hover palette
          </div>
        </div>
        <div className="gesture-item">
          <span className="gesture-icon">🖐️</span>
          <div className="gesture-desc">
            <strong>Clear Canvas</strong>Open hand, hold 1.5s
          </div>
        </div>
        <div className="gesture-item">
          <span className="gesture-icon">✊</span>
          <div className="gesture-desc">
            <strong>Pause</strong>Fist / no hand
          </div>
        </div>
      </div>

      {/* ── Mode HUD ─────────────────────────────────────────── */}
      <div className={`mode-hud mode-${gesture.toLowerCase()}`}>
        {gesture === 'DRAWING'   && `✏️ Drawing — ${BRUSHES.find(b => b.id === currentBrush)?.label || 'Brush'}`}
        {gesture === 'SELECTION' && '✌️ Selection Mode — Hover to Pick Color'}
        {gesture === 'CLEAR'     && '🖐️ Hold to Clear Canvas...'}
        {gesture === 'IDLE'      && '✋ Show your hand to start'}
      </div>

      {/* ── Clear Progress Ring ──────────────────────────────── */}
      {clearProgress > 0 && (
        <div className="clear-progress-container">
          <svg className="clear-progress-ring" viewBox="0 0 120 120">
            {/* Background circle */}
            <circle cx="60" cy="60" r="50" fill="rgba(7,7,26,0.85)"
              stroke="rgba(255,71,87,0.2)" strokeWidth="8" />
            {/* Progress arc */}
            <circle
              cx="60" cy="60" r="50"
              fill="none"
              stroke="#FF4757"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 50}`}
              strokeDashoffset={`${2 * Math.PI * 50 * (1 - clearProgress / 100)}`}
              transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dashoffset 0.05s linear' }}
            />
            <text x="60" y="56" textAnchor="middle" fill="#FF4757"
              fontSize="11" fontWeight="700" fontFamily="Inter,sans-serif"
              textDecoration="none">CLEAR</text>
            <text x="60" y="72" textAnchor="middle" fill="rgba(255,255,255,0.5)"
              fontSize="10" fontFamily="Inter,sans-serif">
              {Math.round(clearProgress)}%
            </text>
          </svg>
        </div>
      )}

      {/* ── Custom Fingertip Cursor ──────────────────────────── */}
      {fingertipPos && (
        <div
          className="fingertip-cursor"
          style={{
            left: fingertipPos.x,
            top:  fingertipPos.y,
            borderColor: isErasing ? '#fff'  : currentColor,
            boxShadow:   isErasing
              ? '0 0 10px rgba(255,255,255,0.5)'
              : `0 0 12px ${currentColor}, 0 0 24px ${currentColor}40`,
          }}
        />
      )}

      {/* ── Toast Notification ───────────────────────────────── */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.msg}
        </div>
      )}

      {/* ── Gallery Modal ────────────────────────────────────── */}
      {isGalleryOpen && (
        <GalleryModal onClose={() => setIsGalleryOpen(false)} />
      )}
    </div>
  );
};

export default DrawingApp;
