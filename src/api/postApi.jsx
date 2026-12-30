import axios from 'axios';
import countriesFact from './countries.json';

// Live CORS-enabled full country datasets (replaces deprecated REST Countries v3.1)
const PRIMARY_URL = 'https://countries.dev/countries';
const SECONDARY_URL = 'https://cdn.jsdelivr.net/npm/world-countries@5/countries.json';

const CACHE_PREFIX = 'orbitatlas_cache_v3:';
const CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const REQUEST_TIMEOUT_MS = 10000;

const curatedByName = new Map(
  countriesFact
    .filter((c) => c.countryName !== 'World')
    .map((c) => [c.countryName.toLowerCase(), c]),
);

const CODE_BY_CURATED = {
  Nepal: { cca2: 'NP', cca3: 'NPL', region: 'Asia', latlng: [28.39, 84.12] },
  Egypt: { cca2: 'EG', cca3: 'EGY', region: 'Africa', latlng: [26.82, 30.8] },
  Australia: { cca2: 'AU', cca3: 'AUS', region: 'Oceania', latlng: [-25.27, 133.77] },
  Brazil: { cca2: 'BR', cca3: 'BRA', region: 'Americas', latlng: [-14.23, -51.92] },
  France: { cca2: 'FR', cca3: 'FRA', region: 'Europe', latlng: [46.23, 2.21] },
  Russia: { cca2: 'RU', cca3: 'RUS', region: 'Europe', latlng: [61.52, 105.32] },
  China: { cca2: 'CN', cca3: 'CHN', region: 'Asia', latlng: [35.86, 104.2] },
};

// In-memory fast cache for instant route switching & border resolution
const memoryCache = new Map();
let inflightListPromise = null;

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
    // Storage quota exceeded — keep fast in-memory cache
  }
}

function flagUrlsForCode(alpha2) {
  const code = (alpha2 || '').toLowerCase();
  if (!code || code.length !== 2) return { svg: '', png: '', thumb: '' };
  return {
    svg: `https://flagcdn.com/${code}.svg`,
    png: `https://flagcdn.com/w640/${code}.png`,
    thumb: `https://flagcdn.com/w160/${code}.png`,
  };
}

function normalizeCurrencies(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((c) => ({
        code: c.code || '',
        name: c.name || '',
        symbol: c.symbol || '',
      }))
      .filter((c) => c.name || c.code);
  }
  return Object.entries(raw).map(([code, val]) => ({
    code,
    name: val?.name || code,
    symbol: val?.symbol || '',
  }));
}

function normalizeLanguages(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((l) => (typeof l === 'string' ? l : l?.name || l?.nativeName || ''))
      .filter(Boolean);
  }
  return Object.values(raw).filter(Boolean);
}

function normalizeNativeNames(raw) {
  if (!raw) return '';
  if (typeof raw.nativeName === 'string') return raw.nativeName;
  if (raw.name?.native && typeof raw.name.native === 'object') {
    const unique = new Set(
      Object.values(raw.name.native)
        .map((n) => n?.common || n?.official)
        .filter(Boolean),
    );
    return Array.from(unique).join(', ');
  }
  if (raw.name?.nativeName && typeof raw.name.nativeName === 'object') {
    const unique = new Set(
      Object.values(raw.name.nativeName)
        .map((n) => n?.common || n?.official)
        .filter(Boolean),
    );
    return Array.from(unique).join(', ');
  }
  return '';
}

function normalizeCallingCodes(raw) {
  if (Array.isArray(raw.callingCodes) && raw.callingCodes.length > 0) {
    return raw.callingCodes
      .filter(Boolean)
      .map((c) => (String(c).startsWith('+') ? String(c) : `+${c}`));
  }
  if (raw.idd?.root) {
    const suffixes = Array.isArray(raw.idd.suffixes) ? raw.idd.suffixes : [''];
    return suffixes.slice(0, 4).map((s) => `${raw.idd.root}${s || ''}`);
  }
  return [];
}

