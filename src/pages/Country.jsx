import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HiOutlineArrowPath } from 'react-icons/hi2';
import { getCountries } from '../api/postApi';
import CountryCard from '../components/UI/CountryCard';
import SearchFilter from '../components/UI/SearchFilter';
import './styles/Country.css';

const Country = memo(() => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRegion = searchParams.get('region') || 'all';

  const [countries, setCountries] = useState([]);
  const [dataSource, setDataSource] = useState('live');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilterState] = useState(initialRegion);
  const [sortBy, setSortBy] = useState('name-asc');

  const setFilter = useCallback(
    (nextRegion) => {
      setFilterState(nextRegion);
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
        case 'name-asc':
        default:
          return (a.name?.common || '').localeCompare(b.name?.common || '');
      }
    });
  }, [countries, search, filter, sortBy]);

  const showFallbackNotice =
    !loading && (dataSource === 'stale-cache' || dataSource === 'fallback');

  return (
    <section className="country-page">
      <div className="container">
        <header className="country-page-header">
          <p className="chapter-kicker">World Directory</p>
          <h1 className="country-page-title">Explore every nation</h1>
          <p className="country-page-lead">
            Complete profiles and 2D flags for 250 countries and territories.
            Search by name, capital, or ISO code, filter by region, and sort
            alphabetically or by population.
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

        <SearchFilter
          search={search}
          setSearch={setSearch}
          filter={filter}
          setFilter={setFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          totalCount={displayedCountries.length}
        />

        {loading && (
          <div className="atlas-skeleton-grid" aria-label="Loading countries">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="atlas-skeleton-card" aria-hidden="true" />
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
              Try clearing your search query or switching to all regions.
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

        {!loading && !error && displayedCountries.length > 0 && (
          <ul className="atlas-grid">
            {displayedCountries.map((country) => (
              <CountryCard
                key={country.alpha3Code || country.name?.common}
                country={country}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
});

export default Country;