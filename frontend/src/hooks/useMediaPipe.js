/**
 * useMediaPipe — Custom React hook for MediaPipe Hands integration
 *
 * This hook:
 * 1. Waits for MediaPipe CDN scripts to load (window.Hands, window.Camera)
 * 2. Initializes MediaPipe Hands with optimal settings
 * 3. Starts the camera and processes each frame
 * 4. Calls onResults() with the hand landmark data every frame
 *
 * IMPORTANT: MediaPipe is loaded via CDN <script> tags in index.html
 * so we access it via window.Hands and window.Camera
 */

import { useEffect, useRef, useCallback } from 'react';

/**
 * @param {Object} options
 * @param {React.RefObject} options.videoRef - Ref to the <video> element for webcam
 * @param {Function} options.onResults - Callback called each frame with MediaPipe results
 * @param {Function} options.onLoadingChange - Called with true/false as MediaPipe loads
 */
const useMediaPipe = ({ videoRef, onResults, onLoadingChange }) => {
  const handsRef = useRef(null);
  const cameraRef = useRef(null);
  // Use a ref for the callback to avoid restarting MediaPipe when it changes
  const onResultsRef = useRef(onResults);

  // Keep the ref up to date whenever the callback changes
  useEffect(() => {
    onResultsRef.current = onResults;
  }, [onResults]);

  /**
   * Poll for MediaPipe to be available on window (CDN scripts may load async)
   */
  const waitForMediaPipe = useCallback(() => {
    return new Promise((resolve) => {
      const check = () => {
        if (window.Hands && window.Camera) {
          resolve();
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  }, []);

  useEffect(() => {
    if (!videoRef.current) return;

    let isMounted = true; // Prevent state updates after unmount

    const initMediaPipe = async () => {
      try {
        // Wait until the CDN scripts are ready
        await waitForMediaPipe();
        if (!isMounted) return;

        onLoadingChange && onLoadingChange(true);

        // ── Initialize MediaPipe Hands ──────────────────────────────
        const hands = new window.Hands({
          // Tell MediaPipe where to find its WASM and model files
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`,
        });

        hands.setOptions({
          maxNumHands: 1,            // Only track one hand for performance
          modelComplexity: 1,        // 0=lite, 1=full (more accurate)
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.6,
        });

        // Register the callback that fires every frame
        hands.onResults((results) => {
          if (isMounted && onResultsRef.current) {
            onResultsRef.current(results);
          }
        });

        handsRef.current = hands;

        // ── Initialize Camera ───────────────────────────────────────
        // window.Camera handles requesting webcam access and feeding
        // frames to MediaPipe at the specified resolution + framerate
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (handsRef.current && videoRef.current) {
              await handsRef.current.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });

        await camera.start();
        cameraRef.current = camera;

        if (isMounted) {
          onLoadingChange && onLoadingChange(false);
          console.log('✅ MediaPipe Hands initialized');
        }
      } catch (err) {
        console.error('❌ MediaPipe init error:', err);
        onLoadingChange && onLoadingChange(false);
      }
    };

    initMediaPipe();

    // ── Cleanup on unmount ──────────────────────────────────────────
    return () => {
      isMounted = false;
      if (cameraRef.current) {
        cameraRef.current.stop();
        cameraRef.current = null;
      }
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
      }
    };
  }, [videoRef, waitForMediaPipe]); // Only re-init if videoRef changes

  return { handsRef, cameraRef };
};

export default useMediaPipe;
