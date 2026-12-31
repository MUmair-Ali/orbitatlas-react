import { memo } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

// Shared optical stroke weight for consistent planetary iconography
export const ICON_STROKE = 1.65;

export const IconArrowRight = memo(({ size = 16, className = '', ...props }) => (
  <ArrowRight size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconArrowLeft = memo(({ size = 16, className = '', ...props }) => (
  <ArrowLeft size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconArrowUp = memo(({ size = 16, className = '', ...props }) => (
  <ArrowUp size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconArrowDown = memo(({ size = 16, className = '', ...props }) => (
  <ArrowDown size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconArrowUpRight = memo(({ size = 16, className = '', ...props }) => (
  <ArrowUpRight size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconClose = memo(({ size = 18, className = '', ...props }) => (
  <X size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconSearch = memo(({ size = 16, className = '', ...props }) => (
  <Search size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconChevronDown = memo(({ size = 15, className = '', ...props }) => (
  <ChevronDown size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconCheck = memo(({ size = 15, className = '', ...props }) => (
  <Check size={size} strokeWidth={1.85} className={className} aria-hidden="true" {...props} />
));

export const IconCheckCircle = memo(({ size = 32, className = '', ...props }) => (
  <CheckCircle2 size={size} strokeWidth={1.4} className={className} aria-hidden="true" {...props} />
));

export const IconRefresh = memo(({ size = 15, className = '', ...props }) => (
  <RefreshCw size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconViewIndex = memo(({ size = 14, className = '', ...props }) => (
  <List size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconViewAtlas = memo(({ size = 14, className = '', ...props }) => (
  <LayoutGrid size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconPhone = memo(({ size = 16, className = '', ...props }) => (
  <Phone size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconLocation = memo(({ size = 16, className = '', ...props }) => (
  <MapPin size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

export const IconMail = memo(({ size = 16, className = '', ...props }) => (
  <Mail size={size} strokeWidth={ICON_STROKE} className={className} aria-hidden="true" {...props} />
));

/**
 * Custom orbital trajectory icon for 3D flight controls & launches.
 * Matches Lucide's 24x24 grid and 1.65 stroke weight seamlessly.
 */
export const IconOrbitFlight = memo(({ size = 16, className = '', ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={ICON_STROKE}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="6.2" />
    <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(-24 12 12)" />
    <circle cx="19.6" cy="8.6" r="1.25" fill="currentColor" stroke="none" />
  </svg>
));

/**
 * Custom meridian coordinates icon.
 */
export const IconMeridian = memo(({ size = 15, className = '', ...props }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={ICON_STROKE}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
    {...props}
  >
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5C8.6 7.4 8.6 16.6 12 20.5" />
    <path d="M12 3.5C15.4 7.4 15.4 16.6 12 20.5" />
    <line x1="3.8" y1="12" x2="20.2" y2="12" />
  </svg>
));
