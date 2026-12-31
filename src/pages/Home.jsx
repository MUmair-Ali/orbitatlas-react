import { memo, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  HiOutlineArrowDown,
  HiOutlineArrowRight,
  HiOutlineGlobeAlt,
} from 'react-icons/hi2';
import { useGlobeStage } from '../context/GlobeStageContext';
import {
  FEATURED_CHAPTERS,
  WORLD_OVERVIEW,
  formatPopulation,
} from '../data/featuredCoords';
import { ORBIT_EASE, prefersReducedMotion } from '../utils/orbitalMotion';
import './styles/Home.css';

gsap.registerPlugin(ScrollTrigger);

const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

const Home = memo(() => {
  const pageRef = useRef(null);
  const progressBarRef = useRef(null);
  const overviewArcRef = useRef(null);
  const [activeChapterId, setActiveChapterId] = useState(null);
  const { globeStateRef, introComplete, setBearing, startOrbitalFlight } =
    useGlobeStage();

  useEffect(() => {
    const reduced = prefersReducedMotion();

    const ctx = gsap.context(() => {
      // Overall vertical progress hairline
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: pageRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });
      }

      // Scrubbed SVG orbital trajectory arc inside Planetary Overview
      if (overviewArcRef.current && typeof overviewArcRef.current.getTotalLength === 'function') {
        const len = overviewArcRef.current.getTotalLength();
        if (reduced) {
          gsap.set(overviewArcRef.current, { strokeDasharray: len, strokeDashoffset: 0 });
        } else {
          gsap.fromTo(
            overviewArcRef.current,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: '.scrolly-overview',
                start: 'top 80%',
                end: 'bottom 35%',
                scrub: 0.6,
              },
            },
          );
        }
      }

      const setHeroPose = () => {
        setActiveChapterId(null);
        setBearing({ label: 'Orbit Overview', coords: '00.00° N · 00.00° E' });
        Object.assign(globeStateRef.current, {
          x: 1.58,
          y: 0.02,
          mobileX: 0,
          mobileY: -0.45,
          scale: 1.04,
          camZ: 6.75,
          focusLat: undefined,
          focusLng: undefined,
          activeCountry: null,
          autoRotateSpeed: 0.32,
          showMarkers: true,
        });
      };

      ScrollTrigger.create({
        trigger: '.scrolly-hero',
        start: 'top top',
        end: 'bottom 45%',
        onEnter: () => {
          if (introComplete) setHeroPose();
        },
        onEnterBack: setHeroPose,
      });

      const setOverviewPose = () => {
        setActiveChapterId('world');
        setBearing({ label: 'Planetary Scale', coords: '195 Nations' });
        Object.assign(globeStateRef.current, {
          x: 0,
          y: -0.14,
          mobileX: 0,
          mobileY: -0.25,
          scale: 1.15,
          camZ: 6.45,
          focusLat: undefined,
          focusLng: undefined,
          activeCountry: null,
          autoRotateSpeed: 0.26,
          showMarkers: true,
        });
      };

      ScrollTrigger.create({
        trigger: '.scrolly-overview',
        start: 'top 65%',
        end: 'bottom 35%',
        onEnter: setOverviewPose,
        onEnterBack: setOverviewPose,
      });

      if (!reduced) {
        gsap.from('.overview-reveal', {
          y: 26,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: ORBIT_EASE.glide,
          scrollTrigger: {
            trigger: '.scrolly-overview',
            start: 'top 76%',
            once: true,
          },
        });
      }

      // Nation-by-nation 3D orbital rotation chapters
      FEATURED_CHAPTERS.forEach((chapter) => {
        const el = document.getElementById(`chapter-${chapter.id}`);
        if (!el) return;

        const targetX = chapter.align === 'left' ? 1.82 : -1.82;

        const activateChapter = () => {
          setActiveChapterId(chapter.countryName);
          setBearing({
            label: chapter.countryName,
            coords: chapter.coordLabel,
          });
          Object.assign(globeStateRef.current, {
            x: targetX,
            y: 0.04,
            mobileX: 0,
            mobileY: -0.35,
            scale: 1.18,
            camZ: 6.15,
            focusLat: chapter.lat,
            focusLng: chapter.lng,
            activeCountry: chapter.countryName,
            showMarkers: true,
          });
        };

        ScrollTrigger.create({
          trigger: el,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: activateChapter,
          onEnterBack: activateChapter,
        });

        if (!reduced) {
          gsap.from(el.querySelectorAll('.chapter-reveal'), {
            y: 28,
            opacity: 0,
            duration: 0.68,
            stagger: 0.07,
            ease: ORBIT_EASE.glide,
            scrollTrigger: {
              trigger: el,
              start: 'top 76%',
              once: true,
            },
          });
        }
      });

      const setRegionsPose = () => {
        setActiveChapterId('explore');
        setBearing({ label: 'Global Regions', coords: '5 Continents' });
        Object.assign(globeStateRef.current, {
          x: 0,
          y: -1.72,
          mobileX: 0,
          mobileY: -1.48,
          scale: 1.48,
          camZ: 6.65,
          focusLat: undefined,
          focusLng: undefined,
          activeCountry: null,
          autoRotateSpeed: 0.2,
          showMarkers: false,
        });
      };

      ScrollTrigger.create({
        trigger: '.scrolly-regions',
        start: 'top 68%',
        end: 'bottom bottom',
        onEnter: setRegionsPose,
        onEnterBack: setRegionsPose,
      });
    }, pageRef);

    return () => ctx.revert();
  }, [globeStateRef, introComplete, setBearing]);

  // Choreograph Hero text entrance seamlessly as the 3D Earth glides right from center
  useEffect(() => {
    if (!introComplete || prefersReducedMotion() || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-reveal',
        { y: 24, opacity: 0, clipPath: 'inset(0% 0% 18% 0%)' },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.8,
          delay: 0.08,
          stagger: 0.08,
          ease: ORBIT_EASE.glide,
          clearProps: 'transform,opacity,clipPath',
        },
      );
    }, pageRef);

    return () => ctx.revert();
  }, [introComplete]);

  const handleJumpToChapter = (id) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div ref={pageRef} className="home-scrolly">
      {/* Minimal vertical scroll progress rail */}
      <aside className="scroll-progress-rail" aria-label="Story progress">
        <div className="scroll-progress-track">
          <div ref={progressBarRef} className="scroll-progress-fill" />
        </div>
        <div className="scroll-chapter-ticks">
          {FEATURED_CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`scroll-tick-btn ${activeChapterId === ch.countryName ? 'is-active' : ''}`}
              onClick={() => handleJumpToChapter(`chapter-${ch.id}`)}
              title={ch.countryName}
              aria-label={`Jump to ${ch.countryName}`}
            >
              <span className="scroll-tick-line" />
              <span className="scroll-tick-label mono">{ch.indexLabel}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* ACT 1 — HERO */}
      <section className="scrolly-hero">
        <div className="container hero-inner">
          <div className="hero-content">
            <p className="chapter-kicker hero-reveal">Interactive Earth Atlas</p>
            <h1 className="hero-title hero-reveal">
              Explore the world, <br />
              one <em>orbit</em> at a time.
            </h1>
            <p className="hero-subtitle hero-reveal">
              Discover the geography, flags, populations, and living stories of
              every nation suspended across a single shared sphere. Click any
              marker on the globe to launch an orbital flight.
            </p>
            <div className="hero-cta-row hero-reveal">
              <NavLink to="/country" className="btn-primary">
                <span>Explore 250 Nations</span>
                <HiOutlineArrowRight aria-hidden="true" />
              </NavLink>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => startOrbitalFlight()}
              >
                <HiOutlineGlobeAlt aria-hidden="true" />
                <span>Launch Orbital Flight</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className="hero-scroll-cue hero-reveal"
            onClick={() => handleJumpToChapter('overview-section')}
            aria-label="Scroll to world overview"
          >
            <span className="condensed">Scroll to orbit</span>
            <HiOutlineArrowDown className="scroll-cue-arrow" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* ACT 2 — SCALE OF OUR WORLD */}
      <section id="overview-section" className="scrolly-overview">
        <svg
          className="overview-orbit-svg"
          viewBox="0 0 1200 420"
          fill="none"
          aria-hidden="true"
        >
          <path
            ref={overviewArcRef}
            d="M 40 340 Q 600 -40 1160 320"
            stroke="rgba(216, 155, 102, 0.34)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>

        <div className="container overview-inner">
          <p className="chapter-kicker overview-reveal">Planetary Overview</p>
          <h2 className="overview-title overview-reveal">
            195 nations suspended across <em>one shared sphere</em>.
          </h2>
          <p className="overview-copy overview-reveal">
            {WORLD_OVERVIEW?.interestingFact}
          </p>

          <div className="overview-metrics overview-reveal">
            <div className="overview-metric">
              <span className="metric-num mono">195</span>
              <span className="metric-label condensed">Recognized countries</span>
            </div>
            <div className="overview-metric">
              <span className="metric-num mono">193</span>
              <span className="metric-label condensed">UN member states</span>
            </div>
            <div className="overview-metric">
              <span className="metric-num mono">2</span>
              <span className="metric-label condensed">Observer states</span>
            </div>
          </div>
        </div>
      </section>

      {/* ACT 3 — SCROLL-DRIVEN 3D DESTINATION CHAPTERS */}
      <div className="scrolly-chapters" id="world-tour">
        {FEATURED_CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            id={`chapter-${chapter.id}`}
            className={`scrolly-chapter align-${chapter.align}`}
          >
            <div className="container chapter-grid">
              <article className="chapter-editorial">
                <div className="chapter-header-row chapter-reveal">
                  {chapter.flagUrl && (
                    <div className="chapter-flag-plate">
                      <img
                        src={chapter.flagUrl}
                        alt={`Flag of ${chapter.countryName}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div>
                    <p className="chapter-kicker chapter-kicker-tight">
                      {chapter.indexLabel} · Featured Destination
                    </p>
                    <p className="chapter-coords mono">{chapter.coordLabel}</p>
                  </div>
                </div>

                <h2 className="chapter-title chapter-reveal">
                  {chapter.countryName}
                </h2>

                <div className="meta-line chapter-reveal">
                  <span>Capital {chapter.capital}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>Pop. {formatPopulation(chapter.population)}</span>
                </div>

                <p className="chapter-fact chapter-reveal">
                  {chapter.interestingFact}
                </p>

                <div className="chapter-actions chapter-reveal">
                  <NavLink
                    to={`/country/${encodeURIComponent(chapter.countryName)}`}
                    className="btn-text-link"
                  >
                    <span>Inspect {chapter.countryName}</span>
                    <HiOutlineArrowRight aria-hidden="true" />
                  </NavLink>

                  <button
                    type="button"
                    className="btn-ghost chapter-fly-btn"
                    onClick={() => startOrbitalFlight(chapter.countryName)}
                  >
                    <HiOutlineGlobeAlt aria-hidden="true" />
                    <span>Fly Here</span>
                  </button>
                </div>
              </article>
            </div>
          </section>
        ))}
      </div>

      {/* ACT 4 — CONTINENTAL PORTAL */}
      <section className="scrolly-regions">
        <div className="container regions-inner">
          <div className="regions-header">
            <p className="chapter-kicker">Continue Exploring</p>
            <h2 className="regions-title">
              Navigate by <em>region</em>
            </h2>
            <p className="regions-subtitle">
              Open the complete directory to search, sort by population or area,
              and inspect official profiles and 2D flags from across the globe.
            </p>
          </div>

          <div className="regions-list">
            {REGIONS.map((region, idx) => (
              <NavLink
                key={region}
                to={`/country?region=${encodeURIComponent(region)}`}
                className="region-row"
              >
                <span className="region-index mono">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="region-name">{region}</span>
                <HiOutlineArrowRight className="region-arrow" aria-hidden="true" />
              </NavLink>
            ))}
          </div>

          <div className="regions-cta">
            <NavLink to="/country" className="btn-primary">
              <span>Open Full Country Atlas</span>
              <HiOutlineArrowRight aria-hidden="true" />
            </NavLink>
            <NavLink to="/contact" className="btn-ghost">
              <span>Correspondence</span>
            </NavLink>
          </div>
        </div>
      </section>
    </div>
  );
});

export default Home;