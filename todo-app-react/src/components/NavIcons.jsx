import React from 'react';

function Glyph({ size = 20, children }) {
  return (
    <svg
      className="lw-icon"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </svg>
  );
}

const ICONS = {
  dashboard: (props) => (
    <Glyph {...props}>
      <circle cx="10" cy="10" r="3.1" />
      <path d="M10 2.8v1.7M10 15.5v1.7M2.8 10h1.7M15.5 10h1.7M4.7 4.7l1.2 1.2M14.1 14.1l1.2 1.2M15.3 4.7l-1.2 1.2M5.9 14.1l-1.2 1.2" />
    </Glyph>
  ),
  tasks: (props) => (
    <Glyph {...props}>
      <rect x="3.6" y="3.6" width="12.8" height="12.8" rx="2.4" />
      <path d="M6.7 10.15 8.85 12.3 13.4 7.7" />
    </Glyph>
  ),
  notes: (props) => (
    <Glyph {...props}>
      <path d="M6.1 3.5h5.05L15.4 7.75V16a1.4 1.4 0 0 1-1.4 1.4H6.1A1.4 1.4 0 0 1 4.7 16V4.9A1.4 1.4 0 0 1 6.1 3.5Z" />
      <path d="M11.15 3.55v3.7h3.7" />
      <path d="M7.3 11.15h5.4M7.3 13.7h3.6" />
    </Glyph>
  ),
  journal: (props) => (
    <Glyph {...props}>
      <path d="M4.2 4.15h4.85c1 0 1.8.8 1.8 1.8v10.2c0-1-.8-1.8-1.8-1.8H4.2V4.15Z" />
      <path d="M15.8 4.15h-4.85c-1 0-1.8.8-1.8 1.8v10.2c0-1 .8-1.8 1.8-1.8h4.85V4.15Z" />
    </Glyph>
  ),
  reminders: (props) => (
    <Glyph {...props}>
      <path d="M10 3.35c-2.35 0-4.15 1.8-4.15 4.05v2.05L4.45 12.2h11.1l-1.4-2.75V7.4c0-2.25-1.8-4.05-4.15-4.05Z" />
      <path d="M8.3 14.45a1.75 1.75 0 0 0 3.4 0" />
    </Glyph>
  ),
  habits: (props) => (
    <Glyph {...props}>
      <path d="M15.15 8.05A5.35 5.35 0 0 0 6.2 6.25" />
      <path d="M4.85 11.95A5.35 5.35 0 0 0 13.8 13.75" />
      <path d="M14.05 5.45v2.7h-2.7" />
      <path d="M5.95 14.55v-2.7h2.7" />
    </Glyph>
  ),
  meals: (props) => (
    <Glyph {...props}>
      <path d="M3.7 9.15h12.6c0 3.45-2.7 6.15-6.3 6.15S3.7 12.6 3.7 9.15Z" />
      <path d="M6.35 7.05c.45-1.35 1.2-2.05 2.05-2.15" />
      <path d="M10.15 6.55c.4-1.45 1.2-2.25 2.25-2.45" />
    </Glyph>
  ),
  expenses: (props) => (
    <Glyph {...props}>
      <rect x="3.3" y="5.35" width="13.4" height="10.1" rx="2" />
      <path d="M3.3 8.45h13.4" />
      <circle cx="13.35" cy="12.15" r="0.85" fill="currentColor" stroke="none" />
    </Glyph>
  ),
  'sunday-ritual': (props) => (
    <Glyph {...props}>
      <rect x="3.4" y="4.35" width="13.2" height="12.1" rx="2" />
      <path d="M3.4 8h13.2M7.15 2.9v2.7M12.85 2.9v2.7" />
      <path d="M7.15 12.05 8.85 13.7 12.9 9.7" />
    </Glyph>
  ),
  canvas: (props) => (
    <Glyph {...props}>
      <rect x="3.35" y="4.15" width="13.3" height="11.7" rx="1.8" />
      <path d="M6.5 12.55 8.7 10.1l1.75 1.85 1.55-1.7 2.55 2.3" />
    </Glyph>
  ),
  links: (props) => (
    <Glyph {...props}>
      <path d="M8.15 11.85 6.7 13.3a2.45 2.45 0 1 1-3.45-3.45L5.55 7.55a2.45 2.45 0 0 1 3.45 0" />
      <path d="M11.85 8.15 13.3 6.7a2.45 2.45 0 1 1 3.45 3.45l-2.3 2.3a2.45 2.45 0 0 1-3.45 0" />
    </Glyph>
  ),
  bucket: (props) => (
    <Glyph {...props}>
      <path d="M5.15 3.35v13.3" />
      <path d="M5.15 4.05h8.55l-1.7 2.75 1.7 2.75H5.15" />
    </Glyph>
  ),
  alarms: (props) => (
    <Glyph {...props}>
      <circle cx="10" cy="10.35" r="6.15" />
      <path d="M10 7.05v3.45l2.35 1.45" />
    </Glyph>
  ),
  settings: (props) => (
    <Glyph {...props}>
      <path d="M8.55 2.85h2.9l.5 1.7 1.45.65 1.55-.95 2.05 2.05-.95 1.55.65 1.45 1.7.5v2.9l-1.7.5-.65 1.45.95 1.55-2.05 2.05-1.55-.95-1.45.65-.5 1.7h-2.9l-.5-1.7-1.45-.65-1.55.95-2.05-2.05.95-1.55-.65-1.45-1.7-.5V8.3l1.7-.5.65-1.45-.95-1.55 2.05-2.05 1.55.95 1.45-.65.5-1.7Z" />
      <circle cx="10" cy="10" r="2.2" />
    </Glyph>
  ),
  admin: (props) => (
    <Glyph {...props}>
      <path d="M10 3.25 15.45 5.3v4.2c0 3.15-2.2 5.55-5.45 6.7-3.25-1.15-5.45-3.55-5.45-6.7V5.3L10 3.25Z" />
    </Glyph>
  ),
  movies: (props) => (
    <Glyph {...props}>
      <rect x="3.35" y="4.35" width="13.3" height="11.3" rx="2" />
      <path d="M8.45 7.55v4.9l4.35-2.45-4.35-2.45Z" />
    </Glyph>
  ),
  voice: (props) => (
    <Glyph {...props}>
      <rect x="7.55" y="3.25" width="4.9" height="7.5" rx="2.45" />
      <path d="M5.35 9.45a4.65 4.65 0 0 0 9.3 0" />
      <path d="M10 14.1v2.45M7.55 16.55h4.9" />
    </Glyph>
  ),
  ocr: (props) => (
    <Glyph {...props}>
      <path d="M4.05 7.15V5.45A1.4 1.4 0 0 1 5.45 4.05H7.15" />
      <path d="M12.85 4.05h1.7A1.4 1.4 0 0 1 15.95 5.45V7.15" />
      <path d="M15.95 12.85v1.7a1.4 1.4 0 0 1-1.4 1.4h-1.7" />
      <path d="M7.15 15.95H5.45a1.4 1.4 0 0 1-1.4-1.4v-1.7" />
      <path d="M6.7 10h6.6" />
    </Glyph>
  ),
  history: (props) => (
    <Glyph {...props}>
      <path d="M4.55 10a5.55 5.55 0 1 0 1.65-3.95" />
      <path d="M4.2 4.7v3.15H7.35" />
      <path d="M10 7.25v3.15l2.15 1.3" />
    </Glyph>
  ),
  about: (props) => (
    <Glyph {...props}>
      <circle cx="10" cy="10" r="6.35" />
      <path d="M10 9.15v4.05" />
      <circle cx="10" cy="6.7" r="0.7" fill="currentColor" stroke="none" />
    </Glyph>
  ),
  more: (props) => (
    <Glyph {...props}>
      <circle cx="5.15" cy="10" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="10" cy="10" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="14.85" cy="10" r="1.05" fill="currentColor" stroke="none" />
    </Glyph>
  ),
  moon: (props) => (
    <Glyph {...props}>
      <path d="M12.85 4.15a6.15 6.15 0 1 0 2.85 10.7 5.15 5.15 0 0 1-2.85-10.7Z" />
    </Glyph>
  ),
  sun: (props) => (
    <Glyph {...props}>
      <circle cx="10" cy="10" r="3.05" />
      <path d="M10 2.85v1.65M10 15.5v1.65M2.85 10h1.65M15.5 10h1.65M4.75 4.75l1.15 1.15M14.1 14.1l1.15 1.15M15.25 4.75 14.1 5.9M5.9 14.1 4.75 15.25" />
    </Glyph>
  ),
  logout: (props) => (
    <Glyph {...props}>
      <path d="M8.35 4.15H5.7A1.55 1.55 0 0 0 4.15 5.7v8.6A1.55 1.55 0 0 0 5.7 15.85h2.65" />
      <path d="M8.7 10h7.15" />
      <path d="M13.35 7.45 15.9 10l-2.55 2.55" />
    </Glyph>
  ),
  plus: (props) => (
    <Glyph {...props}>
      <path d="M10 4.4v11.2M4.4 10h11.2" />
    </Glyph>
  ),
  menu: (props) => (
    <Glyph {...props}>
      <path d="M4.1 6.15h11.8M4.1 10h11.8M4.1 13.85h11.8" />
    </Glyph>
  ),
  compass: (props) => (
    <Glyph {...props}>
      <circle cx="10" cy="10" r="6.35" />
      <path d="M12.55 7.45 11.2 11.2 7.45 12.55 8.8 8.8 12.55 7.45Z" />
    </Glyph>
  )
};

export default function NavIcon({ name, size = 20 }) {
  const Icon = ICONS[name] || ICONS.more;
  return <Icon size={size} />;
}
