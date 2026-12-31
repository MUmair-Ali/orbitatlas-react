import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useSearchParams } from 'react-router-dom';
import {
  HiOutlineArrowPath,
  HiOutlineArrowRight,
  HiOutlineGlobeAlt,
} from 'react-icons/hi2';
import { getCountries } from '../api/postApi';
import { useGlobeStage } from '../context/GlobeStageContext';
import CountryCard from '../components/UI/CountryCard';
import SearchFilter from '../components/UI/SearchFilter';
import './styles/Country.css';

const PAGE_STEP = 36;

function formatCoords(latlng) {
  if (!Array.isArray(latlng) || latlng.length !== 2) return '—';
  const [lat, lng] = latlng;
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? 'E' : 'W'}`;
}

const Country = memo(() => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRegion = searchParams.get('region') || 'all';
  const { flyToCountry, setBearing } = useGlobeStage();

  const [countries, setCountries] = useState([]);
  const [dataSource, setDataSource] = useState('live');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilterState] = useState(initialRegion);
  const [sortBy, setSortBy] = useState('name-asc');
  const [viewMode, setViewMode] = useState('index');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [featuredCode, setFeaturedCode] = useState(null);

  const setFilter = useCallback(
    (nextRegion) => {
      setFilterState(nextRegion);
      setVisibleCount(PAGE_STEP);
      if (nextRegion === 'all') {
        setSearchParams({}, { replace: true });
      } else {
        setSearchParams({ region: nextRegion }, { replace: true });
      }
    },
    [setSearchParams],
  );

  const fetchCountries = useCallback(async ({ forceRefresh = false } = {}) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await getCountries({ forceRefresh });
      setCountries(Array.isArray(res.data) ? res.data : []);
      setDataSource(res.source || 'live');
    } catch {
      setError('Unable to load country data right now. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCountries();
  }, [fetchCountries]);

  useEffect(() => {
    const paramRegion = searchParams.get('region') || 'all';
    setFilterState(paramRegion);
    setVisibleCount(PAGE_STEP);
  }, [searchParams]);

  const displayedCountries = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = countries.filter((c) => {
      const matchesSearch = !query
        ? true
        : (c.name?.common || '').toLowerCase().includes(query) ||
          (c.name?.official || '').toLowerCase().includes(query) ||
          (c.capital?.[0] || '').toLowerCase().includes(query) ||
          (c.alpha2Code || '').toLowerCase().includes(query) ||
          (c.alpha3Code || '').toLowerCase().includes(query);

      const matchesRegion =
        filter === 'all'
          ? true
          : (c.region || '').toLowerCase() === filter.toLowerCase();

      return matchesSearch && matchesRegion;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-desc':
          return (b.name?.common || '').localeCompare(a.name?.common || '');
        case 'pop-desc':
          return (b.population || 0) - (a.population || 0);
        case 'pop-asc':
          return (a.population || 0) - (b.population || 0);
        case 'area-desc':
          return (b.area || 0) - (a.area || 0);
        case 'name-asc':
        default:
          return (a.name?.common || '').localeCompare(b.name?.common || '');
      }
    });
  }, [countries, search, filter, sortBy]);

  const featuredCountry = useMemo(() => {
    if (!displayedCountries.length) return null;
    if (featuredCode) {
      const match = displayedCountries.find(
        (c) => (c.alpha3Code || c.name?.common) === featuredCode,
      );
      if (match) return match;
    }
    return displayedCountries[0];
  }, [displayedCountries, featuredCode]);

  const handlePreviewCountry = useCallback(
    (country) => {
      if (!country) return;
      const key = country.alpha3Code || country.name?.common;
      setFeaturedCode(key);
      setBearing({
        label: country.name?.common || 'Country Atlas',
        coords: formatCoords(country.latlng),
      });
    },
    [setBearing],
  );

  const visibleSlice = displayedCountries.slice(0, visibleCount);
  const hasMore = displayedCountries.length > visibleCount;
  const showFallbackNotice =
    !loading && (dataSource === 'stale-cache' || dataSource === 'fallback');

  const featuredLanguages =
    featuredCountry?.languages?.slice(0, 3).join(', ') || '—';
  const featuredCurrency =
    Array.isArray(featuredCountry?.currencies) && featuredCountry.currencies[0]
      ? featuredCountry.currencies[0].symbol
        ? `${featuredCountry.currencies[0].name} (${featuredCountry.currencies[0].symbol})`
        : featuredCountry.currencies[0].name
      : '—';

  return (
    <section className="country-page">
      <div className="container">
        <header className="country-page-header">
          <p className="chapter-kicker">World Directory</p>
          <h1 className="country-page-title">
            Every nation, <em>charted</em>.
          </h1>
          <p className="country-page-lead">
            An editorial geographic index across 250 countries and territories.
            Inspect real 2D flag plates, coordinates, populations, and official
            dossiers — or launch directly into 3D orbit.
          </p>
        </header>

        {showFallbackNotice && (
          <div className="api-notice-bar" role="status">
            <p className="api-notice-text">
              {dataSource === 'fallback'
                ? 'Live country database is temporarily unreachable. Showing curated OrbitAtlas records with 2D flags.'
                : 'Showing cached country directory while live data reconnects.'}
            </p>
            <button
              type="button"
              className="btn-ghost api-retry-btn"
              onClick={() => fetchCountries({ forceRefresh: true })}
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

        {/* Featured Dispatch Split Panel — dynamically updates on row hover */}
        {!loading && !error && featuredCountry && (
          <article className="featured-dispatch" aria-label="Highlighted nation">
            <div className="dispatch-flag-col">
              <div className="dispatch-flag-frame">
                {featuredCountry.flags?.svg || featuredCountry.flags?.png ? (
                  <img
                    src={featuredCountry.flags.svg || featuredCountry.flags.png}
                    alt={`Flag of ${featuredCountry.name?.common}`}
                    className="dispatch-flag-img"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="dispatch-flag-fallback mono">
                    {featuredCountry.alpha2Code || '—'}
                  </div>
                )}
                <span className="dispatch-corner tl" aria-hidden="true" />
                <span className="dispatch-corner br" aria-hidden="true" />
              </div>
              <p className="dispatch-flag-caption mono">
                Plate · {featuredCountry.alpha2Code || '—'} / {featuredCountry.alpha3Code || '—'}
              </p>
            </div>

            <div className="dispatch-info-col">
              <p className="dispatch-kicker condensed">
                Featured Dispatch · {featuredCountry.subregion || featuredCountry.region || 'Global'}
              </p>
              <h2 className="dispatch-title">{featuredCountry.name?.common}</h2>
              {featuredCountry.name?.official &&
                featuredCountry.name.official !== featuredCountry.name.common && (
                  <p className="dispatch-official">{featuredCountry.name.official}</p>
                )}

              <dl className="dispatch-metrics">
                <div>
                  <dt>Coordinates</dt>
                  <dd className="mono">{formatCoords(featuredCountry.latlng)}</dd>
                </div>
                <div>
                  <dt>Capital</dt>
                  <dd>{featuredCountry.capital?.[0] || '—'}</dd>
                </div>
                <div>
                  <dt>Population</dt>
                  <dd className="mono">
                    {typeof featuredCountry.population === 'number'
                      ? featuredCountry.population.toLocaleString('en-US')
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Land Area</dt>
                  <dd className="mono">
                    {typeof featuredCountry.area === 'number'
                      ? `${featuredCountry.area.toLocaleString('en-US')} km²`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Languages</dt>
                  <dd>{featuredLanguages}</dd>
                </div>
                <div>
                  <dt>Currency</dt>
                  <dd>{featuredCurrency}</dd>
                </div>
              </dl>

              <div className="dispatch-actions">
                <NavLink
                  to={`/country/${encodeURIComponent(featuredCountry.name?.common || '')}`}
                  className="btn-primary"
                >
                  <span>Inspect Dossier</span>
                  <HiOutlineArrowRight aria-hidden="true" />
                </NavLink>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => flyToCountry(featuredCountry)}
                >
                  <HiOutlineGlobeAlt aria-hidden="true" />
                  <span>Fly in 3D Orbit</span>
                </button>
              </div>
            </div>
          </article>
        )}

        <SearchFilter
          search={search}
          setSearch={(val) => {
            setSearch(val);
            setVisibleCount(PAGE_STEP);
          }}
          filter={filter}
          setFilter={setFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          viewMode={viewMode}
          setViewMode={setViewMode}
          totalCount={displayedCountries.length}
        />

        {loading && (
          <div className="atlas-skeleton-rows" aria-label="Loading countries">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="atlas-skeleton-row" aria-hidden="true" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="country-state-box">
            <p className="country-error-text">{error}</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => fetchCountries({ forceRefresh: true })}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && displayedCountries.length === 0 && (
          <div className="country-state-box">
            <p className="country-empty-title">No nations matched your filters</p>
            <p className="country-empty-desc">
              Try clearing your search query or switching back to all regions.
            </p>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              Reset Filters
            </button>
          </div>
        )}

        {!loading && !error && displayedCountries.length > 0 && viewMode === 'index' && (
          <>
            <div className="index-ledger-head condensed" aria-hidden="true">
              <span>No.</span>
              <span>Flag</span>
              <span>Nation / Capital</span>
              <span>Region</span>
              <span>Coordinates</span>
              <span className="align-right">Population</span>
              <span className="align-right">Area</span>
              <span />
            </div>
            <ul className="index-ledger">
              {visibleSlice.map((country, idx) => (
                <CountryCard
                  key={country.alpha3Code || country.name?.common}
                  country={country}
                  index={idx}
                  variant="index"
                  isFeatured={
                    (featuredCountry?.alpha3Code || featuredCountry?.name?.common) ===
                    (country.alpha3Code || country.name?.common)
                  }
                  onPreview={handlePreviewCountry}
                />
              ))}
            </ul>
          </>
        )}

        {!loading && !error && displayedCountries.length > 0 && viewMode === 'atlas' && (
          <ul className="atlas-contact-sheet">
            {visibleSlice.map((country, idx) => (
              <CountryCard
                key={country.alpha3Code || country.name?.common}
                country={country}
                index={idx}
                variant="atlas"
                isFeatured={
                  (featuredCountry?.alpha3Code || featuredCountry?.name?.common) ===
                  (country.alpha3Code || country.name?.common)
                }
                onPreview={handlePreviewCountry}
              />
            ))}
          </ul>
        )}

        {!loading && !error && hasMore && (
          <div className="directory-more-row">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
            >
              <span>
                Show More Nations ({displayedCountries.length - visibleCount} remaining)
              </span>
              <HiOutlineArrowRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
});

export default Country;