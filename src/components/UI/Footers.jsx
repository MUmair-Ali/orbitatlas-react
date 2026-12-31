import { memo, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  IconArrowUp,
  IconArrowUpRight,
  IconLocation,
  IconMail,
  IconPhone,
} from './AtlasIcons';
import { BrandMark } from './BrandLogo';
import footerContent from '../../api/footer.json';
import { ORBIT_EASE, prefersReducedMotion } from '../../utils/orbitalMotion';
import './styles/Footers.css';

gsap.registerPlugin(ScrollTrigger);

const SUNRISE_LIMB_IMG = '/images/sunrise-limb.webp';

const iconMap = {
  IoCallSharp: <IconPhone size={16} />,
  MdPlace: <IconLocation size={16} />,
  TbMailPlus: <IconMail size={16} />,
};

const Footers = memo(() => {
  const footerRef = useRef(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const arcs = el.querySelectorAll('.footer-orbit-arc');
      arcs.forEach((arc) => {
        if (typeof arc.getTotalLength === 'function') {
          const len = arc.getTotalLength();
          gsap.fromTo(
            arc,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                end: 'bottom bottom',
                scrub: 0.7,
              },
            },
          );
        }
      });

      gsap.from(el.querySelectorAll('.footer-reveal'), {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: ORBIT_EASE.glide,
        scrollTrigger: {
          trigger: el,
          start: 'top 80%',
          once: true,
        },
      });
    }, footerRef);

    return () => ctx.revert();
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer ref={footerRef} className="site-footer">
      {/* Subtle orbital sunrise limb atmospheric backdrop */}
      <div className="footer-atmosphere" aria-hidden="true">
        <img
          src={SUNRISE_LIMB_IMG}
          alt=""
          className="footer-limb-img"
          loading="lazy"
          decoding="async"
        />
        <div className="footer-limb-scrim" />
      </div>

      {/* Concentric SVG orbital trajectories drawn smoothly on scroll */}
      <svg
        className="footer-orbits-svg"
        viewBox="0 0 1440 640"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <path
          className="footer-orbit-arc"
          d="M -120 620 A 840 420 0 0 1 1560 620"
          fill="none"
          stroke="rgba(168,180,190,0.16)"
          strokeWidth="1"
        />
        <path
          className="footer-orbit-arc"
          d="M 40 640 A 680 340 0 0 1 1400 640"
          fill="none"
          stroke="rgba(195,166,106,0.28)"
          strokeWidth="1"
        />
      </svg>

      <div className="container footer-inner">
        {/* Closing Planetary Statement */}
        <div className="footer-hero-row">
          <div className="footer-statement-col">
            <p className="chapter-kicker footer-reveal">End of Orbit</p>
            <h2 className="footer-statement footer-reveal">
              Every coordinate, <br />
              one shared <em>orbit</em>.
            </h2>
            <p className="footer-tagline footer-reveal">
              An interactive world atlas exploring the geography, flags,
              populations, and remarkable facts of nations across our planet.
            </p>
            <div className="footer-cta-row footer-reveal">
              <NavLink to="/country" className="btn-primary">
                <span>Open Country Atlas</span>
                <IconArrowUpRight size={16} />
              </NavLink>
              <button
                type="button"
                className="btn-orbital-circle footer-top-btn"
                onClick={handleBackToTop}
                aria-label="Return to top of page"
              >
                <svg className="orbit-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
                  <circle cx="28" cy="28" r="26" />
                </svg>
                <IconArrowUp size={17} />
              </button>
            </div>
          </div>

          <div className="footer-contact-grid footer-reveal">
            {footerContent.map(({ title, value, icon }) => (
              <div className="footer-contact-item" key={title}>
                <span className="footer-contact-icon">{iconMap[icon]}</span>
                <div>
                  <p className="footer-contact-label condensed">{title}</p>
                  <p className="footer-contact-value mono">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monumental Editorial Closing Mark */}
        <div className="footer-monument footer-reveal" aria-hidden="true">
          <span className="footer-display-word">OrbitAtlas</span>
        </div>

        {/* Bottom Legal & Navigation Strip */}
        <div className="footer-bottom">
          <div className="footer-legal-wrap">
            <BrandMark size={20} />
            <p className="footer-copyright">
              Copyright &copy; 2025, All Rights Reserved
              <span className="meta-sep" aria-hidden="true">·</span>
              <a
                href="https://github.com/MUmair-Ali"
                target="_blank"
                rel="noreferrer"
                className="footer-author"
              >
                M.Umair Ali
              </a>
            </p>
          </div>

          <nav className="footer-links" aria-label="Footer navigation">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/about">World Facts</NavLink>
            <NavLink to="/country">Country Atlas</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>
        </div>
      </div>
    </footer>
  );
});

export default Footers;