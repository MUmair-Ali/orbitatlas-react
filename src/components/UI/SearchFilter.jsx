import { memo } from 'react';
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2';
import AtlasSelect from './AtlasSelect';
import './styles/SearchFilter.css';

const REGIONS = ['all', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
  { value: 'pop-desc', label: 'Population: High to Low' },
  { value: 'pop-asc', label: 'Population: Low to High' },
];

const SearchFilter = memo(
  ({ search, setSearch, filter, setFilter, sortBy, setSortBy, totalCount }) => {
    return (
      <section className="filter-bar" aria-label="Search and filter countries">
        <div className="filter-top-row">
          <div className="search-field">
            <HiOutlineMagnifyingGlass className="search-icon" aria-hidden="true" />
            <input
              type="text"
              className="search-input"
              placeholder="Search countries or capitals..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search countries or capitals"
            />
            {search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <HiOutlineXMark size={16} />
              </button>
            )}
          </div>

          <AtlasSelect
            label="Sort"
            value={sortBy}
            options={SORT_OPTIONS}
            onChange={setSortBy}
          />
        </div>

        <div className="filter-bottom-row">
          <div className="region-tabs" role="group" aria-label="Filter by region">
            {REGIONS.map((region) => {
              const isActive = filter.toLowerCase() === region.toLowerCase();
              return (
                <button
                  key={region}
                  type="button"
                  className={`region-tab ${isActive ? 'is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => setFilter(region)}
                >
                  {region === 'all' ? 'All Regions' : region}
                </button>
              );
            })}
          </div>

          <p className="results-count mono">
            {totalCount} {totalCount === 1 ? 'nation' : 'nations'}
          </p>
        </div>
      </section>
    );
  },
);

export default SearchFilter;