import countriesFact from '../api/countries.json';

// Real geographic coordinates for the curated nations in src/api/countries.json
export const COUNTRY_COORDS = {
  World: { lat: 20, lng: 12, label: '20.0° N, 12.0° E', code: '' },
  Nepal: { lat: 28.39, lng: 84.12, label: '28.39° N, 84.12° E', code: 'np' },
  Egypt: { lat: 26.82, lng: 30.8, label: '26.82° N, 30.80° E', code: 'eg' },
  Australia: { lat: -25.27, lng: 133.77, label: '25.27° S, 133.77° E', code: 'au' },
  Brazil: { lat: -14.23, lng: -51.92, label: '14.23° S, 51.92° W', code: 'br' },
  France: { lat: 46.23, lng: 2.21, label: '46.23° N, 2.21° E', code: 'fr' },
  Russia: { lat: 61.52, lng: 105.32, label: '61.52° N, 105.32° E', code: 'ru' },
  China: { lat: 35.86, lng: 104.2, label: '35.86° N, 104.20° E', code: 'cn' },
};

export const WORLD_OVERVIEW = countriesFact.find((c) => c.countryName === 'World');

export const FEATURED_CHAPTERS = countriesFact
  .filter((c) => c.countryName !== 'World')
  .map((entry, idx) => {
    const coords = COUNTRY_COORDS[entry.countryName] || {
      lat: 0,
      lng: 0,
      label: '0° N, 0° E',
      code: '',
    };
    return {
      ...entry,
      indexLabel: String(idx + 1).padStart(2, '0'),
      lat: coords.lat,
      lng: coords.lng,
      code: coords.code || '',
      flagUrl: coords.code ? `https://flagcdn.com/w160/${coords.code}.png` : '',
      coordLabel: coords.label,
      align: idx % 2 === 0 ? 'left' : 'right',
    };
  });

export const ALL_FACTS = countriesFact.map((entry, idx) => ({
  ...entry,
  indexLabel: String(idx + 1).padStart(2, '0'),
  coordLabel: COUNTRY_COORDS[entry.countryName]?.label || '',
}));

export function formatPopulation(pop) {
  if (typeof pop === 'number') {
    return pop.toLocaleString('en-US');
  }
  return 'Global total';
}

// Convert lat/lng (degrees) to a 3D point on a sphere of given radius
// Matches Three.js SphereGeometry UV mapping convention
export function latLngToVector3(lat, lng, radius, target) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  if (target) {
    target.set(x, y, z);
    return target;
  }
  return { x, y, z };
}
