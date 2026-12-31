import { memo, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import gsap from 'gsap';
import {
  HiOutlineArrowLeft,
  HiOutlineArrowRight,
  HiOutlineXMark,
} from 'react-icons/hi2';
import { formatPopulation } from '../../data/featuredCoords';
import { ORBIT_EASE, prefersReducedMotion } from '../../utils/orbitalMotion';
import './styles/OrbitalFlightHUD.css';

const OrbitalFlightHUD = memo(({ target, index, total, onPrev, onNext, onClose }) => {
  const cardRef = useRef(null);
  const targetName = target?.countryName;

  useEffect(() => {
    if (!targetName || !cardRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.44,
          ease: ORBIT_EASE.glide,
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
        <p className="flight-hud-kicker condensed">
          <span className="mono flight-hud-num">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <span className="flight-hud-dash" aria-hidden="true" />
          <span>Orbital Flight</span>
        </p>

        <button
          type="button"
          className="btn-orbital-circle flight-hud-close"
          onClick={onClose}
          aria-label="Exit orbital flight"
        >
          <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="26" />
          </svg>
          <HiOutlineXMark size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="flight-hud-heading">
        {target.flagUrl && (
          <div className="flight-hud-flag-frame">
            <img
              src={target.flagUrl}
              alt={`Flag of ${target.countryName}`}
              className="flight-hud-flag"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
        <div className="flight-hud-title-wrap">
          <h2 className="flight-hud-title">{target.countryName}</h2>
          <p className="flight-hud-coords mono">{target.coordLabel}</p>
        </div>
      </div>

      <dl className="flight-hud-specs">
        <div>
          <dt>Capital</dt>
          <dd>{target.capital}</dd>
        </div>
        <div>
          <dt>Population</dt>
          <dd className="mono">{formatPopulation(target.population)}</dd>
        </div>
      </dl>

      <p className="flight-hud-fact">{target.interestingFact}</p>

      <div className="flight-hud-actions">
        <div className="flight-step-controls">
          <button
            type="button"
            className="btn-orbital-circle flight-step-circle"
            onClick={onPrev}
            aria-label="Fly to previous destination"
          >
            <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="26" />
            </svg>
            <HiOutlineArrowLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn-orbital-circle flight-step-circle"
            onClick={onNext}
            aria-label="Fly to next destination"
          >
            <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="26" />
            </svg>
            <HiOutlineArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <NavLink
          to={`/country/${encodeURIComponent(target.countryName)}`}
          className="btn-primary flight-profile-btn"
          onClick={onClose}
        >
          <span className="btn-label">Open Dossier</span>
          <HiOutlineArrowRight aria-hidden="true" />
        </NavLink>
      </div>
    </aside>
  );
});

export default OrbitalFlightHUD;