function normalizeCountry(raw) {
  const commonName =
    typeof raw.name === 'string'
      ? raw.name
      : raw.name?.common || raw.name?.official || 'Unknown';
  const officialName =
    typeof raw.name === 'string'
      ? raw.translations?.en || raw.name
      : raw.name?.official || commonName;

  const alpha2 = (raw.alpha2Code || raw.cca2 || '').toUpperCase();
  const alpha3 = (raw.alpha3Code || raw.cca3 || '').toUpperCase();
  const fallbackFlags = flagUrlsForCode(alpha2);

  const capital = Array.isArray(raw.capital)
    ? raw.capital.filter(Boolean)
    : raw.capital
      ? [raw.capital]
      : [];

  const curated = curatedByName.get(commonName.toLowerCase());
  const area = typeof raw.area === 'number' ? raw.area : null;
  const population = typeof raw.population === 'number'
    ? raw.population
    : typeof curated?.population === 'number'
      ? curated.population
      : null;

  const density =
    typeof raw.populationDensity === 'number'
      ? raw.populationDensity
      : population && area && area > 0
        ? Math.round((population / area) * 10) / 10
        : null;

  const demonym =
    typeof raw.demonym === 'string'
      ? raw.demonym
      : raw.demonyms?.eng?.m || raw.demonyms?.eng?.f || '';

  const latlng =
    Array.isArray(raw.latlng) && raw.latlng.length === 2
      ? raw.latlng
      : CODE_BY_CURATED[commonName]?.latlng || null;

  return {
    name: {
      common: commonName,
      official: officialName,
    },
    nativeName: normalizeNativeNames(raw),
    altSpellings: Array.isArray(raw.altSpellings) ? raw.altSpellings : [],
    alpha2Code: alpha2,
    alpha3Code: alpha3,
    numericCode: raw.numericCode || raw.ccn3 || '',
    cioc: raw.cioc || '',
    capital,
    population,
    populationDensity: density,
    area,
    region: raw.region || 'Global',
    subregion: raw.subregion || '',
    latlng,
    borders: Array.isArray(raw.borders) ? raw.borders : [],
    tld: Array.isArray(raw.topLevelDomain)
      ? raw.topLevelDomain
      : Array.isArray(raw.tld)
        ? raw.tld
        : [],
    callingCodes: normalizeCallingCodes(raw),
    timezones: Array.isArray(raw.timezones) ? raw.timezones : [],
    currencies: normalizeCurrencies(raw.currencies),
    languages: normalizeLanguages(raw.languages),
    demonym,
    gini:
      typeof raw.gini === 'number'
        ? raw.gini
        : raw.gini && typeof raw.gini === 'object'
          ? Object.values(raw.gini)[0] ?? null
          : null,
    independent:
      typeof raw.independent === 'boolean' ? raw.independent : null,
    unMember: typeof raw.unMember === 'boolean' ? raw.unMember : null,
    landlocked: typeof raw.landlocked === 'boolean' ? raw.landlocked : null,
    regionalBlocs: Array.isArray(raw.regionalBlocs)
      ? raw.regionalBlocs.map((b) => b?.name || b?.acronym).filter(Boolean)
      : [],
    maps: raw.maps || (latlng
      ? {
          googleMaps: `https://www.google.com/maps/search/?api=1&query=${latlng[0]},${latlng[1]}`,
          openStreetMaps: `https://www.openstreetmap.org/?mlat=${latlng[0]}&mlon=${latlng[1]}#map=5/${latlng[0]}/${latlng[1]}`,
        }
      : null),
    flags: {
      svg: raw.flags?.svg || fallbackFlags.svg,
      png: raw.flags?.png || fallbackFlags.png,
      thumb: fallbackFlags.thumb || raw.flags?.png || '',
      alt: raw.flags?.alt || `Flag of ${commonName}`,
    },
    _curatedFact: curated?.interestingFact || '',
  };
}

function buildCuratedFallbackList() {
  return countriesFact
    .filter((c) => c.countryName !== 'World')
    .map((c) => {
      const meta = CODE_BY_CURATED[c.countryName] || {};
      const flags = flagUrlsForCode(meta.cca2);
      return normalizeCountry({
        name: c.countryName,
        alpha2Code: meta.cca2 || '',
        alpha3Code: meta.cca3 || '',
        capital: c.capital || '',
        population: typeof c.population === 'number' ? c.population : null,
        region: meta.region || 'Global',
        latlng: meta.latlng || null,
        flags: { svg: flags.svg, png: flags.png, alt: `Flag of ${c.countryName}` },
        _isCuratedFallback: true,
      });
    });
}

