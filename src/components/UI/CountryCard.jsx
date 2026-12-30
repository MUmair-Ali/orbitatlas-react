import { memo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { HiOutlineArrowRight } from 'react-icons/hi2';
import './styles/CountryCard.css';

const CountryCard = memo(({ country }) => {
  const {
    flags,
    name,
    population,
    area,
    region,
    capital,
    currencies,
    languages,
    alpha2Code,
  } = country;

  const primarySrc = flags?.svg || flags?.png || '';
  const backupSrc =
    flags?.png && flags.png !== primarySrc
      ? flags.png
      : alpha2Code
        ? `https://flagcdn.com/w640/${alpha2Code.toLowerCase()}.png`
        : '';

  const [imgSrc, setImgSrc] = useState(primarySrc || backupSrc);
  const [imgFailed, setImgFailed] = useState(!primarySrc && !backupSrc);

  const commonName = name?.common || 'Unknown';
  const capitalName = capital?.[0] || '—';
  const currencyLabel =
    Array.isArray(currencies) && currencies[0]
      ? currencies[0].symbol
        ? `${currencies[0].code || currencies[0].name} (${currencies[0].symbol})`
        : currencies[0].name || currencies[0].code
      : '—';
  const languageLabel =
    Array.isArray(languages) && languages.length > 0
      ? languages.slice(0, 2).join(', ')
      : '—';

  const handleImgError = () => {
    if (backupSrc && imgSrc !== backupSrc) {
      setImgSrc(backupSrc);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <li className="atlas-card">
      <NavLink
        to={`/country/${encodeURIComponent(commonName)}`}
        className="atlas-card-link"
      >
        <div className="atlas-flag-frame">
          {imgSrc && !imgFailed ? (
            <img
              src={imgSrc}
              alt={flags?.alt || `Flag of ${commonName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="atlas-flag-img"
              onError={handleImgError}
            />
          ) : (
            <div className="atlas-flag-fallback" aria-hidden="true">
              <span>{alpha2Code || commonName.slice(0, 2).toUpperCase()}</span>
            </div>
          )}
        </div>

        <div className="atlas-card-body">
          <p className="atlas-card-region">
            {region || 'Global'}
            {alpha2Code ? ` · ${alpha2Code}` : ''}
          </p>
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
            <div className="atlas-meta-row">
              <dt>Area</dt>
              <dd className="mono">
                {typeof area === 'number'
                  ? `${area.toLocaleString('en-US')} km²`
                  : '—'}
              </dd>
            </div>
            <div className="atlas-meta-row">
              <dt>Currency</dt>
              <dd>{currencyLabel}</dd>
            </div>
            <div className="atlas-meta-row">
              <dt>Language</dt>
              <dd>{languageLabel}</dd>
            </div>
          </dl>

          <span className="atlas-card-cta">
            View Full Details
            <HiOutlineArrowRight aria-hidden="true" />
          </span>
        </div>
      </NavLink>
    </li>
  );
});

export default CountryCard;