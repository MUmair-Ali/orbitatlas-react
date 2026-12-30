import { memo, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import './styles/OrbitalPreloader.css';

const OrbitalPreloader = memo(({ isReady = false, onRevealComplete }) => {
  const [hidden, setHidden] = useState(false);
  const overlayRef = useRef(null);
  const dockRef = useRef(null);
  const barRef = useRef(null);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced && isReady) {
      onRevealComplete?.();
      setHidden(true);
      return;
    }

    if (dockRef.current && !dismissedRef.current) {
      gsap.fromTo(
        dockRef.current,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' },
      );
    }

    if (barRef.current) {
      gsap.to(barRef.current, {
        scaleX: isReady ? 1 : 0.72,
        duration: isReady ? 0.42 : 0.85,
        ease: 'power2.out',
      });
    }
  }, [isReady, onRevealComplete]);

  useEffect(() => {
    if (!isReady || dismissedRef.current) return;
    dismissedRef.current = true;

    // Give the centered 3D Earth a brief cinematic beat before gliding straight into the hero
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
        y: 16,
        opacity: 0,
        duration: 0.42,
        ease: 'power2.in',
      }).to(
        overlayRef.current,
        {
          opacity: 0,
          duration: 0.58,
          ease: 'power2.out',
        },
        '-=0.28',
      );
    }, 680);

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
      {/* Minimal lower-third brand dock so the centered spinning 3D Earth remains unobstructed */}
      <div ref={dockRef} className="preloader-dock">
        <div className="preloader-brand">
          <img src="/globe.png" alt="" className="preloader-mark" width="24" height="24" />
          <span className="preloader-title">OrbitAtlas</span>
        </div>
        <div className="preloader-track" aria-hidden="true">
          <div ref={barRef} className="preloader-bar" />
        </div>
        <p className="preloader-caption mono">
          {isReady ? 'Entering orbit' : 'Preparing planetary atlas'}
        </p>
      </div>
    </div>
  );
});

export default OrbitalPreloader;
