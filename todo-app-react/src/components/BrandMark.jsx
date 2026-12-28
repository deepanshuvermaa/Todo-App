import React from 'react';

const BrandMark = ({ size = 28, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`life-mark shrink-0 ${className}`}
      role="img"
      aria-label="LIFE"
      style={{ display: 'block' }}
    >
      <rect className="life-mark-tile" width="32" height="32" rx="8" />
      <path className="life-mark-glyph" d="M10.25 8.25h3.1v11.35H22.1V23H10.25V8.25Z" />
    </svg>
  );
};

export default BrandMark;
