import React from 'react';
import BrandMark from '@/components/BrandMark';
import '@/styles/life-world.css';

const LoadingScreen = () => {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'var(--lw-bg)', color: 'var(--lw-ink)', fontFamily: 'var(--lw-font)' }}
    >
      <div style={{ textAlign: 'center' }}>
        <BrandMark size={28} />
        <p style={{ marginTop: 12, fontSize: 14, color: 'var(--lw-muted)' }}>Opening LIFE</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
