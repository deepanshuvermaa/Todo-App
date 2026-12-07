import React from 'react';

const BrandMark = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-label="LIFE mark"
  >
    <rect width="64" height="64" rx="16" fill="#09090B" />
    <rect x="2" y="2" width="60" height="60" rx="14" stroke="#27272A" strokeWidth="1.5" />
    <circle cx="32" cy="32" r="19" stroke="#3F3F46" strokeWidth="1.5" />
    <path
      d="M32 11L36.8 27.2L53 32L36.8 36.8L32 53L27.2 36.8L11 32L27.2 27.2L32 11Z"
      fill="#FAFAFA"
    />
    <circle cx="32" cy="32" r="4.2" fill="#EA580C" />
  </svg>
);

export default BrandMark;
