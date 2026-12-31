import { memo, useCallback, useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import {
  HiOutlineArrowLeft,
  HiOutlineArrowPath,
  HiOutlineArrowUpRight,
  HiOutlineGlobeAlt,
} from 'react-icons/hi2';
import { getCountry } from '../../api/postApi';
import { useGlobeStage } from '../../context/GlobeStageContext';
import './CountryDetails.css';

const CountryDetails = memo(() => {
  const { id } = useParams();
  const { flyToCountry, setBearing } = useGlobeStage();
  const [country, setCountry] = useState(null);
  const [dataSource, setDataSource] = useState('live');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [imgSrc, setImgSrc] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const loadCountry = useCallback(
    async ({ forceRefresh = false } = {}) => {
      if (!id) return;
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      setImgFailed(false);
      try {
        const res = await getCountry(id, { forceRefresh });
        if (res.status === 200 && Array.isArray(res.data) && res.data[0]) {
          const item = res.data[0];
          setCountry(item);
          setImgSrc(item.flags?.svg || item.flags?.png || '');
          setDataSource(res.source || 'live');

          const coordText =
            Array.isArray(item.latlng) && item.latlng.length === 2
              ? `${Math.abs(item.latlng[0]).toFixed(2)}° ${item.latlng[0] >= 0 ? 'N' : 'S'} · ${Math.abs(item.latlng[1]).toFixed(2)}° ${item.latlng[1] >= 0 ? 'E' : 'W'}`
              : 'Dossier View';
          setBearing({
            label: item.name?.common || decodeURIComponent(id),
            coords: coordText,
          });
        } else {
          setError('Country profile could not be found.');
        }
      } catch {
        setError('Unable to load this country profile right now.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id, setBearing],
  );

  useEffect(() => {
    loadCountry();
  }, [loadCountry]);

  if (loading) {
    return (
      <section className="details-page">
        <div className="container">
          <div className="atlas-inline-loading" role="status">
            Loading dossier · {decodeURIComponent(id || 'country')}...
          </div>
        </div>
      </section>
    );
  }

  if (error || !country) {
    return (
      <section className="details-page">
        <div className="container details-error-state">
          <p className="chapter-kicker">Country Dossier</p>
          <h1 className="details-error-title">{error || 'Profile unavailable'}</h1>
          <div className="details-error-actions">
            <NavLink to="/country" className="btn-primary">
              <HiOutlineArrowLeft aria-hidden="true" />
              <span>Back to Atlas</span>
            </NavLink>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => loadCountry({ forceRefresh: true })}
            >
              Try Again
            </button>
          </div>
        </div>
      </section>
    );
  }

  const backupFlag =
    country.flags?.png && country.flags.png !== imgSrc
      ? country.flags.png
      : country.alpha2Code
        ? `https://flagcdn.com/w640/${country.alpha2Code.toLowerCase()}.png`
        : '';

  const handleFlagError = () => {
    if (backupFlag && imgSrc !== backupFlag) {
      setImgSrc(backupFlag);
    } else {
      setImgFailed(true);
    }
  };

  const currencies =
    Array.isArray(country.currencies) && country.currencies.length > 0
      ? country.currencies
          .map((c) => {
            const parts = [c.name, c.code ? `[${c.code}]` : ''].filter(Boolean).join(' ');
            return c.symbol ? `${parts} (${c.symbol})` : parts;
          })
          .join(', ')
      : '—';

  const languages =
    Array.isArray(country.languages) && country.languages.length > 0
      ? country.languages.join(', ')
      : '—';

  const coordText =
    Array.isArray(country.latlng) && country.latlng.length === 2
      ? `${Math.abs(country.latlng[0]).toFixed(2)}° ${country.latlng[0] >= 0 ? 'N' : 'S'}, ${Math.abs(country.latlng[1]).toFixed(2)}° ${country.latlng[1] >= 0 ? 'E' : 'W'}`
      : '—';

  const isoCodes =
    [country.alpha2Code, country.alpha3Code, country.numericCode]
      .filter(Boolean)
      .join(' · ') || '—';

  const geoSpecs = [
    { label: 'Region', value: country.region || '—' },
    { label: 'Subregion', value: country.subregion || '—' },
    { label: 'Capital', value: country.capital?.join(', ') || '—' },
    { label: 'Coordinates', value: coordText, mono: true },
    {
      label: 'Population',
      value:
        typeof country.population === 'number'
          ? country.population.toLocaleString('en-US')
          : '—',
      mono: true,
    },
    {
      label: 'Area',
      value:
        typeof country.area === 'number'
          ? `${country.area.toLocaleString('en-US')} km²`
          : '—',
      mono: true,
    },
    {
      label: 'Density',
      value:
        typeof country.populationDensity === 'number'
          ? `${country.populationDensity.toLocaleString('en-US')} / km²`
          : '—',
      mono: true,
    },
    {
      label: 'Timezones',
      value:
        country.timezones?.length > 0
          ? country.timezones.slice(0, 8).join(', ') +
            (country.timezones.length > 8
              ? ` (+${country.timezones.length - 8} more)`
              : '')
          : '—',
      mono: true,
    },
  ];

  const identitySpecs = [
    { label: 'Official Name', value: country.name?.official || '—' },
    { label: 'Native Name', value: country.nativeName || '—' },
    { label: 'Languages', value: languages },
    { label: 'Currencies', value: currencies },
    { label: 'Demonym', value: country.demonym || '—' },
    { label: 'ISO Codes', value: isoCodes, mono: true },
    {
      label: 'Calling Codes',
      value: country.callingCodes?.join(', ') || '—',
      mono: true,
    },
    {
      label: 'Top-Level Domain',
      value: country.tld?.join(', ') || '—',
      mono: true,
    },
    {
      label: 'Independent',
      value:
        country.independent === true
          ? 'Yes'
          : country.independent === false
            ? 'No'
            : '—',
    },
    {
      label: 'Gini Index',
      value: typeof country.gini === 'number' ? String(country.gini) : '—',
      mono: true,
    },
    {
      label: 'Regional Blocs',
      value:
        country.regionalBlocs?.length > 0
          ? country.regionalBlocs.join(', ')
          : '—',
    },
    {
      label: 'Alt Spellings',
      value:
        country.altSpellings?.length > 0
          ? country.altSpellings.slice(0, 6).join(', ')
          : '—',
    },
  ];

  const showFallbackNotice =
    dataSource === 'stale-cache' || dataSource === 'fallback';

  return (
    <section className="details-page">
      <div className="container">
        <div className="details-back-row">
          <NavLink to="/country" className="btn-text-link">
            <HiOutlineArrowLeft aria-hidden="true" />
            <span>Back to Country Atlas</span>
          </NavLink>
        </div>

        {showFallbackNotice && (
          <div className="api-notice-bar" role="status">
            <p className="api-notice-text">
              {dataSource === 'fallback'
                ? 'Live country database is temporarily unavailable. Displaying curated profile with 2D flag.'
                : 'Showing cached country data while live API reconnects.'}
            </p>
            <button
              type="button"
              className="btn-ghost api-retry-btn"
              onClick={() => loadCountry({ forceRefresh: true })}
              disabled={refreshing}
            >
              <HiOutlineArrowPath
                className={refreshing ? 'spin-slow' : ''}
                aria-hidden="true"
              />
              {refreshing ? 'Retrying...' : 'Retry Live Data'}
            </button>
          </div>
        )}

        <div className="details-layout">
          <aside className="details-flag-column">
            <figure className="details-plate-figure">
              <div className="details-flag-stage">
                {imgSrc && !imgFailed ? (
                  <img
                    src={imgSrc}
                    alt={country.flags?.alt || `Flag of ${country.name?.common}`}
                    referrerPolicy="no-referrer"
                    className="details-flag-img"
                    onError={handleFlagError}
                  />
                ) : (
                  <div className="atlas-flag-fallback">
                    <span>
                      {country.alpha2Code ||
                        (country.name?.common || '—').slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                )}
                <span className="details-corner tl" aria-hidden="true" />
                <span className="details-corner tr" aria-hidden="true" />
                <span className="details-corner bl" aria-hidden="true" />
                <span className="details-corner br" aria-hidden="true" />
              </div>
              <figcaption className="details-flag-caption mono">
                2D National Flag · {country.name?.common}
                {country.alpha2Code ? ` (${country.alpha2Code})` : ''}
              </figcaption>
            </figure>

            <div className="details-quick-actions">
              <button
                type="button"
                className="btn-primary details-orbit-btn"
                onClick={() => flyToCountry(country)}
              >
                <HiOutlineGlobeAlt aria-hidden="true" />
                <span>Fly in 3D Orbit</span>
              </button>

              {country.maps?.googleMaps && (
                <a
                  href={country.maps.googleMaps}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost details-map-link"
                >
                  <span>Google Maps</span>
                  <HiOutlineArrowUpRight aria-hidden="true" />
                </a>
              )}
              {country.maps?.openStreetMaps && (
                <a
                  href={country.maps.openStreetMaps}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost details-map-link"
                >
                  <span>OpenStreetMap</span>
                  <HiOutlineArrowUpRight aria-hidden="true" />
                </a>
              )}
            </div>
          </aside>

          <div className="details-content-column">
            <p className="chapter-kicker">
              {country.region || 'Nation Profile'}
              {country.subregion ? ` · ${country.subregion}` : ''}
            </p>
            <h1 className="details-title">
              {country.name?.common || country.name?.official}
            </h1>
            {country.name?.official &&
              country.name?.official !== country.name?.common && (
                <p className="details-common-name">{country.name.official}</p>
              )}

            {country._curatedFact && (
              <p className="details-curated-fact">{country._curatedFact}</p>
            )}

            <div className="details-group">
              <h2 className="details-group-heading condensed">
                Geography &amp; Demographics
              </h2>
              <dl className="details-spec-ledger">
                {geoSpecs.map(({ label, value, mono }) => (
                  <div className="spec-row" key={label}>
                    <dt className="spec-label condensed">{label}</dt>
                    <dd className={`spec-value ${mono ? 'mono' : ''}`}>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="details-group">
              <h2 className="details-group-heading condensed">
                Identity, Economy &amp; Codes
              </h2>
              <dl className="details-spec-ledger">
                {identitySpecs.map(({ label, value, mono }) => (
                  <div className="spec-row" key={label}>
                    <dt className="spec-label condensed">{label}</dt>
                    <dd className={`spec-value ${mono ? 'mono' : ''}`}>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {Array.isArray(country.borderCountries) &&
              country.borderCountries.length > 0 && (
                <div className="details-group">
                  <h2 className="details-group-heading condensed">
                    Bordering Nations ({country.borderCountries.length})
                  </h2>
                  <div className="border-cards-grid">
                    {country.borderCountries.map((neighbor) => (
                      <NavLink
                        key={neighbor.alpha3Code}
                        to={`/country/${encodeURIComponent(neighbor.name)}`}
                        className="border-nation-link"
                      >
                        {neighbor.flag ? (
                          <img
                            src={neighbor.flag}
                            alt={`Flag of ${neighbor.name}`}
                            className="border-nation-flag"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="border-nation-code mono">
                            {neighbor.alpha2Code || neighbor.alpha3Code}
                          </span>
                        )}
                        <span className="border-nation-name">{neighbor.name}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      </div>
    </section>
  );
});

export default CountryDetails;