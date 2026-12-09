import React, { useId } from 'react';

/**
 * BrandMark — Custom sculptural monogram for LIFE Personal Operating System.
 * Combines a chamfered "L" anchor pillar, an ascending kinetic momentum arc,
 * and a warm living pulse orb inside a balanced optical grid.
 */
const BrandMark = ({ size = 28, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const pillarId = `life-pillar-${uid}`;
  const arcId = `life-arc-${uid}`;
  const pulseId = `life-pulse-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="LIFE"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id={pillarId} x1="7" y1="6" x2="30" y2="41.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E40AF" />
          <stop offset="100%" stopColor="#225BFF" />
        </linearGradient>
        <linearGradient id={arcId} x1="22.5" y1="27.5" x2="42" y2="7.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#225BFF" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
        <linearGradient id={pulseId} x1="33" y1="32" x2="42" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>

      {/* Primary L anchor spine with beveled horizon foot */}
      <path
        d="M7 10.5C7 8.01472 9.01472 6 11.5 6H14C15.3807 6 16.5 7.11929 16.5 8.5V26.5C16.5 29.5376 18.9624 32 22 32H27L31 41.5H18C11.9249 41.5 7 36.5751 7 30.5V10.5Z"
        fill={`url(#${pillarId})`}
      />

      {/* Ascending momentum quarter-torus arc */}
      <path
        d="M21.5 24.5C21.5 15.1 28.9 7.6 38.5 6.8C40.4 6.65 42 8.15 42 10.05V13.8C42 15.25 40.9 16.45 39.45 16.65C34.35 17.35 30.85 20.85 30.15 25.95C29.95 27.4 28.75 28.5 27.3 28.5H25.2C23.15 28.5 21.5 26.85 21.5 24.8V24.5Z"
        fill={`url(#${arcId})`}
      />

      {/* Living energy pulse node */}
      <circle cx="37.2" cy="36.8" r="4.7" fill={`url(#${pulseId})`} />
    </svg>
  );
};

export default BrandMark;
