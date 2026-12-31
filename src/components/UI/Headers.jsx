import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { IconArrowUpRight, IconClose } from './AtlasIcons';
import { BrandLogo } from './BrandLogo';
import { useGlobeStage } from '../../context/GlobeStageContext';
import {
  ORBIT_EASE,
  attachMagneticHandlers,
  getOriginClipMetrics,
  prefersReducedMotion,
} from '../../utils/orbitalMotion';
import footerContent from '../../api/footer.json';
import './styles/Headers.css';

const ORBIT_HORIZON_IMG = '/images/orbit-horizon.webp';
const SUNRISE_LIMB_IMG = '/images/sunrise-limb.webp';
const ATLAS_TOPO_IMG = '/images/atlas-topo.webp';
const BANNER_OPT_IMG = '/images/banner-opt.webp';

const MENU_LINKS = [
  {
    key: 'home',
    index: '01',
    label: 'Home',
    to: '/',
    meta: 'Orbital Narrative',
    coords: '00.00° N · 00.00° E',
    caption: 'Begin above the living planet and trace seven curated destinations along the terminator.',
    image: ORBIT_HORIZON_IMG,
    imageAlt: 'Aerial satellite perspective of coastal emerald islands and cobalt ocean currents',
  },
  {
    key: 'flight',
    index: '02',
    label: 'Orbital Flight',
    action: 'flight',
    meta: 'Interactive 3D Tour',
    coords: '28.39° N · 84.12° E',
    caption: 'Launch a curved great-circle camera flight across featured markers on the persistent 3D globe.',
    image: SUNRISE_LIMB_IMG,
    imageAlt: 'Warm sunrise terminator illuminating Earth atmosphere from low orbit',
  },
  {
    key: 'about',
    index: '03',
    label: 'World Facts',
    to: '/about',
    meta: 'Curated Almanac',
    coords: '20.00° N · 12.00° E',
    caption: 'An editorial ledger of notable nations, capitals, populations, and planetary milestones.',
    image: BANNER_OPT_IMG,
    imageAlt: 'High-contrast globe rendering of planet Earth suspended in deep space',
    isGlobePlate: true,
  },
  {
    key: 'country',
    index: '04',
    label: 'Country Atlas',
    to: '/country',
    meta: 'Complete Directory',
    coords: '250 Nations',
    caption: 'Search, filter, and inspect every nation with official 2D flag plates and geographic dossiers.',
    image: ATLAS_TOPO_IMG,
    imageAlt: 'Satellite topography of snow-capped Himalayan ridges and glacial river basins',
  },
  {
    key: 'contact',
    index: '05',
    label: 'Contact',
    to: '/contact',
    meta: 'Correspondence',
    coords: '24.86° N · 67.00° E',
    caption: 'Reach out with geographic corrections, atlas suggestions, or collaboration inquiries.',
    image: SUNRISE_LIMB_IMG,
    imageAlt: 'Orbital horizon glow sweeping over Earth cloud cover',
  },
];

function getInitialActiveKey(pathname) {
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/country')) return 'country';
  if (pathname.startsWith('/contact')) return 'contact';
  return 'home';
}

