import { memo, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { HiOutlineArrowRight } from 'react-icons/hi2';
import { useGlobeStage } from '../context/GlobeStageContext';
import { ALL_FACTS, COUNTRY_COORDS, formatPopulation } from '../data/featuredCoords';
import './styles/About.css';

const About = memo(() => {
  const { setGlobePose, setBearing } = useGlobeStage();

  const handleHoverFact = useCallback(
    (name) => {
      const coords = COUNTRY_COORDS[name];
      if (!coords) return;
      setBearing({
        label: name,
        coords: coords.label || '20.0° N, 12.0° E',
      });
      setGlobePose({
        focusLat: name === 'World' ? undefined : coords.lat,
        focusLng: name === 'World' ? undefined : coords.lng,
        activeCountry: name === 'World' ? null : name,
        autoRotateSpeed: name === 'World' ? 0.28 : 0.14,
      });
    },
    [setGlobePose, setBearing],
  );

  const handleLeaveLedger = useCallback(() => {
    setBearing({
      label: 'Curated Almanac',
      coords: '20.00° N · 12.00° E',
    });
    setGlobePose({
      focusLat: undefined,
      focusLng: undefined,
      activeCountry: null,
      autoRotateSpeed: 0.22,
    });
  }, [setGlobePose, setBearing]);

  return (
    <section className="about-page">
      <div className="container about-content">
        <header className="about-header">
          <p className="chapter-kicker">Curated Almanac</p>
          <h1 className="about-title">
            Interesting facts about <em>our world</em>.
          </h1>
          <p className="about-lead">
            A minimalist ledger of notable nations, capitals, populations, and
            geographic landmarks compiled for OrbitAtlas. Hover any entry to
            orient the persistent 3D globe in real time.
          </p>
        </header>

        <div className="facts-ledger" onMouseLeave={handleLeaveLedger}>
          {ALL_FACTS.map((item) => {
            const isWorld = item.countryName === 'World';
            return (
              <article
                key={item.id}
                className="fact-row"
                onMouseEnter={() => handleHoverFact(item.countryName)}
                onFocus={() => handleHoverFact(item.countryName)}
              >
                <div className="fact-index mono">{item.indexLabel}</div>

                <div className="fact-main">
                  <h2 className="fact-country">{item.countryName}</h2>
                  <div className="meta-line">
                    <span>Capital {item.capital}</span>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>Pop. {formatPopulation(item.population)}</span>
                    {item.coordLabel && (
                      <>
                        <span className="meta-sep" aria-hidden="true">·</span>
                        <span>{item.coordLabel}</span>
                      </>
                    )}
                  </div>
                </div>

                <p className="fact-description">{item.interestingFact}</p>

                <div className="fact-action">
                  {isWorld ? (
                    <NavLink to="/country" className="btn-text-link">
                      <span>Browse All</span>
                      <HiOutlineArrowRight aria-hidden="true" />
                    </NavLink>
                  ) : (
                    <NavLink
                      to={`/country/${encodeURIComponent(item.countryName)}`}
                      className="btn-text-link"
                    >
                      <span>Dossier</span>
                      <HiOutlineArrowRight aria-hidden="true" />
                    </NavLink>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
});

export default About;