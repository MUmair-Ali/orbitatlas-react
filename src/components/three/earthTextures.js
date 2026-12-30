// Photorealistic procedural Earth PBR texture maps built on REAL Natural Earth
// coastlines from world-atlas/countries-110m.json (bundled locally — zero 404s).
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-110m.json';

// Fast deterministic 3D value noise evaluated in spherical coordinates
// (eliminates UV seam & polar pinching artifacts completely)
function hash3(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * fx;
  const nx10 = n010 + (n110 - n010) * fx;
  const nx01 = n001 + (n101 - n001) * fx;
  const nx11 = n011 + (n111 - n011) * fx;

  const nxy0 = nx00 + (nx10 - nx00) * fy;
  const nxy1 = nx01 + (nx11 - nx01) * fy;

  return nxy0 + (nxy1 - nxy0) * fz;
}

function fbm3(x, y, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

// Major real-world metropolitan clusters [lng, lat, intensity, spreadPx]
const CITY_LIGHTS = [
  [-74.0, 40.7, 1.0, 26], [-87.6, 41.8, 0.85, 22], [-118.2, 34.0, 0.92, 22], [-122.4, 37.7, 0.78, 18],
  [-80.2, 25.8, 0.72, 14], [-95.4, 29.8, 0.78, 18], [-99.1, 19.4, 0.88, 16], [-79.4, 43.7, 0.72, 16],
  [-71.0, 42.3, 0.75, 16], [-84.4, 33.7, 0.72, 16], [-112.1, 33.4, 0.65, 14], [-122.3, 47.6, 0.65, 14],
  [-46.6, -23.5, 0.9, 18], [-43.2, -22.9, 0.78, 13], [-58.4, -34.6, 0.82, 15], [-77.0, -12.0, 0.6, 12],
  [-74.1, 4.7, 0.58, 11], [-38.5, -3.7, 0.55, 10], [-70.6, -33.4, 0.65, 12],
  [-0.1, 51.5, 1.0, 20], [2.35, 48.85, 0.96, 19], [4.9, 52.37, 0.9, 16], [8.7, 50.1, 0.95, 22],
  [12.5, 41.9, 0.9, 18], [9.2, 45.4, 0.85, 16], [-3.7, 40.4, 0.82, 15], [14.4, 50.1, 0.75, 16],
  [21.0, 52.2, 0.78, 17], [18.0, 59.3, 0.68, 12], [37.6, 55.7, 1.0, 24], [30.3, 59.9, 0.72, 14],
  [30.5, 50.4, 0.68, 15], [28.9, 41.0, 0.85, 15], [23.7, 37.9, 0.68, 12],
  [31.2, 30.0, 1.0, 16], [32.6, 25.7, 0.55, 10], [3.3, 6.5, 0.72, 13], [-7.6, 33.6, 0.62, 12],
  [28.0, -26.2, 0.72, 15], [36.8, -1.3, 0.52, 10], [39.2, 21.5, 0.65, 12], [46.7, 24.7, 0.72, 14],
  [55.3, 25.2, 0.85, 14], [51.4, 35.7, 0.78, 16], [67.0, 24.8, 0.8, 14], [74.3, 31.5, 0.85, 16],
  [72.8, 19.0, 1.0, 22], [77.2, 28.6, 1.0, 28], [88.3, 22.5, 0.9, 20], [80.2, 13.0, 0.78, 16],
  [85.3, 27.7, 0.62, 10], [100.5, 13.7, 0.78, 15], [103.8, 1.35, 0.85, 12], [106.8, -6.2, 0.85, 16],
  [121.0, 14.6, 0.78, 14], [116.4, 39.9, 1.0, 30], [121.5, 31.2, 1.0, 28], [114.2, 22.3, 1.0, 22],
  [104.1, 30.6, 0.82, 18], [114.3, 30.6, 0.82, 18], [127.0, 37.5, 0.95, 16], [139.7, 35.7, 1.0, 22],
  [135.5, 34.7, 0.92, 16], [151.2, -33.8, 0.82, 13], [144.9, -37.8, 0.7, 11], [153.0, -27.5, 0.62, 10],
  [115.8, -31.9, 0.55, 10], [149.1, -35.3, 0.55, 8], [174.8, -36.8, 0.55, 9],
];

// Accurate real-world arid desert zones [lng, lat, rxDeg, ryDeg, strength]
const DESERT_BELTS = [
  [12, 23, 27, 10, 1.0],      // Sahara
  [44, 24, 14, 9, 0.95],      // Arabian Peninsula
  [133, -24, 18, 9, 0.85],    // Australian Outback
  [96, 42, 18, 6, 0.75],      // Gobi / Taklamakan
  [60, 32, 12, 7, 0.7],       // Iranian / Thar
  [-111, 31, 10, 7, 0.72],    // Sonora / Mojave
  [17, -23, 7, 8, 0.72],      // Namib / Kalahari
  [-70, -24, 4, 9, 0.62],     // Atacama
];

// Major mountain range elevation weights [lng, lat, rxDeg, ryDeg, height]
const MOUNTAIN_BELTS = [
  [84, 30, 16, 6, 1.0],       // Himalayas / Tibet
  [-70, -18, 5, 32, 0.9],     // Andes
  [-111, 43, 8, 18, 0.78],    // Rockies
  [10, 46, 8, 3, 0.75],       // Alps
  [45, 42, 7, 3, 0.68],       // Caucasus
  [37, 8, 6, 8, 0.55],        // Ethiopian Highlands
  [60, 59, 4, 12, 0.48],      // Urals
];

function gaussianBelt(lng, lat, cx, cy, rx, ry) {
  let dl = Math.abs(lng - cx);
  if (dl > 180) dl = 360 - dl;
  const dx = dl / rx;
  const dy = (lat - cy) / ry;
  const d2 = dx * dx + dy * dy;
  if (d2 > 3.2) return 0;
  return Math.exp(-d2 * 1.15);
}

function drawGeoRing(ctx, ring, w, h) {
  if (!ring || ring.length === 0) return;
  let prevLng = ring[0][0];
  ctx.moveTo(((prevLng + 180) / 360) * w, ((90 - ring[0][1]) / 180) * h);
  for (let i = 1; i < ring.length; i++) {
    const [lng, lat] = ring[i];
    // Prevent horizontal streaks across the antimeridian
    if (Math.abs(lng - prevLng) > 180) {
      ctx.moveTo(((lng + 180) / 360) * w, ((90 - lat) / 180) * h);
    } else {
      ctx.lineTo(((lng + 180) / 360) * w, ((90 - lat) / 180) * h);
    }
    prevLng = lng;
  }
  ctx.closePath();
}

function drawLandMask(ctx, geojson, w, h) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.6;

  geojson.features.forEach((feat) => {
    const geom = feat.geometry;
    if (!geom) return;
    ctx.beginPath();
    if (geom.type === 'Polygon') {
      geom.coordinates.forEach((ring) => drawGeoRing(ctx, ring, w, h));
    } else if (geom.type === 'MultiPolygon') {
      geom.coordinates.forEach((poly) =>
        poly.forEach((ring) => drawGeoRing(ctx, ring, w, h)),
      );
    }
    ctx.fill('evenodd');
    ctx.stroke();
  });
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createEarthTextures({ highRes = true } = {}) {
  const w = highRes ? 1536 : 1024;
  const h = highRes ? 768 : 512;

  // Convert bundled Natural Earth TopoJSON to GeoJSON
  const worldGeo = feature(countriesAtlas, countriesAtlas.objects.countries);

  // 1. Crisp binary land/ocean mask from REAL Natural Earth coastlines
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const maskCtx = maskCanvas.getContext('2d');
  drawLandMask(maskCtx, worldGeo, w, h);
  const maskData = maskCtx.getImageData(0, 0, w, h).data;

  // Softened continental shelf blur mask for realistic coastal bathymetry
  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = Math.floor(w / 2);
  shelfCanvas.height = Math.floor(h / 2);
  const sCtx = shelfCanvas.getContext('2d');
  sCtx.filter = 'blur(8px)';
  sCtx.drawImage(maskCanvas, 0, 0, shelfCanvas.width, shelfCanvas.height);
  const shelfData = sCtx.getImageData(
    0,
    0,
    shelfCanvas.width,
    shelfCanvas.height,
  ).data;
  const sw = shelfCanvas.width;

  // 2. Output PBR canvases
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d');
  const aImg = aCtx.createImageData(w, h);
  const aPx = aImg.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(w, h);
  const rPx = rImg.data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');
  const bImg = bCtx.createImageData(w, h);
  const bPx = bImg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    const lat = 90 - v * 180;
    const absLat = Math.abs(lat);
    const phi = (90 - lat) * (Math.PI / 180);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const sy = Math.min(shelfCanvas.height - 1, Math.floor(y / 2));

    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const u = x / w;
      const lng = u * 360 - 180;
      const isLand = maskData[idx] > 110;

      // Unit sphere position for seamless 3D noise
      const theta = (lng + 180) * (Math.PI / 180);
      const sx = -sinPhi * Math.cos(theta);
      const sz = sinPhi * Math.sin(theta);

      if (!isLand) {
        // Real ocean bathymetry using blurred shelf distance + subtle deep ridge variation
        const sIdx = (sy * sw + Math.min(sw - 1, Math.floor(x / 2))) * 4;
        const shelf = shelfData[sIdx] / 255;
        const oceanNoise = fbm3(sx * 3.4 + 1.2, cosPhi * 3.4, sz * 3.4 - 0.8, 3);
        const polarIceOcean = absLat > 79 ? Math.min(1, (absLat - 79) / 10) : 0;

        // Deep abyssal marine navy -> continental shelf cerulean-teal
        let r = 6 + oceanNoise * 7 + shelf * 24;
        let g = 21 + oceanNoise * 14 + shelf * 62;
        let b = 46 + oceanNoise * 22 + shelf * 68;

        // Subtle polar pack ice sheen
        if (polarIceOcean > 0) {
          const ice = polarIceOcean * 0.68 * (0.65 + oceanNoise * 0.5);
          r = r * (1 - ice) + 195 * ice;
          g = g * (1 - ice) + 214 * ice;
          b = b * (1 - ice) + 232 * ice;
        }

        aPx[idx] = Math.min(255, Math.max(0, r));
        aPx[idx + 1] = Math.min(255, Math.max(0, g));
        aPx[idx + 2] = Math.min(255, Math.max(0, b));
        aPx[idx + 3] = 255;

        // Oceans have glossy low roughness for authentic orbital sun glint
        const rVal = Math.floor(54 + oceanNoise * 26 + polarIceOcean * 140);
        rPx[idx] = rVal;
        rPx[idx + 1] = rVal;
        rPx[idx + 2] = rVal;
        rPx[idx + 3] = 255;

        bPx[idx] = 0;
        bPx[idx + 1] = 0;
        bPx[idx + 2] = 0;
        bPx[idx + 3] = 255;
      } else {
        // Real satellite Earth biome blending
        const n1 = fbm3(sx * 4.5, cosPhi * 4.5, sz * 4.5, 4);
        const n2 = fbm3(sx * 11.0 + 5.1, cosPhi * 11.0, sz * 11.0 - 2.3, 3);

        // Compute desert factor from real desert belts
        let desert = 0;
        for (let i = 0; i < DESERT_BELTS.length; i++) {
          const d = DESERT_BELTS[i];
          const wgt = gaussianBelt(lng, lat, d[0], d[1], d[2], d[3]) * d[4];
          if (wgt > desert) desert = wgt;
        }
        desert = Math.min(1, desert * (0.78 + n1 * 0.45));

        // Compute mountain elevation factor
        let mtn = 0;
        for (let i = 0; i < MOUNTAIN_BELTS.length; i++) {
          const m = MOUNTAIN_BELTS[i];
          const wgt = gaussianBelt(lng, lat, m[0], m[1], m[2], m[3]) * m[4];
          if (wgt > mtn) mtn = wgt;
        }
        const elev = Math.min(1, 0.14 + mtn * 0.65 + n1 * 0.25 + n2 * 0.16);

        // Base natural vegetation gradient by latitude (NASA Blue Marble inspired)
        let r, g, b;
        if (absLat < 16) {
          // Lush equatorial rainforest
          r = 26 + n1 * 26;
          g = 62 + n1 * 32;
          b = 28 + n1 * 18;
        } else if (absLat < 38) {
          // Subtropical savanna & warm temperate green
          const t = (absLat - 16) / 22;
          r = 34 + t * 24 + n1 * 28;
          g = 68 + n1 * 28 - t * 6;
          b = 34 + t * 8 + n1 * 16;
        } else if (absLat < 60) {
          // Temperate forests & Eurasian/American steppe
          const t = (absLat - 38) / 22;
          r = 52 + n1 * 34 - t * 8;
          g = 72 + n1 * 28 - t * 6;
          b = 44 + n1 * 16 + t * 8;
        } else {
          // Boreal tundra & taiga
          r = 66 + n1 * 40;
          g = 76 + n1 * 36;
          b = 64 + n1 * 30;
        }

        // Blend desert ochre/sandstone
        if (desert > 0.02) {
          const dr = 178 + n2 * 38;
          const dg = 148 + n2 * 32;
          const db = 104 + n2 * 24;
          r = r * (1 - desert) + dr * desert;
          g = g * (1 - desert) + dg * desert;
          b = b * (1 - desert) + db * desert;
        }

        // Blend alpine rock & mountain snowcaps
        if (mtn > 0.18) {
          const rock = Math.min(1, (mtn - 0.18) * 1.4);
          const rr = 108 + n2 * 30;
          const rg = 100 + n2 * 28;
          const rb = 94 + n2 * 26;
          r = r * (1 - rock * 0.72) + rr * (rock * 0.72);
          g = g * (1 - rock * 0.72) + rg * (rock * 0.72);
          b = b * (1 - rock * 0.72) + rb * (rock * 0.72);
        }
        const snow = Math.max(
          0,
          Math.min(
            1,
            (lat < -62 ? 1 : 0) +
              (lat > 66 && lng > -72 && lng < -15 ? 0.95 : 0) + // Greenland
              (absLat > 69 ? (absLat - 69) / 10 : 0) +
              (elev > 0.78 ? (elev - 0.78) * 4.0 : 0),
          ),
        );
        if (snow > 0) {
          const sAmt = Math.min(1, snow * (0.82 + n2 * 0.25));
          r = r * (1 - sAmt) + 224 * sAmt;
          g = g * (1 - sAmt) + 232 * sAmt;
          b = b * (1 - sAmt) + 240 * sAmt;
        }

        aPx[idx] = Math.min(255, Math.max(0, r));
        aPx[idx + 1] = Math.min(255, Math.max(0, g));
        aPx[idx + 2] = Math.min(255, Math.max(0, b));
        aPx[idx + 3] = 255;

        // Matte continents
        const rough = Math.floor(205 + n2 * 40 - snow * 22);
        rPx[idx] = rough;
        rPx[idx + 1] = rough;
        rPx[idx + 2] = rough;
        rPx[idx + 3] = 255;

        // Realistic terrain relief bump
        const bump = Math.floor(Math.min(255, 68 + elev * 185));
        bPx[idx] = bump;
        bPx[idx + 1] = bump;
        bPx[idx + 2] = bump;
        bPx[idx + 3] = 255;
      }
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Subtle natural border lines etched softly over landmasses
  aCtx.save();
  aCtx.strokeStyle = 'rgba(220, 238, 255, 0.14)';
  aCtx.lineWidth = 0.7;
  worldGeo.features.forEach((feat) => {
    const geom = feat.geometry;
    if (!geom) return;
    aCtx.beginPath();
    if (geom.type === 'Polygon') {
      geom.coordinates.forEach((ring) => drawGeoRing(aCtx, ring, w, h));
    } else if (geom.type === 'MultiPolygon') {
      geom.coordinates.forEach((poly) =>
        poly.forEach((ring) => drawGeoRing(aCtx, ring, w, h)),
      );
    }
    aCtx.stroke();
  });
  aCtx.restore();

  // 3. Night-Side Golden City Lights Canvas
  const rand = mulberry32(99173);
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const eCtx = emissiveCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  CITY_LIGHTS.forEach(([lng, lat, intensity, spread]) => {
    const cx = ((lng + 180) / 360) * w;
    const cy = ((90 - lat) / 180) * h;
    const scale = w / 1024;
    const sr = spread * scale;
    const glow = eCtx.createRadialGradient(cx, cy, 0, cx, cy, sr);
    glow.addColorStop(0, `rgba(255, 220, 150, ${0.72 * intensity})`);
    glow.addColorStop(0.4, `rgba(255, 178, 86, ${0.28 * intensity})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eCtx.fillStyle = glow;
    eCtx.beginPath();
    eCtx.arc(cx, cy, sr, 0, Math.PI * 2);
    eCtx.fill();

    const dots = Math.floor(22 * intensity);
    for (let i = 0; i < dots; i++) {
      const dx = (rand() - 0.5) * sr * 1.45;
      const dy = (rand() - 0.5) * sr * 1.05;
      eCtx.fillStyle =
        rand() > 0.25 ? 'rgba(255, 236, 185, 0.92)' : 'rgba(255, 195, 110, 0.85)';
      eCtx.fillRect(cx + dx, cy + dy, 1.3 * scale, 1.3 * scale);
    }
  });

  // 4. Seamless Spherical Cloud Deck Canvas
  const cw = 768;
  const ch = 384;
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = cw;
  cloudCanvas.height = ch;
  const cCtx = cloudCanvas.getContext('2d');
  const cImg = cCtx.createImageData(cw, ch);
  const cPx = cImg.data;

  for (let y = 0; y < ch; y++) {
    const lat = 90 - (y / ch) * 180;
    const phi = (90 - lat) * (Math.PI / 180);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let x = 0; x < cw; x++) {
      const lng = (x / cw) * 360 - 180;
      const theta = (lng + 180) * (Math.PI / 180);
      const sx = -sinPhi * Math.cos(theta);
      const sz = sinPhi * Math.sin(theta);

      // Swirl warp for realistic trade-wind cyclones & ITCZ cloud bands
      const warp = fbm3(sx * 2.2, cosPhi * 3.0, sz * 2.2, 2);
      const cloudN = fbm3(
        sx * 4.2 + warp * 0.9,
        cosPhi * 5.2 + warp * 0.4,
        sz * 4.2 - warp * 0.7,
        4,
      );
      const bandBoost = Math.exp(-Math.pow((Math.abs(lat) - 52) / 14, 2)) * 0.11 +
        Math.exp(-Math.pow(lat / 10, 2)) * 0.08;
      const alpha = Math.max(0, Math.min(1, (cloudN + bandBoost - 0.54) * 2.75));
      const idx = (y * cw + x) * 4;
      cPx[idx] = 242;
      cPx[idx + 1] = 247;
      cPx[idx + 2] = 255;
      cPx[idx + 3] = Math.floor(alpha * 195);
    }
  }
  cCtx.putImageData(cImg, 0, 0);

  // 5. Realistic Cratered Lunar Surface Texture (for distant orbiting Moon)
  const mw = 256;
  const mh = 128;
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = mw;
  moonCanvas.height = mh;
  const mCtx = moonCanvas.getContext('2d');
  mCtx.fillStyle = '#9aa0a8';
  mCtx.fillRect(0, 0, mw, mh);
  for (let i = 0; i < 160; i++) {
    const mx = rand() * mw;
    const my = rand() * mh;
    const mr = 2 + rand() * 14;
    const shade = Math.floor(110 + rand() * 75);
    mCtx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, ${0.18 + rand() * 0.25})`;
    mCtx.beginPath();
    mCtx.arc(mx, my, mr, 0, Math.PI * 2);
    mCtx.fill();
  }

  return {
    albedoCanvas,
    roughCanvas,
    bumpCanvas,
    emissiveCanvas,
    cloudCanvas,
    moonCanvas,
  };
}
