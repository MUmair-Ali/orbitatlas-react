import { memo, useCallback, useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { HiOutlineArrowLeft, HiOutlineArrowPath } from 'react-icons/hi2';
import { getCountry } from '../../api/postApi';
import Loader from '../UI/Loader';
import './CountryDetails.css';

const CountryDetails = memo(() => {
  const { id } = useParams();
  const [country, setCountry] = useState(null);
  const [dataSource, setDataSource] = useState('live');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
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
          setCountry(res.data[0]);
          setDataSource(res.source || 'live');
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
    [id],
  );

  useEffect(() => {
    loadCountry();
  }, [loadCountry]);

  if (loading) return <Loader label={`Loading ${id || 'country'}`} />;

  if (error || !country) {
    return (
      <section className="details-page">
        <div className="container details-error-state">
          <p className="chapter-kicker">Country Profile</p>
          <h1 className="details-error-title">{error || 'Profile unavailable'}</h1>
          <div className="details-error-actions">
            <NavLink to="/country" className="btn-primary">
              <HiOutlineArrowLeft aria-hidden="true" />
              Back to Atlas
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

  const nativeNames = country.name?.nativeName
    ? Object.values(country.name.nativeName)
        .map((n) => n.common)
        .filter(Boolean)
        .join(', ')
    : '—';

  const currencies = country.currencies
    ? Object.values(country.currencies)
        .map((c) => (c.symbol ? `${c.name} (${c.symbol})` : c.name))
        .filter(Boolean)
        .join(', ')
    : '—';

  const languages = country.languages
    ? Object.values(country.languages).join(', ')
    : '—';

  const specs = [
    { label: 'Native Names', value: nativeNames },
    {
      label: 'Population',
      value:
        typeof country.population === 'number'
          ? country.population.toLocaleString('en-US')
          : '—',
      mono: true,
    },
    { label: 'Region', value: country.region || '—' },
    { label: 'Sub Region', value: country.subregion || '—' },
    { label: 'Capital', value: country.capital?.join(', ') || '—' },
    {
      label: 'Top Level Domain',
      value: country.tld?.join(', ') || '—',
      mono: true,
    },
    { label: 'Currencies', value: currencies },
    { label: 'Languages', value: languages },
  ];

  const flagSrc = country.flags?.svg || country.flags?.png;
  const showFallbackNotice =
    dataSource === 'stale-cache' || dataSource === 'fallback';

  return (
    <section className="details-page">
      <div className="container">
        <div className="details-back-row">
          <NavLink to="/country" className="btn-text-link">
            <HiOutlineArrowLeft aria-hidden="true" />
            Back to Country Atlas
          </NavLink>
        </div>

        {showFallbackNotice && (
          <div className="api-notice-bar" role="status">
            <p className="api-notice-text">
              {dataSource === 'fallback'
                ? 'Live API is temporarily unavailable. Displaying curated OrbitAtlas profile facts.'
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
          <figure className="details-flag-column">
            <div className="details-flag-stage">
              {flagSrc && !imgFailed ? (
                <img
                  src={flagSrc}
                  alt={country.flags?.alt || `Flag of ${country.name?.common}`}
                  referrerPolicy="no-referrer"
                  className="details-flag-img"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <div className="atlas-flag-fallback">
                  <span>{(country.name?.common || '—').slice(0, 2).toUpperCase()}</span>
                </div>
              )}
            </div>
            {country.flags?.alt && (
              <figcaption className="details-flag-caption">
                {country.flags.alt}
              </figcaption>
            )}
          </figure>

          <div className="details-content-column">
            <p className="chapter-kicker">
              {country.region || 'Nation Profile'}
              {country.subregion && country.subregion !== '—'
                ? ` · ${country.subregion}`
                : ''}
            </p>
            <h1 className="details-title">
              {country.name?.official || country.name?.common}
            </h1>
            {country.name?.common &&
              country.name?.common !== country.name?.official && (
                <p className="details-common-name">
                  Commonly known as {country.name.common}
                </p>
              )}

            {country._curatedFact && (
              <p className="details-curated-fact">{country._curatedFact}</p>
            )}

            <dl className="details-spec-ledger">
              {specs.map(({ label, value, mono }) => (
                <div className="spec-row" key={label}>
                  <dt className="spec-label">{label}</dt>
                  <dd className={`spec-value ${mono ? 'mono' : ''}`}>{value}</dd>
                </div>
              ))}
            </dl>

            {Array.isArray(country.borders) && country.borders.length > 0 && (
              <div className="details-borders">
                <p className="spec-label">Bordering Country Codes</p>
                <p className="borders-inline mono">
                  {country.borders.join('  ·  ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});

export default CountryDetails;