import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { HiOutlineArrowRight, HiOutlineXMark } from 'react-icons/hi2';
import { useGlobeStage } from '../../context/GlobeStageContext';
import footerContent from '../../api/footer.json';
import orbitHorizonImg from '../../assets/images/nav_orbit_horizon_1798643864566.jpg';
import sunriseLimbImg from '../../assets/images/nav_sunrise_limb_1798643863693.jpg';
import './styles/Headers.css';

const MENU_LINKS = [
  { key: 'home', label: 'Home', to: '/' },
  { key: 'flight', label: 'Orbital Flight', action: 'flight' },
  { key: 'about', label: 'World Facts', to: '/about' },
  { key: 'country', label: 'Country Atlas', to: '/country' },
  { key: 'contact', label: 'Contact', to: '/contact' },
];

const Headers = memo(() => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredKey, setHoveredKey] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();
  const { startOrbitalFlight } = useGlobeStage();

  const overlayRef = useRef(null);
  const panelRef = useRef(null);
  const animatingRef = useRef(false);

  const closeMenu = useCallback(() => {
    if (!menuOpen || animatingRef.current) return;
    setHoveredKey(null);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !panelRef.current || !overlayRef.current) {
      setMenuOpen(false);
      return;
    }

    animatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        animatingRef.current = false;
        setMenuOpen(false);
      },
    });

    tl.to(panelRef.current.querySelectorAll('.bento-anim'), {
      y: 14,
      opacity: 0,
      duration: 0.22,
      stagger: 0.025,
      ease: 'power2.in',
    })
      .to(
        panelRef.current,
        {
          scale: 0.96,
          opacity: 0,
          duration: 0.28,
          ease: 'power3.inOut',
        },
        '-=0.1',
      )
      .to(
        overlayRef.current,
        {
          opacity: 0,
          duration: 0.2,
          ease: 'power2.out',
        },
        '-=0.18',
      );
  }, [menuOpen]);

  const openMenu = useCallback(() => {
    if (menuOpen || animatingRef.current) return;
    setMenuOpen(true);
  }, [menuOpen]);

  // Close menu automatically when navigating
  useEffect(() => {
    setMenuOpen(false);
    setHoveredKey(null);
  }, [location.pathname]);

  // Scroll-responsive header elevation & reading progress hairline
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 40);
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

  // Escape key dismissal
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, closeMenu]);

  // Choreograph rounded sky-blue bento panel entrance (matching reference video)
  useEffect(() => {
    if (!menuOpen) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !panelRef.current || !overlayRef.current) return;

    animatingRef.current = true;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          animatingRef.current = false;
        },
      });

      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: 'power2.out' },
      )
        .fromTo(
          panelRef.current,
          { scale: 0.94, y: 12, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.48,
            ease: 'power4.out',
          },
          '-=0.14',
        )
        .fromTo(
          panelRef.current.querySelectorAll('.bento-anim'),
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.46,
            stagger: 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          '-=0.28',
        );
    }, overlayRef);

    return () => {
      ctx.revert();
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleLaunchFlight = useCallback(() => {
    closeMenu();
    window.setTimeout(() => {
      startOrbitalFlight();
    }, 240);
  }, [closeMenu, startOrbitalFlight]);

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container header-inner">
        {/* Left: Brand Mark */}
        <NavLink to="/" className="header-brand" aria-label="OrbitAtlas home">
          <img
            src="/globe.png"
            alt=""
            className="header-logo-mark"
            width="24"
            height="24"
          />
          <span className="header-wordmark">OrbitAtlas</span>
        </NavLink>

        {/* Right: Quiet micro-links + minimal bento trigger icon (matching video closed state) */}
        <div className="header-right">
          <nav className="header-micro-nav" aria-label="Quick navigation">
            <NavLink to="/country" className="header-micro-link">
              Explore Atlas
            </NavLink>
            <NavLink to="/about" className="header-micro-link">
              World Facts
            </NavLink>
          </nav>

          <button
            type="button"
            className="header-trigger-btn"
            onClick={openMenu}
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
          >
            <span className="trigger-grid" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* Live hairline scroll progress indicator */}
      <div className="header-progress-track" aria-hidden="true">
        <div
          className="header-progress-fill"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* Floating Rounded Bento Menu Overlay (inspired by reference video) */}
      {menuOpen && (
        <div
          ref={overlayRef}
          className="bento-menu-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          onClick={(e) => {
            if (e.target === overlayRef.current) closeMenu();
          }}
        >
          <div ref={panelRef} className="bento-menu-panel">
            {/* Subtle bottom-right concentric orbital arc watermark */}
            <svg
              className="bento-orbital-watermark"
              viewBox="0 0 360 360"
              fill="none"
              aria-hidden="true"
            >
              {Array.from({ length: 18 }).map((_, i) => (
                <circle
                  key={i}
                  cx="210"
                  cy="195"
                  r={40 + i * 10}
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1"
                />
              ))}
            </svg>

            {/* Panel Header Bar (Brand inside left, circular X button top-right) */}
            <div className="bento-panel-top">
              <NavLink to="/" className="bento-brand" onClick={closeMenu}>
                <img
                  src="/globe.png"
                  alt=""
                  width="22"
                  height="22"
                  className="bento-brand-mark"
                />
                <span>OrbitAtlas</span>
              </NavLink>

              <button
                type="button"
                className="bento-close-btn"
                onClick={closeMenu}
                aria-label="Close navigation menu"
              >
                <HiOutlineXMark size={20} />
              </button>
            </div>

            {/* 3-Column Editorial Bento Grid */}
            <div className="bento-grid">
              {/* Column 1: Two stacked rounded visual cards */}
              <div className="bento-col-left">
                <NavLink
                  to="/country"
                  className="bento-card bento-card-photo bento-anim"
                  onClick={closeMenu}
                >
                  <img
                    src={orbitHorizonImg}
                    alt="Aerial view of emerald coastline and cobalt ocean currents"
                    className="bento-card-img"
                  />
                  <span className="bento-card-scrim" aria-hidden="true" />
                  <span className="bento-card-pill">
                    <span>Explore Atlas</span>
                    <HiOutlineArrowRight size={13} aria-hidden="true" />
                  </span>
                </NavLink>

                <NavLink
                  to="/about"
                  className="bento-card bento-card-light bento-anim"
                  onClick={closeMenu}
                >
                  <div className="bento-light-copy">
                    <span className="bento-light-top">explore</span>
                    <span className="bento-light-bottom">every nation</span>
                  </div>
                  <img
                    src="/banner.png"
                    alt="Planet Earth globe"
                    className="bento-earth-cutout"
                  />
                </NavLink>
              </div>

              {/* Column 2: One tall full-height orbital sunrise feature card */}
              <button
                type="button"
                className="bento-card bento-card-tall bento-anim"
                onClick={handleLaunchFlight}
              >
                <img
                  src={sunriseLimbImg}
                  alt="Sunrise glow along Earth's curved orbital horizon"
                  className="bento-card-img"
                />
                <span className="bento-card-scrim is-tall" aria-hidden="true" />
                <span className="bento-card-pill">
                  <span>Orbital Flight</span>
                  <HiOutlineArrowRight size={13} aria-hidden="true" />
                </span>
              </button>

              {/* Column 3: Monumental serif navigation links with sibling hover dimming + footer info */}
              <div className="bento-col-nav">
                <nav
                  className={`bento-nav-list ${hoveredKey ? 'has-hover' : ''}`}
                  aria-label="Primary menu"
                  onMouseLeave={() => setHoveredKey(null)}
                >
                  {MENU_LINKS.map((item) => {
                    const isHovered = hoveredKey === item.key;
                    if (item.action === 'flight') {
                      return (
                        <button
                          key={item.key}
                          type="button"
                          className={`bento-nav-item bento-anim ${isHovered ? 'is-focused' : ''}`}
                          onMouseEnter={() => setHoveredKey(item.key)}
                          onFocus={() => setHoveredKey(item.key)}
                          onClick={handleLaunchFlight}
                        >
                          {item.label}
                        </button>
                      );
                    }
                    return (
                      <NavLink
                        key={item.key}
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          `bento-nav-item bento-anim ${isActive ? 'is-current' : ''} ${isHovered ? 'is-focused' : ''}`
                        }
                        onMouseEnter={() => setHoveredKey(item.key)}
                        onFocus={() => setHoveredKey(item.key)}
                        onClick={closeMenu}
                      >
                        {item.label}
                      </NavLink>
                    );
                  })}
                </nav>

                <div className="bento-meta bento-anim">
                  <p className="bento-meta-heading mono">Connect</p>
                  <div className="bento-meta-links">
                    {footerContent.map(({ title, value }) => (
                      <span key={title} className="bento-meta-item">
                        {value}
                      </span>
                    ))}
                    <a
                      href="https://github.com/MUmair-Ali"
                      target="_blank"
                      rel="noreferrer"
                      className="bento-meta-link"
                    >
                      GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
});

export default Headers;