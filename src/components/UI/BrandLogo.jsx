import { memo } from 'react';

/**
 * OrbitAtlas geometric brand identity mark.
 * Combines a planetary silhouette, longitudinal meridian arc, equatorial datum,
 * and an inclined elliptical orbital path with an active horizon node.
 */
export const BrandMark = memo(({ size = 24, className = '', decorative = true }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    className={className}
    aria-hidden={decorative || undefined}
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'OrbitAtlas mark'}
  >
    <circle cx="24" cy="24" r="13.5" stroke="currentColor" strokeWidth="1.9" />
    <path
      d="M24 10.5C18.2 15.8 18.2 32.2 24 37.5"
      stroke="var(--accent-cyan)"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M10.8 24H37.2"
      stroke="var(--accent-ocean)"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeOpacity="0.72"
    />
    <ellipse
      cx="24"
      cy="24"
      rx="20.5"
      ry="7.8"
      transform="rotate(-24 24 24)"
      stroke="var(--accent-mineral)"
      strokeWidth="1.85"
    />
    <circle cx="40.9" cy="16.4" r="2.3" fill="var(--surface-light)" />
  </svg>
));

export const BrandLogo = memo(({ size = 26, compact = false, className = '' }) => (
  <span className={`brand-logo ${compact ? 'is-compact' : ''} ${className}`}>
    <BrandMark size={size} className="brand-logo-mark" />
    <span className="brand-logo-wordmark">OrbitAtlas</span>
  </span>
));

export default BrandLogo;
