import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';

const ScreenshotCapture = ({ onCapture, className = "" }) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const captureScreen = async () => {
    try {
      setIsCapturing(true);

      // Check if screen capture is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        alert('Screen capture is not supported in your browser');
        setIsSupported(false);
        setIsCapturing(false);
        return;
      }

      // Get screen stream
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { mediaSource: 'screen' },
        audio: false
      });

      // Create video element to capture frame
      const video = videoRef.current;
      video.srcObject = stream;

      await new Promise((resolve) => {
        video.onloadedmetadata = resolve;
        video.play();
      });

      // Wait a moment for video to be ready
      await new Promise(resolve => setTimeout(resolve, 100));

      // Capture frame to canvas
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      ctx.drawImage(video, 0, 0);

      // Convert to blob
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          onCapture(url, blob);
        }
      }, 'image/png');

      // Stop the stream
      stream.getTracks().forEach(track => track.stop());

    } catch (error) {
      console.error('Screen capture error:', error);
      if (error.name === 'NotAllowedError') {
        alert('Screen capture permission denied');
      } else {
        alert('Failed to capture screen');
      }
    } finally {
      setIsCapturing(false);
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <div className={`screenshot-capture ${className}`}>
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={captureScreen}
        disabled={isCapturing}
        className={`life-text-btn screenshot-button ${isCapturing ? 'capturing' : ''}`}
        title="Capture screenshot"
      >
        {isCapturing ? 'Capturing…' : 'Shot'}
      </motion.button>

      {/* Hidden video and canvas elements for capture */}
      <video
        ref={videoRef}
        style={{ display: 'none' }}
        autoPlay
        muted
      />
      <canvas
        ref={canvasRef}
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default ScreenshotCapture;