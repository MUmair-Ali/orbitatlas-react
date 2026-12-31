import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../../utils/orbitalMotion';
import './styles/OrbitalPreloader.css';

const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const OrbitalPreloader = memo(({ isReady = false, onRevealComplete }) => {
  const [hidden, setHidden] = useState(false);
  const overlayRef = useRef(null);
  const dockRef = useRef(null);
  const ringRef = useRef(null);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    if (reduced && isReady) {
      onRevealComplete?.();
      setHidden(true);
      return;
    }

    if (dockRef.current && !dismissedRef.current) {
      gsap.fromTo(
        dockRef.current,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' },
      );
    }

    if (ringRef.current) {
      gsap.to(ringRef.current, {
        strokeDashoffset: isReady ? 0 : RING_CIRCUMFERENCE * 0.34,
        duration: isReady ? 0.32 : 0.72,
        ease: 'power2.out',
      });
    }
  }, [isReady, onRevealComplete]);

  useEffect(() => {
    if (!isReady || dismissedRef.current) return;
    dismissedRef.current = true;

    // Transition promptly once WebGL signals ready — only a brief beat for the ring to lock
    const timer = window.setTimeout(() => {
      onRevealComplete?.();

      if (!overlayRef.current) {
        setHidden(true);
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => setHidden(true),
      });

      tl.to(dockRef.current, {
        y: 12,
        opacity: 0,
        duration: 0.34,
        ease: 'power2.in',
      }).to(
        overlayRef.current,
        {
          opacity: 0,
          duration: 0.46,
          ease: 'power2.out',
        },
        '-=0.2',
      );
    }, 220);

    return () => window.clearTimeout(timer);
  }, [isReady, onRevealComplete]);

  if (hidden) return null;

  return (
    <div
      ref={overlayRef}
      className="orbital-preloader"
      aria-label="Loading OrbitAtlas"
      aria-busy={!isReady}
    >
      {/* Minimal planetary alignment dock floating cleanly below the centered 3D Earth */}
      <div ref={dockRef} className="preloader-dock">
        <div className="preloader-ring-wrap" aria-hidden="true">
          <svg className="preloader-ring-svg" viewBox="0 0 46 46">
            <circle className="preloader-ring-track" cx="23" cy="23" r={RING_RADIUS} />
            <circle
              ref={ringRef}
              className="preloader-ring-progress"
              cx="23"
              cy="23"
              r={RING_RADIUS}
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE}
            />
          </svg>
          <span className="preloader-ring-core" />
        </div>

        <div className="preloader-copy">
          <span className="preloader-title">OrbitAtlas</span>
          <p className="preloader-coords mono">
            {isReady ? 'LAT 00.00° · LNG 00.00° — LOCKED' : 'ALIGNING PLANETARY SPHERE'}
          </p>
        </div>
      </div>
    </div>
  );
});

export default OrbitalPreloader;
