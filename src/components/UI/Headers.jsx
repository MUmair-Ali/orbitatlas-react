import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { HiOutlineBars3, HiOutlineXMark, HiOutlineArrowUpRight } from 'react-icons/hi2';
import './styles/Headers.css';

const NAV_ITEMS = [
  { index: '01', label: 'Home', to: '/', desc: '3D Orbital Tour' },
  { index: '02', label: 'About', to: '/about', desc: 'World Facts Index' },
  { index: '03', label: 'Country', to: '/country', desc: 'Live Atlas Directory' },
  { index: '04', label: 'Contact', to: '/contact', desc: 'Direct Inquiry' },
];

const Headers = memo(() => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const location = useLocation();
  const drawerRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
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

  // Lock body scroll & choreograph menu overlay entrance with GSAP
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      if (drawerRef.current && !prefersReduced) {
        gsap.fromTo(
          drawerRef.current,
          { clipPath: 'inset(0% 0% 100% 0%)', opacity: 1 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
            duration: 0.48,
            ease: 'power4.inOut',
          },
        );
        gsap.fromTo(
          drawerRef.current.querySelectorAll('.menu-overlay-row'),
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.46,
            stagger: 0.055,
            delay: 0.14,
            ease: 'power3.out',
          },
        );
      }
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container header-inner">
        {/* Zone 1: Brand Mark */}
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

        {/* Zone 2: Clean Desktop Navigation */}
        <nav className="header-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `header-link ${isActive ? 'is-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Trigger */}
        <div className="header-actions">
          <NavLink to="/country" className="btn-primary header-cta">
            Explore Atlas
          </NavLink>
          <button
            type="button"
            className="header-menu-btn"
            onClick={toggleMenu}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <HiOutlineXMark size={24} /> : <HiOutlineBars3 size={24} />}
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

      {/* Choreographed Full-Screen Mobile/Tablet Navigation Overlay */}
      <div
        ref={drawerRef}
        className={`menu-overlay ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="container menu-overlay-inner">
          <nav className="menu-overlay-nav" aria-label="Full navigation menu">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                tabIndex={menuOpen ? 0 : -1}
                className={({ isActive }) =>
                  `menu-overlay-row ${isActive ? 'is-active' : ''}`
                }
              >
                <span className="menu-row-index mono">{item.index}</span>
                <span className="menu-row-label">{item.label}</span>
                <span className="menu-row-meta">{item.desc}</span>
                <HiOutlineArrowUpRight className="menu-row-arrow" aria-hidden="true" />
              </NavLink>
            ))}
          </nav>

          <div className="menu-overlay-footer menu-overlay-row">
            <NavLink
              to="/country"
              tabIndex={menuOpen ? 0 : -1}
              className="btn-primary menu-overlay-cta"
            >
              Open Full Country Atlas
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  );
});

export default Headers;