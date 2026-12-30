import { memo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { HiOutlineArrowRight } from 'react-icons/hi2';
import './styles/CountryCard.css';

const CountryCard = memo(({ country }) => {
  const { flags, name, population, region, capital } = country;
  const [imgFailed, setImgFailed] = useState(false);

  const commonName = name?.common || 'Unknown';
  const capitalName = capital?.[0] || 'No capital';
  const flagSrc = flags?.svg || flags?.png;

  return (
    <li className="atlas-card">
      <NavLink
        to={`/country/${encodeURIComponent(commonName)}`}
        className="atlas-card-link"
      >
        <div className="atlas-flag-frame">
          {flagSrc && !imgFailed ? (
            <img
              src={flagSrc}
              alt={flags?.alt || `Flag of ${commonName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="atlas-flag-img"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="atlas-flag-fallback" aria-hidden="true">
              <span>{commonName.slice(0, 2).toUpperCase()}</span>
            </div>
          )}
        </div>

        <div className="atlas-card-body">
          <p className="atlas-card-region">{region || 'Global'}</p>
          <h2 className="atlas-card-title">{commonName}</h2>

          <dl className="atlas-card-meta">
            <div className="atlas-meta-row">
              <dt>Capital</dt>
              <dd>{capitalName}</dd>
            </div>
            <div className="atlas-meta-row">
              <dt>Population</dt>
              <dd className="mono">
                {typeof population === 'number'
                  ? population.toLocaleString('en-US')
                  : '—'}
              </dd>
            </div>
          </dl>

          <span className="atlas-card-cta">
            Learn More
            <HiOutlineArrowRight aria-hidden="true" />
          </span>
        </div>
      </NavLink>
    </li>
  );
});

export default CountryCard;