import React from 'react';
import { ArrowRight, Heart } from 'lucide-react';

export function IconButton({ label, children, onClick, className = '' }) {
  return (
    <button title={label} aria-label={label} onClick={onClick} className={`icon-btn ${className}`}>
      {children}
    </button>
  );
}

export function Header({ eyebrow, title, subtitle, right }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function SectionTitle({ children, action, label = 'SEE ALL' }) {
  return (
    <div className="section-title-row">
      <h2>{children}</h2>
      {action && (
        <button className="text-link" onClick={action}>
          {label} <ArrowRight size={13} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, text, action }) {
  return (
    <button className="empty-card" onClick={action}>
      {icon}
      <span>{text}</span>
      {action && <ArrowRight size={15} />}
    </button>
  );
}

export function Stat({ label, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-kicker">
        {label}
        {React.cloneElement(icon, { size: 16 })}
      </div>
      <strong>{value}</strong>
      <small>shared just between you</small>
    </div>
  );
}

export function Brand() {
  return (
    <div className="brand-lockup">
      <div className="brand-mark">
        <Heart fill="currentColor" />
      </div>
      <span>
        our little
        <br />
        <i>world</i>
      </span>
    </div>
  );
}
