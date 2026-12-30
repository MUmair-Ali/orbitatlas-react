import { memo } from 'react';
import { NavLink } from 'react-router-dom';
import { IoCallSharp } from 'react-icons/io5';
import { MdPlace } from 'react-icons/md';
import { TbMailPlus } from 'react-icons/tb';
import { HiOutlineArrowUpRight } from 'react-icons/hi2';
import footerContent from '../../api/footer.json';
import './styles/Footers.css';

const iconMap = {
  IoCallSharp: <IoCallSharp aria-hidden="true" />,
  MdPlace: <MdPlace aria-hidden="true" />,
  TbMailPlus: <TbMailPlus aria-hidden="true" />,
};

const Footers = memo(() => {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand-col">
            <p className="footer-kicker mono">Explore Beyond Borders</p>
            <p className="footer-tagline">
              An interactive world atlas exploring the geography, populations,
              and remarkable facts of nations across the globe.
            </p>
            <NavLink to="/country" className="btn-text-link footer-cta-link">
              Open Country Atlas
              <HiOutlineArrowUpRight aria-hidden="true" />
            </NavLink>
          </div>

          <div className="footer-contact-grid">
            {footerContent.map(({ title, value, icon }) => (
              <div className="footer-contact-item" key={title}>
                <span className="footer-contact-icon">{iconMap[icon]}</span>
                <div>
                  <p className="footer-contact-label">{title}</p>
                  <p className="footer-contact-value">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monumental editorial closing display mark */}
        <div className="footer-monument" aria-hidden="true">
          <span className="footer-display-word">OrbitAtlas</span>
        </div>

        <div className="footer-bottom">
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

          <nav className="footer-links" aria-label="Footer navigation">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/country">Country</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>
        </div>
      </div>
    </footer>
  );
});

export default Footers;