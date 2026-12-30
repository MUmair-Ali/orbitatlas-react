import { memo, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HiOutlineArrowRight, HiOutlineArrowDown } from 'react-icons/hi2';
import { useGlobeStage } from '../context/GlobeStageContext';
import {
  FEATURED_CHAPTERS,
  WORLD_OVERVIEW,
  formatPopulation,
} from '../data/featuredCoords';
import './styles/Home.css';

gsap.registerPlugin(ScrollTrigger);

const REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

const Home = memo(() => {
  const pageRef = useRef(null);
  const progressBarRef = useRef(null);
  const [activeChapterId, setActiveChapterId] = useState(null);
  const { globeStateRef, introComplete } = useGlobeStage();

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Overall scroll progress hairline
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

      const setHeroPose = () => {
        setActiveChapterId(null);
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
          autoRotateSpeed: 0.34,
          showMarkers: true,
        });
      };

      // Hero stage trigger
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
          autoRotateSpeed: 0.28,
          showMarkers: true,
        });
      };

      // Global overview scale chapter
      ScrollTrigger.create({
        trigger: '.scrolly-overview',
        start: 'top 65%',
        end: 'bottom 35%',
        onEnter: setOverviewPose,
        onEnterBack: setOverviewPose,
      });

      if (!prefersReduced) {
        gsap.from('.overview-reveal', {
          y: 28,
          opacity: 0,
          duration: 0.75,
          stagger: 0.1,
          ease: 'power3.out',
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

        if (!prefersReduced) {
          gsap.from(el.querySelectorAll('.chapter-reveal'), {
            y: 30,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 75%',
              once: true,
            },
          });
        }
      });

      const setRegionsPose = () => {
        setActiveChapterId('explore');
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

      // Closing regions horizon portal
      ScrollTrigger.create({
        trigger: '.scrolly-regions',
        start: 'top 68%',
        end: 'bottom bottom',
        onEnter: setRegionsPose,
        onEnterBack: setRegionsPose,
      });
    }, pageRef);

    return () => ctx.revert();
  }, [globeStateRef, introComplete]);

  // Choreograph Hero text entrance seamlessly as the 3D Earth glides right from center
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!introComplete || prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-reveal',
        { y: 26, opacity: 0, clipPath: 'inset(0% 0% 18% 0%)' },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.82,
          delay: 0.12,
          stagger: 0.085,
          ease: 'power3.out',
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
              <span className="scroll-tick-label">{ch.indexLabel}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* ACT 1 — HERO */}
      <section className="scrolly-hero">
        <div className="container hero-inner">
          <div className="hero-content">
            <h1 className="hero-title hero-reveal">
              Explore <span className="hero-accent">Atlas</span>, One Orbit at a Time
            </h1>
            <p className="hero-subtitle hero-reveal">
              Discover the history, culture, and beauty of every nation. Sort,
              search, and filter through countries to find the details you need.
            </p>
            <div className="hero-cta-row hero-reveal">
              <NavLink to="/country" className="btn-primary">
                <span className="btn-label">Explore Countries</span>
                <HiOutlineArrowRight className="btn-icon" aria-hidden="true" />
              </NavLink>
              <NavLink to="/about" className="btn-text-link">
                <span>World Facts</span>
                <HiOutlineArrowRight aria-hidden="true" />
              </NavLink>
            </div>
          </div>

          <button
            type="button"
            className="hero-scroll-cue hero-reveal"
            onClick={() => handleJumpToChapter('overview-section')}
            aria-label="Scroll to world overview"
          >
            <span>Scroll to orbit</span>
            <HiOutlineArrowDown className="scroll-cue-arrow" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* ACT 2 — SCALE OF OUR WORLD */}
      <section id="overview-section" className="scrolly-overview">
        <div className="container overview-inner">
          <p className="chapter-kicker overview-reveal">Planetary Overview</p>
          <h2 className="overview-title overview-reveal">
            195 nations suspended across one shared sphere.
          </h2>
          <p className="overview-copy overview-reveal">
            {WORLD_OVERVIEW?.interestingFact}
          </p>

          <div className="overview-metrics overview-reveal">
            <div className="overview-metric">
              <span className="metric-num mono">195</span>
              <span className="metric-label">Recognized countries</span>
            </div>
            <div className="overview-metric">
              <span className="metric-num mono">193</span>
              <span className="metric-label">UN member states</span>
            </div>
            <div className="overview-metric">
              <span className="metric-num mono">2</span>
              <span className="metric-label">Observer states</span>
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
                <p className="chapter-kicker chapter-reveal">
                  {chapter.indexLabel}. Featured Destination
                </p>
                <h2 className="chapter-title chapter-reveal">
                  {chapter.countryName}
                </h2>
                <div className="meta-line chapter-reveal">
                  <span>Capital {chapter.capital}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>Pop. {formatPopulation(chapter.population)}</span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>{chapter.coordLabel}</span>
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
            <h2 className="regions-title">Navigate by region</h2>
            <p className="regions-subtitle">
              Open the complete directory to search, sort alphabetically or by
              population, and inspect official profiles from across the globe.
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
              <span className="btn-label">Open Full Country Atlas</span>
              <HiOutlineArrowRight className="btn-icon" aria-hidden="true" />
            </NavLink>
            <NavLink to="/contact" className="btn-ghost">
              <span className="btn-label">Get in Touch</span>
            </NavLink>
          </div>
        </div>
      </section>
    </div>
  );
});

export default Home;