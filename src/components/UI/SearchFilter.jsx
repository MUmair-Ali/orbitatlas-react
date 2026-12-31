import { memo } from 'react';
import {
  IconClose,
  IconSearch,
  IconViewAtlas,
  IconViewIndex,
} from './AtlasIcons';
import AtlasSelect from './AtlasSelect';
import './styles/SearchFilter.css';

const REGIONS = ['all', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
  { value: 'pop-desc', label: 'Population: High to Low' },
  { value: 'pop-asc', label: 'Population: Low to High' },
  { value: 'area-desc', label: 'Area: Largest First' },
];

const SearchFilter = memo(
  ({
    search,
    setSearch,
    filter,
    setFilter,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    totalCount,
  }) => {
    const hasActiveFilter = Boolean(search.trim()) || filter !== 'all';

    return (
      <section className="filter-bar" aria-label="Search and filter countries">
        <div className="filter-top-row">
          <div className="search-field">
            <IconSearch size={17} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search nation, capital, or ISO code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search countries or capitals"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search query"
              >
                <IconClose size={15} />
              </button>
            )}
          </div>

          <div className="filter-controls-right">
            <AtlasSelect
              label="Sort"
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
            />

            <div className="view-toggle" role="group" aria-label="Directory layout">
              <button
                type="button"
                className={`view-toggle-btn condensed ${viewMode === 'index' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'index'}
                onClick={() => setViewMode('index')}
              >
                <IconViewIndex size={14} />
                <span>Index</span>
              </button>
              <button
                type="button"
                className={`view-toggle-btn condensed ${viewMode === 'atlas' ? 'is-active' : ''}`}
                aria-pressed={viewMode === 'atlas'}
                onClick={() => setViewMode('atlas')}
              >
                <IconViewAtlas size={14} />
                <span>Atlas</span>
              </button>
            </div>
          </div>
        </div>

        <div className="filter-bottom-row">
          <div className="region-tabs" role="group" aria-label="Filter by region">
            {REGIONS.map((region) => {
              const isActive = filter.toLowerCase() === region.toLowerCase();
              return (
                <button
                  key={region}
                  type="button"
                  className={`region-tab condensed ${isActive ? 'is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => setFilter(region)}
                >
                  {region === 'all' ? 'All Regions' : region}
                </button>
              );
            })}
          </div>

          <div className="results-status-wrap">
            {hasActiveFilter && (
              <button
                type="button"
                className="filter-reset-btn condensed"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
              >
                Reset
              </button>
            )}
            <p className="results-count mono" aria-live="polite">
              {totalCount} {totalCount === 1 ? 'nation' : 'nations'}
            </p>
          </div>
        </div>
      </section>
    );
  },
);

export default SearchFilter;