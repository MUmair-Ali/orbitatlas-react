import axios from 'axios';
import countriesFact from './countries.json';

const PRIMARY_BASE = 'https://restcountries.com/v3.1';
const CACHE_PREFIX = 'orbitatlas_cache_v2:';
const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const REQUEST_TIMEOUT_MS = 8000;
const MAX_RETRIES = 2;

const api = axios.create({
  baseURL: PRIMARY_BASE,
  timeout: REQUEST_TIMEOUT_MS,
});

// In-memory fast cache for instant route switching
const memoryCache = new Map();

function readCache(key, allowExpired = false) {
  const mem = memoryCache.get(key);
  if (mem && (allowExpired || Date.now() - mem.ts < CACHE_TTL_MS)) {
    return mem;
  }
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (!allowExpired && Date.now() - parsed.ts >= CACHE_TTL_MS) return null;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  const entry = { data, ts: Date.now() };
  memoryCache.set(key, entry);
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Storage quota exceeded or unavailable — memory cache remains active
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, retries = MAX_RETRIES) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await api.get(url);
      if (res.status >= 200 && res.status < 300 && res.data) {
        return res;
      }
      lastError = new Error(`Unexpected response status ${res.status}`);
    } catch (err) {
      lastError = err;
      // Do not retry genuine 404 lookups on fullText endpoints
      if (err?.response?.status === 404) {
        throw err;
      }
      if (attempt < retries) {
        await sleep(450 * Math.pow(2, attempt));
      }
    }
  }
  throw lastError;
}

// Curated offline fallback derived strictly from repository's own src/api/countries.json
// (never fabricates unverified countries or fake data)
const REGION_BY_CURATED = {
  Nepal: 'Asia',
  Egypt: 'Africa',
  Australia: 'Oceania',
  Brazil: 'Americas',
  France: 'Europe',
  Russia: 'Europe',
  China: 'Asia',
};

function buildCuratedFallbackList() {
  return countriesFact
    .filter((c) => c.countryName !== 'World')
    .map((c) => ({
      name: { common: c.countryName, official: c.countryName },
      capital: c.capital ? [c.capital] : [],
      population: typeof c.population === 'number' ? c.population : null,
      region: REGION_BY_CURATED[c.countryName] || 'Global',
      flags: { svg: '', png: '', alt: '' },
      _curatedFact: c.interestingFact,
      _isCuratedFallback: true,
    }));
}

/**
 * Fetch all countries with SWR memory/localStorage caching, exponential retry,
 * and graceful fallback to stale cache or repository curated records.
 */
export const getCountries = async ({ forceRefresh = false } = {}) => {
  const cacheKey = 'all_countries';

  if (!forceRefresh) {
    const fresh = readCache(cacheKey, false);
    if (fresh && Array.isArray(fresh.data) && fresh.data.length > 0) {
      return {
        data: fresh.data,
        status: 200,
        source: 'cache',
        cachedAt: fresh.ts,
      };
    }
  }

  try {
    const res = await fetchWithRetry(
      '/all?fields=name,population,region,capital,flags',
    );
    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length > 0) {
      writeCache(cacheKey, list);
    }
    return {
      data: list,
      status: res.status,
      source: 'live',
      cachedAt: Date.now(),
    };
  } catch (err) {
    const stale = readCache(cacheKey, true);
    if (stale && Array.isArray(stale.data) && stale.data.length > 0) {
      return {
        data: stale.data,
        status: 200,
        source: 'stale-cache',
        cachedAt: stale.ts,
        error: err?.message || 'Live API unavailable',
      };
    }

    return {
      data: buildCuratedFallbackList(),
      status: 200,
      source: 'fallback',
      cachedAt: null,
      error: err?.message || 'Live API unavailable',
    };
  }
};

/**
 * Fetch single country profile with exact-match primary, fuzzy secondary fallback,
 * persistent caching, and curated repository fallback when offline.
 */
export const getCountry = async (name, { forceRefresh = false } = {}) => {
  const cleanName = (name || '').trim();
  if (!cleanName) {
    throw new Error('Country name is required');
  }

  const cacheKey = `country:${cleanName.toLowerCase()}`;
  const fields =
    'name,population,region,subregion,capital,tld,currencies,languages,borders,flags';

  if (!forceRefresh) {
    const fresh = readCache(cacheKey, false);
    if (fresh && fresh.data) {
      return {
        data: [fresh.data],
        status: 200,
        source: 'cache',
        cachedAt: fresh.ts,
      };
    }
  }

  try {
    let record = null;

    // 1. Primary exact full-text endpoint
    try {
      const exactRes = await fetchWithRetry(
        `/name/${encodeURIComponent(cleanName)}?fullText=true&fields=${fields}`,
      );
      if (Array.isArray(exactRes.data) && exactRes.data[0]) {
        record = exactRes.data[0];
      }
    } catch (exactErr) {
      if (exactErr?.response?.status !== 404) {
        // Network/timeout — bubble to fallback handlers
        throw exactErr;
      }
    }

    // 2. Secondary fuzzy search endpoint if exact name missed
    if (!record) {
      const fuzzyRes = await fetchWithRetry(
        `/name/${encodeURIComponent(cleanName)}?fields=${fields}`,
        1,
      );
      if (Array.isArray(fuzzyRes.data) && fuzzyRes.data.length > 0) {
        const lower = cleanName.toLowerCase();
        record =
          fuzzyRes.data.find(
            (item) =>
              item.name?.common?.toLowerCase() === lower ||
              item.name?.official?.toLowerCase() === lower,
          ) || fuzzyRes.data[0];
      }
    }

    if (record) {
      writeCache(cacheKey, record);
      return {
        data: [record],
        status: 200,
        source: 'live',
        cachedAt: Date.now(),
      };
    }

    throw new Error(`Country "${cleanName}" not found`);
  } catch (err) {
    const stale = readCache(cacheKey, true);
    if (stale && stale.data) {
      return {
        data: [stale.data],
        status: 200,
        source: 'stale-cache',
        cachedAt: stale.ts,
        error: err?.message || 'Live API unavailable',
      };
    }

    // Fallback to curated repository fact record if available
    const curatedMatch = countriesFact.find(
      (c) => c.countryName.toLowerCase() === cleanName.toLowerCase(),
    );
    if (curatedMatch && curatedMatch.countryName !== 'World') {
      return {
        data: [
          {
            name: {
              common: curatedMatch.countryName,
              official: curatedMatch.countryName,
            },
            capital: curatedMatch.capital ? [curatedMatch.capital] : [],
            population:
              typeof curatedMatch.population === 'number'
                ? curatedMatch.population
                : null,
            region: REGION_BY_CURATED[curatedMatch.countryName] || '—',
            subregion: '—',
            tld: [],
            currencies: {},
            languages: {},
            borders: [],
            flags: { svg: '', png: '', alt: '' },
            _curatedFact: curatedMatch.interestingFact,
            _isCuratedFallback: true,
          },
        ],
        status: 200,
        source: 'fallback',
        cachedAt: null,
        error: err?.message || 'Live API unavailable',
      };
    }

    throw err;
  }
};