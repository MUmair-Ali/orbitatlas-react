import { memo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { IconArrowUpRight } from './AtlasIcons';
import './styles/CountryCard.css';

function formatCoordShort(latlng) {
  if (!Array.isArray(latlng) || latlng.length !== 2) return '—';
  const [lat, lng] = latlng;
  return `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lng).toFixed(1)}°${lng >= 0 ? 'E' : 'W'}`;
}

const CountryCard = memo(({ country, index = 0, variant = 'index', isFeatured = false, onPreview }) => {
  const {
    flags,
    name,
    population,
    area,
    region,
    capital,
    latlng,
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
  const coordShort = formatCoordShort(latlng);
  const rowIndex = String(index + 1).padStart(2, '0');

  const handleImgError = () => {
    if (backupSrc && imgSrc !== backupSrc) {
      setImgSrc(backupSrc);
    } else {
      setImgFailed(true);
    }
  };

  if (variant === 'atlas') {
    const isWide = index % 7 === 0 || index % 7 === 4;
    return (
      <li
        className={`atlas-plate ${isWide ? 'is-wide' : ''} ${isFeatured ? 'is-featured' : ''}`}
        onMouseEnter={() => onPreview?.(country)}
        onFocus={() => onPreview?.(country)}
      >
        <NavLink
          to={`/country/${encodeURIComponent(commonName)}`}
          className="atlas-plate-link"
        >
          <div className="atlas-plate-media">
            {imgSrc && !imgFailed ? (
              <img
                src={imgSrc}
                alt={flags?.alt || `Flag of ${commonName}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="atlas-plate-img"
                onError={handleImgError}
              />
            ) : (
              <div className="atlas-flag-fallback" aria-hidden="true">
                <span>{alpha2Code || commonName.slice(0, 2).toUpperCase()}</span>
              </div>
            )}
            <span className="plate-corner tl" aria-hidden="true" />
            <span className="plate-corner br" aria-hidden="true" />
          </div>

          <div className="atlas-plate-caption">
            <div className="atlas-plate-head">
              <span className="atlas-plate-idx mono">{rowIndex}</span>
              <h3 className="atlas-plate-title">{commonName}</h3>
              <IconArrowUpRight size={17} className="atlas-plate-arrow" />
            </div>
            <div className="atlas-plate-meta">
              <span className="condensed">{region || 'Global'}</span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="mono">{coordShort}</span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className="mono">
                {typeof population === 'number'
                  ? population.toLocaleString('en-US')
                  : '—'}
              </span>
            </div>
          </div>
        </NavLink>
      </li>
    );
  }

  return (
    <li
      className={`index-row ${isFeatured ? 'is-featured' : ''}`}
      onMouseEnter={() => onPreview?.(country)}
      onFocus={() => onPreview?.(country)}
    >
      <NavLink
        to={`/country/${encodeURIComponent(commonName)}`}
        className="index-row-link"
      >
        <span className="index-row-num mono">{rowIndex}</span>

        <div className="index-row-flag">
          {imgSrc && !imgFailed ? (
            <img
              src={imgSrc}
              alt={flags?.alt || `Flag of ${commonName}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="index-flag-img"
              onError={handleImgError}
            />
          ) : (
            <div className="index-flag-fallback mono" aria-hidden="true">
              {alpha2Code || commonName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="index-row-name-wrap">
          <h3 className="index-row-name">{commonName}</h3>
          <span className="index-row-capital">
            {capitalName}
            {alpha2Code ? ` · ${alpha2Code}` : ''}
          </span>
        </div>

        <span className="index-row-region condensed">{region || 'Global'}</span>

        <span className="index-row-coords mono">{coordShort}</span>

        <span className="index-row-pop mono">
          {typeof population === 'number'
            ? population.toLocaleString('en-US')
            : '—'}
        </span>

        <span className="index-row-area mono">
          {typeof area === 'number'
            ? `${area.toLocaleString('en-US')} km²`
            : '—'}
        </span>

        <IconArrowUpRight size={18} className="index-row-arrow" />
      </NavLink>
    </li>
  );
});

export default CountryCard;