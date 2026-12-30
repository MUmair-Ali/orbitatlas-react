import { memo, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import gsap from 'gsap';
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineXMark,
} from 'react-icons/hi2';
import { formatPopulation } from '../../data/featuredCoords';
import './styles/OrbitalFlightHUD.css';

const OrbitalFlightHUD = memo(({ target, index, total, onPrev, onNext, onClose }) => {
  const cardRef = useRef(null);
  const targetName = target?.countryName;

  useEffect(() => {
    if (!targetName || !cardRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      );
    }, cardRef);

    return () => ctx.revert();
  }, [targetName]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight') onNext?.();
      if (e.key === 'ArrowLeft') onPrev?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onPrev, onNext, onClose]);

  if (!target) return null;

  return (
    <aside
      ref={cardRef}
      className="orbital-flight-hud"
      aria-label={`Orbital view of ${target.countryName}`}
    >
      <div className="flight-hud-top">
        <p className="flight-hud-kicker mono">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          <span className="meta-sep" aria-hidden="true">·</span>
          <span>Orbital Flight</span>
        </p>
        <button
          type="button"
          className="flight-hud-close"
          onClick={onClose}
          aria-label="Exit orbital flight"
        >
          <HiOutlineXMark size={18} />
        </button>
      </div>

      <div className="flight-hud-heading">
        {target.flagUrl && (
          <img
            src={target.flagUrl}
            alt={`Flag of ${target.countryName}`}
            className="flight-hud-flag"
            referrerPolicy="no-referrer"
          />
        )}
        <h2 className="flight-hud-title">{target.countryName}</h2>
      </div>

      <div className="meta-line flight-hud-meta">
        <span>Capital {target.capital}</span>
        <span className="meta-sep" aria-hidden="true">·</span>
        <span>Pop. {formatPopulation(target.population)}</span>
        <span className="meta-sep" aria-hidden="true">·</span>
        <span>{target.coordLabel}</span>
      </div>

      <p className="flight-hud-fact">{target.interestingFact}</p>

      <div className="flight-hud-actions">
        <div className="flight-step-controls">
          <button
            type="button"
            className="flight-step-btn"
            onClick={onPrev}
            aria-label="Fly to previous destination"
          >
            <HiOutlineArrowLeft size={16} aria-hidden="true" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            className="flight-step-btn"
            onClick={onNext}
            aria-label="Fly to next destination"
          >
            <span>Next</span>
            <HiOutlineArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        <NavLink
          to={`/country/${encodeURIComponent(target.countryName)}`}
          className="btn-primary flight-profile-btn"
          onClick={onClose}
        >
          <span className="btn-label">Open Profile</span>
          <HiOutlineArrowRight className="btn-icon" aria-hidden="true" />
        </NavLink>
      </div>
    </aside>
  );
});

export default OrbitalFlightHUD;
