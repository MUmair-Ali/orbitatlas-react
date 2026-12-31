import gsap from 'gsap';

// Unified orbital motion tokens — gravitational easing & deliberate durations
export const ORBIT_EASE = {
  gravity: 'power4.out',
  glide: 'power3.out',
  portalOpen: 'expo.inOut',
  portalClose: 'power4.inOut',
  exit: 'power2.in',
};

export const ORBIT_DURATION = {
  micro: 0.24,
  reveal: 0.68,
  portal: 0.72,
  stagger: 0.055,
};

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/**
 * Compute exact circular clip-path radius needed to expand organically
 * from any screen-space trigger button rect to cover the full viewport.
 */
export function getOriginClipMetrics(rect) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

  if (!rect || rect.width === 0 || rect.height === 0) {
    return {
      cx: vw - 48,
      cy: 40,
      startRadius: 22,
      endRadius: Math.hypot(vw, vh),
    };
  }

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const startRadius = Math.max(rect.width, rect.height) / 2;

  const distTL = Math.hypot(cx, cy);
  const distTR = Math.hypot(vw - cx, cy);
  const distBL = Math.hypot(cx, vh - cy);
  const distBR = Math.hypot(vw - cx, vh - cy);
  const endRadius = Math.max(distTL, distTR, distBL, distBR) + 24;

  return { cx, cy, startRadius, endRadius };
}

/**
 * Reusable directional masked reveal for editorial display headlines.
 */
export function revealMaskedElements(targets, { delay = 0, stagger = 0.075 } = {}) {
  if (!targets || prefersReducedMotion()) return null;
  return gsap.fromTo(
    targets,
    { y: 28, opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' },
    {
      y: 0,
      opacity: 1,
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: ORBIT_DURATION.reveal,
      delay,
      stagger,
      ease: ORBIT_EASE.glide,
      clearProps: 'transform,opacity,clipPath',
    },
  );
}

/**
 * Subtle magnetic displacement on pointer move for precision orbital buttons.
 */
export function attachMagneticHandlers(strength = 0.22) {
  if (prefersReducedMotion()) return {};
  return {
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse') return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
      gsap.to(el, {
        x,
        y,
        duration: 0.35,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    },
    onPointerLeave: (e) => {
      gsap.to(e.currentTarget, {
        x: 0,
        y: 0,
        duration: 0.52,
        ease: 'elastic.out(1, 0.45)',
        overwrite: 'auto',
      });
    },
  };
}