async function fetchDataset(url) {
  const res = await axios.get(url, { timeout: REQUEST_TIMEOUT_MS });
  if (!Array.isArray(res.data) || res.data.length === 0) {
    throw new Error('Unexpected country payload');
  }
  return res.data;
}

/**
 * Fetch all 250 countries with complete details and reliable 2D FlagCDN pictures.
 * Primary: countries.dev (full population, area, languages, currencies, borders, flags).
 * Secondary: jsDelivr world-countries@5.
 * Final offline fallback: curated src/api/countries.json + FlagCDN 2D flags.
 */
export const getCountries = async ({ forceRefresh = false } = {}) => {
  const cacheKey = 'all_countries_full';

  if (!forceRefresh) {
    const fresh = readCache(cacheKey, false);
    if (fresh && Array.isArray(fresh.data) && fresh.data.length > 20) {
      return {
        data: fresh.data,
        status: 200,
        source: 'cache',
        cachedAt: fresh.ts,
      };
    }
  }

  if (inflightListPromise && !forceRefresh) {
    return inflightListPromise;
  }

  inflightListPromise = (async () => {
    try {
      const rawList = await fetchDataset(PRIMARY_URL);
      const normalized = rawList.map(normalizeCountry);
      writeCache(cacheKey, normalized);
      return {
        data: normalized,
        status: 200,
        source: 'live',
        cachedAt: Date.now(),
      };
    } catch (primaryErr) {
      try {
        const rawBackup = await fetchDataset(SECONDARY_URL);
        const normalized = rawBackup.map(normalizeCountry);
        writeCache(cacheKey, normalized);
        return {
          data: normalized,
          status: 200,
          source: 'live',
          cachedAt: Date.now(),
        };
      } catch {
        const stale = readCache(cacheKey, true);
        if (stale && Array.isArray(stale.data) && stale.data.length > 0) {
          return {
            data: stale.data,
            status: 200,
            source: 'stale-cache',
            cachedAt: stale.ts,
            error: primaryErr?.message || 'Live API unavailable',
          };
        }
        return {
          data: buildCuratedFallbackList(),
          status: 200,
          source: 'fallback',
          cachedAt: null,
          error: primaryErr?.message || 'Live API unavailable',
        };
      }
    } finally {
      inflightListPromise = null;
    }
  })();

  return inflightListPromise;
};

/**
 * Resolve a single country with complete details AND resolved bordering country objects
 * (name + alpha2/alpha3 code + 2D flag thumbnail).
 */
export const getCountry = async (nameOrCode, { forceRefresh = false } = {}) => {
  const query = decodeURIComponent(nameOrCode || '').trim();
  if (!query) {
    throw new Error('Country name is required');
  }

  const res = await getCountries({ forceRefresh });
  const list = Array.isArray(res.data) ? res.data : [];
  const lower = query.toLowerCase();

  // Exact common name, official name, or ISO code lookup first
  let match =
    list.find(
      (c) =>
        c.name.common.toLowerCase() === lower ||
        c.name.official.toLowerCase() === lower ||
        c.alpha3Code.toLowerCase() === lower ||
        c.alpha2Code.toLowerCase() === lower,
    ) ||
    list.find(
      (c) =>
        c.name.common.toLowerCase().includes(lower) ||
        c.name.official.toLowerCase().includes(lower) ||
        c.altSpellings.some((a) => a.toLowerCase() === lower),
    );

  if (!match) {
    throw new Error(`Country "${query}" not found`);
  }

  // Enrich borders with real neighbor names & 2D flag thumbnails
  const byAlpha3 = new Map(list.map((c) => [c.alpha3Code, c]));
  const borderCountries = (match.borders || [])
    .map((code) => byAlpha3.get(code))
    .filter(Boolean)
    .map((neighbor) => ({
      name: neighbor.name.common,
      alpha2Code: neighbor.alpha2Code,
      alpha3Code: neighbor.alpha3Code,
      flag: neighbor.flags.thumb || neighbor.flags.png || neighbor.flags.svg,
    }));

  return {
    data: [{ ...match, borderCountries }],
    status: 200,
    source: res.source,
    cachedAt: res.cachedAt,
  };
};