const Headers = memo(() => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);
  const [activePreviewKey, setActivePreviewKey] = useState('home');
  const [hoveredKey, setHoveredKey] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const location = useLocation();
  const { startOrbitalFlight, bearing } = useGlobeStage();

  const triggerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const portalRef = useRef(null);
  const apertureImgRef = useRef(null);
  const timelineRef = useRef(null);
  const isClosingRef = useRef(false);
  const lastFocusedRef = useRef(null);

  const magneticProps = attachMagneticHandlers(0.18);

  const activePreview =
    MENU_LINKS.find((item) => item.key === (hoveredKey || activePreviewKey)) ||
    MENU_LINKS[0];

  // Scroll-responsive header surface & progress hairline
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 32);
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [location.pathname]);

  // Smooth origin-based closing morph back into recalculated trigger coordinates
  const closeMenu = useCallback(
    ({ immediate = false } = {}) => {
      if (!portalMounted) return;

      timelineRef.current?.kill();
      setHoveredKey(null);
      setMenuOpen(false);
      document.body.style.overflow = '';

      const portalEl = portalRef.current;
      const restoreFocus = () => {
        const target = lastFocusedRef.current || triggerRef.current;
        if (target && typeof target.focus === 'function') {
          window.requestAnimationFrame(() => target.focus());
        }
      };

      if (immediate || prefersReducedMotion() || !portalEl) {
        isClosingRef.current = false;
        setPortalMounted(false);
        restoreFocus();
        return;
      }

      isClosingRef.current = true;
      const rect = triggerRef.current?.getBoundingClientRect();
      const { cx, cy, startRadius } = getOriginClipMetrics(rect);

      const tl = gsap.timeline({
        onComplete: () => {
          isClosingRef.current = false;
          setPortalMounted(false);
          restoreFocus();
        },
      });
      timelineRef.current = tl;

      tl.to(portalEl.querySelectorAll('.portal-reveal'), {
        y: 12,
        opacity: 0,
        duration: 0.2,
        stagger: { each: 0.02, from: 'end' },
        ease: 'power2.in',
      })
        .to(
          portalEl.querySelectorAll('.portal-arc'),
          {
            opacity: 0,
            duration: 0.22,
            ease: 'power2.in',
          },
          '<',
        )
        .to(
          portalEl,
          {
            clipPath: `circle(${startRadius}px at ${cx}px ${cy}px)`,
            duration: 0.58,
            ease: ORBIT_EASE.portalClose,
          },
          '-=0.06',
        )
        .to(
          portalEl,
          {
            opacity: 0,
            duration: 0.14,
            ease: 'power1.out',
          },
          '-=0.12',
        );
    },
    [portalMounted],
  );

  const openMenu = useCallback(() => {
    lastFocusedRef.current = document.activeElement;
    timelineRef.current?.kill();
    isClosingRef.current = false;
    setActivePreviewKey(getInitialActiveKey(location.pathname));
    setHoveredKey(null);
    setMenuOpen(true);
    setPortalMounted(true);
  }, [location.pathname]);

  // Run origin-expanding morph right after the portal mounts into document.body
  useEffect(() => {
    if (!portalMounted || !menuOpen || isClosingRef.current) return;
    const portalEl = portalRef.current;
    if (!portalEl) return;

    document.body.style.overflow = 'hidden';
    timelineRef.current?.kill();

    if (prefersReducedMotion()) {
      gsap.set(portalEl, { clipPath: 'circle(150% at 95% 5%)', opacity: 1 });
      gsap.set(portalEl.querySelectorAll('.portal-reveal'), { opacity: 1, y: 0 });
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();
    const { cx, cy, startRadius, endRadius } = getOriginClipMetrics(rect);

    const arcs = portalEl.querySelectorAll('.portal-arc');
    arcs.forEach((arc) => {
      if (typeof arc.getTotalLength === 'function') {
        const len = arc.getTotalLength();
        gsap.set(arc, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
      }
    });

    gsap.set(portalEl, {
      clipPath: `circle(${startRadius}px at ${cx}px ${cy}px)`,
      opacity: 1,
    });
    gsap.set(portalEl.querySelectorAll('.portal-reveal'), {
      opacity: 0,
      y: 24,
    });
    gsap.set(portalEl.querySelector('.portal-aperture-wrap'), {
      clipPath: 'inset(14% 0% 14% 0%)',
      opacity: 0,
    });

    const tl = gsap.timeline();
    timelineRef.current = tl;

    tl.to(portalEl, {
      clipPath: `circle(${endRadius}px at ${cx}px ${cy}px)`,
      duration: 0.7,
      ease: ORBIT_EASE.portalOpen,
    })
      .to(
        arcs,
        {
          strokeDashoffset: 0,
          duration: 0.95,
          stagger: 0.08,
          ease: 'power3.out',
        },
        '-=0.45',
      )
      .to(
        portalEl.querySelectorAll('.portal-reveal'),
        {
          opacity: 1,
          y: 0,
          duration: 0.52,
          stagger: 0.055,
          ease: ORBIT_EASE.glide,
          clearProps: 'transform',
        },
        '-=0.72',
      )
      .to(
        portalEl.querySelector('.portal-aperture-wrap'),
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          duration: 0.62,
          ease: ORBIT_EASE.glide,
        },
        '-=0.58',
      );

    return () => {
      timelineRef.current?.kill();
    };
  }, [portalMounted, menuOpen]);

  // Subtle directional wipe & scale settle when hovering/focusing different destinations
  useEffect(() => {
    if (!portalMounted || !apertureImgRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      apertureImgRef.current,
      { scale: 1.07, opacity: 0.72 },
      { scale: 1, opacity: 1, duration: 0.48, ease: 'power3.out', overwrite: 'auto' },
    );
  }, [activePreview.key, portalMounted]);

  // Ensure body scroll lock clears on unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = '';
      timelineRef.current?.kill();
    };
  }, []);

  // Keyboard dismissal (Escape) & dialog focus trap
  useEffect(() => {
    if (!menuOpen) return;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 120);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeMenu();
        return;
      }
      if (e.key === 'Tab' && portalRef.current) {
        const focusables = portalRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, closeMenu]);

  // Close portal on route change safely
  useEffect(() => {
    if (menuOpen) {
      closeMenu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleLaunchFlight = useCallback(() => {
    closeMenu();
    window.setTimeout(() => {
      startOrbitalFlight();
    }, 360);
  }, [closeMenu, startOrbitalFlight]);

  const portalElement =
    portalMounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={portalRef}
            className="orbital-portal"
            role="dialog"
            aria-modal="true"
            aria-label="OrbitAtlas Navigation"
          >
            {/* Subtle concentric orbital trajectory lines */}
            <svg
              className="portal-orbits-svg"
              viewBox="0 0 1440 900"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <circle
                className="portal-arc"
                cx="1040"
                cy="450"
                r="340"
                fill="none"
                stroke="rgba(240,236,227,0.08)"
                strokeWidth="1"
              />
              <circle
                className="portal-arc"
                cx="1040"
                cy="450"
                r="490"
                fill="none"
                stroke="rgba(125,180,232,0.08)"
                strokeWidth="1"
              />
              <ellipse
                className="portal-arc"
                cx="720"
                cy="460"
                rx="640"
                ry="260"
                transform="rotate(-12 720 460)"
                fill="none"
                stroke="rgba(216,155,102,0.12)"
                strokeWidth="1"
              />
            </svg>

            <div className="container portal-shell">
              {/* Top Portal Bar */}
              <div className="portal-header">
                <NavLink
                  to="/"
                  className="portal-brand portal-reveal"
                  onClick={() => closeMenu()}
                >
                  <BrandLogo size={24} />
                </NavLink>

                <button
                  ref={closeBtnRef}
                  type="button"
                  className="btn-orbital-circle portal-close-btn portal-reveal"
                  onClick={() => closeMenu()}
                  aria-label="Close navigation menu"
                >
                  <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
                    <circle cx="28" cy="28" r="26" />
                  </svg>
                  <IconClose size={18} />
                </button>
              </div>

              {/* Asymmetric Editorial Main Canvas */}
              <div className="portal-grid">
                {/* Left Column: Monumental Serif Navigation List */}
                <nav
                  className={`portal-nav ${hoveredKey ? 'has-hover' : ''}`}
                  aria-label="Primary atlas routes"
                  onMouseLeave={() => setHoveredKey(null)}
                >
                  <p className="portal-section-label condensed portal-reveal">
                    Charted Destinations
                  </p>

                  {MENU_LINKS.map((item) => {
                    const isFocused = hoveredKey === item.key;
                    const content = (
                      <>
                        <span className="portal-link-idx mono">{item.index}</span>
                        <span className="portal-link-main">
                          <span className="portal-link-label">{item.label}</span>
                          <span className="portal-link-meta mono">
                            {item.meta} · {item.coords}
                          </span>
                        </span>
                        <IconArrowUpRight
                          size={20}
                          className="portal-link-arrow"
                        />
                      </>
                    );

                    if (item.action === 'flight') {
                      return (
                        <button
                          key={item.key}
                          type="button"
                          className={`portal-nav-item portal-reveal ${isFocused ? 'is-focused' : ''}`}
                          onMouseEnter={() => {
                            setHoveredKey(item.key);
                            setActivePreviewKey(item.key);
                          }}
                          onFocus={() => {
                            setHoveredKey(item.key);
                            setActivePreviewKey(item.key);
                          }}
                          onClick={handleLaunchFlight}
                        >
                          {content}
                        </button>
                      );
                    }

                    return (
                      <NavLink
                        key={item.key}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `portal-nav-item portal-reveal ${isActive ? 'is-current' : ''} ${isFocused ? 'is-focused' : ''}`
                        }
                        onMouseEnter={() => {
                          setHoveredKey(item.key);
                          setActivePreviewKey(item.key);
                        }}
                        onFocus={() => {
                          setHoveredKey(item.key);
                          setActivePreviewKey(item.key);
                        }}
                        onClick={() => closeMenu()}
                      >
                        {content}
                      </NavLink>
                    );
                  })}
                </nav>

                {/* Right Column: Masked Satellite Observation Aperture */}
                <div className="portal-aperture-col">
                  <div className="portal-aperture-wrap">
                    <div
                      className={`portal-aperture-frame ${activePreview.isGlobePlate ? 'is-globe' : ''}`}
                    >
                      <img
                        key={activePreview.key}
                        ref={apertureImgRef}
                        src={activePreview.image}
                        alt={activePreview.imageAlt}
                        className="portal-aperture-img"
                        decoding="async"
                      />
                      <span className="portal-aperture-vignette" aria-hidden="true" />
                      <span className="portal-crosshair tl" aria-hidden="true" />
                      <span className="portal-crosshair br" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="portal-aperture-caption portal-reveal">
                    <div className="portal-aperture-coords mono">
                      <span>{activePreview.meta}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activePreview.coords}</span>
                    </div>
                    <p className="portal-aperture-desc">{activePreview.caption}</p>
                  </div>
                </div>
              </div>

              {/* Bottom Metadata Strip */}
              <div className="portal-footer portal-reveal">
                <div className="portal-contacts">
                  {footerContent.map(({ title, value }) => (
                    <span key={title} className="portal-contact-item mono">
                      {value}
                    </span>
                  ))}
                </div>
                <a
                  href="https://github.com/MUmair-Ali"
                  target="_blank"
                  rel="noreferrer"
                  className="btn-text-link portal-github-link"
                >
                  <span>GitHub · M.Umair Ali</span>
                  <IconArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          {/* Left: Custom Geometric Brand Mark & Wordmark */}
          <NavLink to="/" className="header-brand" aria-label="OrbitAtlas home">
            <BrandLogo size={26} compact />
          </NavLink>

          {/* Center: Live Location-Aware Orbital Bearing Instrument */}
          <div className="header-bearing" aria-live="polite">
            <span className="bearing-dot" aria-hidden="true" />
            <span className="bearing-label condensed">{bearing?.label || 'Orbit Overview'}</span>
            <span className="bearing-divider" aria-hidden="true" />
            <span className="bearing-coords mono">{bearing?.coords || '00.00° N · 00.00° E'}</span>
          </div>

          {/* Right: Quiet link + Circular Origin Trigger */}
          <div className="header-right">
            <NavLink to="/country" className="header-micro-link condensed">
              Atlas
            </NavLink>

            <button
              ref={triggerRef}
              type="button"
              className="header-orbit-trigger"
              onClick={openMenu}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              {...magneticProps}
            >
              <svg className="trigger-orbit-svg" viewBox="0 0 52 52" aria-hidden="true">
                <circle className="trigger-ring-base" cx="26" cy="26" r="24" />
                <circle className="trigger-ring-sweep" cx="26" cy="26" r="24" />
              </svg>
              <span className="trigger-lines" aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>

        {/* Hairline Scroll Progress */}
        <div className="header-progress-track" aria-hidden="true">
          <div
            className="header-progress-fill"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </header>

      {portalElement}
    </>
  );
});

export default Headers;