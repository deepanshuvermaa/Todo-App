import React from 'react';

export function ScreenChips({ items, value, onChange, label }) {
  return (
    <div className="life-chips" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={`life-chip${value === item.id ? ' is-active' : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count > 0 ? ` ${item.count}` : ''}
        </button>
      ))}
    </div>
  );
}

export function ScreenSearch({ value, onChange, placeholder, label }) {
  return (
    <div className="life-search">
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label || placeholder}
      />
    </div>
  );
}

export function ScreenAction({ label, onClick, primary = false, disabled = false, type = 'button' }) {
  return (
    <button
      type={type}
      className={`lw-btn ${primary ? 'lw-btn-primary' : 'lw-btn-secondary'} lw-btn-small`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

export default function Screen({ title, meta, actions, children, className = '' }) {
  return (
    <div className={`life-screen ${className}`.trim()}>
      {(title || actions) && (
        <header className="life-screen-head">
          <div>
            {title ? <h1>{title}</h1> : null}
            {meta ? <p>{meta}</p> : null}
          </div>
          {actions ? <div className="life-screen-actions">{actions}</div> : null}
        </header>
      )}
      {children}
    </div>
  );
}
