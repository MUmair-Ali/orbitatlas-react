import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import Headers from '../UI/Headers';
import Footers from '../UI/Footers';
import OrbitalPreloader from '../UI/OrbitalPreloader';
import OrbitalFlightHUD from '../UI/OrbitalFlightHUD';
import ErrorBoundary from '../UI/ErrorBoundary';
import { Globe3D } from '../ui/3d-globe';
import { GlobeStageContext } from '../../context/GlobeStageContext';
import { FEATURED_CHAPTERS } from '../../data/featuredCoords';

const ROUTE_POSES = {
  '/': {
    x: 1.58,
    y: 0.02,
    mobileX: 0,
    mobileY: -0.45,
    scale: 1.04,
    camZ: 6.75,
    focusLat: undefined,
    focusLng: undefined,
    activeCountry: null,
    autoRotateSpeed: 0.28,
    showMarkers: true,
    flight: null,
  },
  '/about': {
    x: 2.2,
    y: 0.25,
    mobileX: 0,
    mobileY: -0.58,
    scale: 0.94,
    camZ: 7.45,
    focusLat: 20,
    focusLng: 12,
    activeCountry: null,
    autoRotateSpeed: 0.22,
    showMarkers: true,
    flight: null,
  },
  '/country': {
    x: 0,
    y: -1.95,
    mobileX: 0,
    mobileY: -1.75,
    scale: 1.32,
    camZ: 8.6,
    focusLat: undefined,
    focusLng: undefined,
    activeCountry: null,
    autoRotateSpeed: 0.16,
    showMarkers: false,
    flight: null,
  },
  '/contact': {
    x: 2.25,
    y: 0.12,
    mobileX: 0,
    mobileY: -0.65,
    scale: 0.92,
    camZ: 7.65,
    focusLat: undefined,
    focusLng: undefined,
    activeCountry: null,
    autoRotateSpeed: 0.22,
    showMarkers: false,
    flight: null,
  },
};

function getRoutePose(pathname) {
  if (pathname === '/') return ROUTE_POSES['/'];
  if (pathname.startsWith('/about')) return ROUTE_POSES['/about'];
  if (pathname === '/country') return ROUTE_POSES['/country'];
  if (pathname.startsWith('/country/')) {
    return {
      x: 2.4,
      y: 0.34,
      mobileX: 0,
      mobileY: -0.85,
      scale: 0.86,
      camZ: 8.2,
      focusLat: undefined,
      focusLng: undefined,
      activeCountry: null,
      autoRotateSpeed: 0.2,
      showMarkers: false,
      flight: null,
    };
  }
  if (pathname.startsWith('/contact')) return ROUTE_POSES['/contact'];
  return ROUTE_POSES['/'];
}

function getRouteKey(pathname) {
  if (pathname === '/') return 'home';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname === '/country') return 'directory';
  if (pathname.startsWith('/country/')) return 'details';
  if (pathname.startsWith('/contact')) return 'contact';
  return 'default';
}

function getRouteBearing(pathname) {
  if (pathname === '/') {
    return { label: 'Orbit Overview', coords: '00.00° N · 00.00° E' };
  }
  if (pathname.startsWith('/about')) {
    return { label: 'Curated Almanac', coords: '20.00° N · 12.00° E' };
  }
  if (pathname === '/country') {
    return { label: 'Country Atlas', coords: '250 Nations' };
  }
  if (pathname.startsWith('/country/')) {
    const raw = pathname.replace('/country/', '').split('/')[0];
    let decoded = 'Nation Profile';
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }
    return { label: decoded, coords: 'Dossier View' };
  }
  if (pathname.startsWith('/contact')) {
    return { label: 'Correspondence', coords: '24.86° N · 67.00° E' };
  }
  return { label: 'OrbitAtlas', coords: '00.00° N · 00.00° E' };
}

const GLOBE_CONFIG = {
  radius: 2,
  showAtmosphere: true,
  atmosphereColor: '#83B8C5',
  terminatorColor: '#C3A66A',
  atmosphereIntensity: 0.78,
  bumpScale: 1.75,
  autoRotateSpeed: 0.28,
  ambientIntensity: 0.42,
  pointLightIntensity: 2.15,
  backgroundColor: null,
};

const DEFAULT_MARKERS = FEATURED_CHAPTERS.map((chapter) => ({
  lat: chapter.lat,
  lng: chapter.lng,
  label: chapter.countryName,
  sublabel: chapter.capital,
  code: chapter.indexLabel,
  src: chapter.flagUrl,
}));

const AppLayout = memo(() => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef(null);
  const prevPathnameRef = useRef(pathname);
  const pulseTimerRef = useRef(null);
  const flightSeqRef = useRef(0);

  const [globeReady, setGlobeReady] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [markers, setMarkers] = useState(DEFAULT_MARKERS);
  const [flightIndex, setFlightIndex] = useState(-1);
  const [customFlight, setCustomFlight] = useState(null);
  const [bearing, setBearingState] = useState(() => getRouteBearing(pathname));

  const setBearing = useCallback((next) => {
    if (!next) return;
    setBearingState((prev) => {
      if (prev.label === next.label && prev.coords === next.coords) return prev;
      return next;
    });
  }, []);

  // Start centered & slightly zoomed for the seamless 3D Earth loading screen
  const globeStateRef = useRef({
    x: 0,
    y: 0.08,
    mobileX: 0,
    mobileY: 0.08,
    scale: 1.06,
    camZ: 6.35,
    focusLat: undefined,
    focusLng: undefined,
    activeCountry: null,
    autoRotateSpeed: 0.46,
    showMarkers: false,
    flight: null,
  });

  const handleGlobeReady = useCallback(() => {
    setGlobeReady(true);
  }, []);

  useEffect(() => {
    const cap = window.setTimeout(() => setGlobeReady(true), 1400);
    return () => {
      window.clearTimeout(cap);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const setGlobePose = useCallback((partial) => {
    Object.assign(globeStateRef.current, partial);
  }, []);

  const applyRoutePose = useCallback((path, { pulse = false } = {}) => {
    const pose = getRoutePose(path);
    if (pulseTimerRef.current) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    if (pulse) {
      Object.assign(globeStateRef.current, {
        ...pose,
        camZ: pose.camZ + 0.65,
      });
      pulseTimerRef.current = window.setTimeout(() => {
        Object.assign(globeStateRef.current, { camZ: pose.camZ });
        pulseTimerRef.current = null;
      }, 150);
    } else {
      Object.assign(globeStateRef.current, pose);
    }
  }, []);

  const handleRevealComplete = useCallback(() => {
    setIntroComplete(true);
    applyRoutePose(pathname, { pulse: false });
  }, [applyRoutePose, pathname]);

  // Launch a smooth curved orbital camera flight to any featured country marker
  const flyToChapterIndex = useCallback((idx) => {
    const safeIdx = ((idx % FEATURED_CHAPTERS.length) + FEATURED_CHAPTERS.length) % FEATURED_CHAPTERS.length;
    const chapter = FEATURED_CHAPTERS[safeIdx];
    if (!chapter) return;

    flightSeqRef.current += 1;
    setCustomFlight(null);
    setFlightIndex(safeIdx);
    setBearing({
      label: chapter.countryName,
      coords: chapter.coordLabel,
    });
    Object.assign(globeStateRef.current, {
      focusLat: chapter.lat,
      focusLng: chapter.lng,
      activeCountry: chapter.countryName,
      showMarkers: true,
      flight: {
        id: flightSeqRef.current,
        lat: chapter.lat,
        lng: chapter.lng,
        label: chapter.countryName,
      },
    });
  }, [setBearing]);

  // Fly to any country (from CountryDetails) using its live coordinates & 2D flag
  const flyToCountry = useCallback(
    (countryObj) => {
      if (!countryObj?.latlng || countryObj.latlng.length !== 2) {
        flyToChapterIndex(0);
        return;
      }
      const [lat, lng] = countryObj.latlng;
      const name = countryObj.name?.common || 'Destination';
      const existingIdx = FEATURED_CHAPTERS.findIndex(
        (c) => c.countryName.toLowerCase() === name.toLowerCase(),
      );

      const trigger = () => {
        if (existingIdx >= 0) {
          flyToChapterIndex(existingIdx);
          return;
        }
        flightSeqRef.current += 1;
        setMarkers((prev) => {
          const withoutDup = prev.filter((m) => m.label !== name);
          return [
            ...withoutDup.slice(0, DEFAULT_MARKERS.length),
            {
              lat,
              lng,
              label: name,
              src: countryObj.flags?.thumb || countryObj.flags?.png || '',
            },
          ];
        });
        const coordLabel = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? 'E' : 'W'}`;
        setFlightIndex(0);
        setBearing({ label: name, coords: coordLabel });
        setCustomFlight({
          countryName: name,
          capital: countryObj.capital?.[0] || '—',
          population: countryObj.population,
          coordLabel,
          interestingFact:
            countryObj._curatedFact ||
            `${countryObj.name?.official || name} is located in ${countryObj.subregion || countryObj.region || 'the globe'}.`,
          flagUrl: countryObj.flags?.png || countryObj.flags?.svg || '',
        });
        Object.assign(globeStateRef.current, {
          focusLat: lat,
          focusLng: lng,
          activeCountry: name,
          showMarkers: true,
          flight: {
            id: flightSeqRef.current,
            lat,
            lng,
            label: name,
          },
        });
      };

      if (pathname !== '/') {
        navigate('/');
        window.setTimeout(trigger, 180);
      } else {
        trigger();
      }
    },
    [pathname, navigate, flyToChapterIndex, setBearing],
  );

  const startOrbitalFlight = useCallback(
    (countryName) => {
      if (pathname !== '/') {
        navigate('/');
      }
      const targetIdx = countryName
        ? FEATURED_CHAPTERS.findIndex((c) => c.countryName === countryName)
        : 0;
      const delay = pathname !== '/' ? 180 : 0;
      window.setTimeout(() => {
        flyToChapterIndex(targetIdx >= 0 ? targetIdx : 0);
      }, delay);
    },
    [pathname, navigate, flyToChapterIndex],
  );

  const exitFlight = useCallback(() => {
    setFlightIndex(-1);
    setCustomFlight(null);
    setMarkers(DEFAULT_MARKERS);
    setBearing(getRouteBearing(pathname));
    applyRoutePose(pathname, { pulse: false });
  }, [applyRoutePose, pathname, setBearing]);

  const handlePrevFlight = useCallback(() => {
    flyToChapterIndex(flightIndex - 1);
  }, [flyToChapterIndex, flightIndex]);

  const handleNextFlight = useCallback(() => {
    flyToChapterIndex(flightIndex + 1);
  }, [flyToChapterIndex, flightIndex]);

  const handleMarkerClick = useCallback(
    (marker) => {
      if (!marker?.label) return;
      const idx = FEATURED_CHAPTERS.findIndex((c) => c.countryName === marker.label);
      if (idx >= 0) {
        flyToChapterIndex(idx);
      } else {
        navigate(`/country/${encodeURIComponent(marker.label)}`);
      }
    },
    [flyToChapterIndex, navigate],
  );

  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

    setFlightIndex(-1);
    setCustomFlight(null);
    const nextBearing = getRouteBearing(pathname);
    setBearing(nextBearing);
    if (typeof document !== 'undefined') {
      document.title =
        pathname === '/'
          ? 'OrbitAtlas — Interactive 3D World Atlas'
          : `${nextBearing.label} — OrbitAtlas`;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    if (introComplete) {
      applyRoutePose(pathname, { pulse: true });
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!mainRef.current || prefersReduced || !introComplete) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        mainRef.current,
        {
          opacity: 0,
          y: 20,
          clipPath: 'inset(0% 0% 4% 0%)',
        },
        {
          opacity: 1,
          y: 0,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.56,
          ease: 'power3.out',
          clearProps: 'transform,opacity,clipPath',
        },
      );
    }, mainRef);

    return () => ctx.revert();
  }, [pathname, introComplete, applyRoutePose, setBearing]);

  const activeFlightChapter =
    customFlight || (flightIndex >= 0 ? FEATURED_CHAPTERS[flightIndex] : null);

  const contextValue = useMemo(
    () => ({
      globeStateRef,
      setGlobePose,
      markers,
      setMarkers,
      globeReady,
      introComplete,
      startOrbitalFlight,
      flyToCountry,
      exitFlight,
      isFlightActive: Boolean(activeFlightChapter),
      bearing,
      setBearing,
    }),
    [
      setGlobePose,
      markers,
      globeReady,
      introComplete,
      startOrbitalFlight,
      flyToCountry,
      exitFlight,
      activeFlightChapter,
      bearing,
      setBearing,
    ],
  );

  const routeKey = getRouteKey(pathname);

  return (
    <GlobeStageContext.Provider value={contextValue}>
      <div
        className="app-shell"
        data-route={routeKey}
        data-intro={introComplete ? 'done' : 'active'}
        data-flight={activeFlightChapter ? 'active' : 'idle'}
      >
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        {/* Single persistent 3D Earth shared by loading screen, hero, flights, and routes */}
        <div className="persistent-globe-layer" aria-hidden={routeKey !== 'home'}>
          <Globe3D
            markers={markers}
            config={GLOBE_CONFIG}
            stageRef={globeStateRef}
            onMarkerClick={handleMarkerClick}
            onReady={handleGlobeReady}
            interactive={false}
          />
        </div>

        {/* Route-tuned legibility scrim over the shared 3D Earth */}
        <div className={`persistent-globe-scrim is-${routeKey}`} aria-hidden="true" />

        {/* Updated seamless 3D Earth preloader (only full-screen loading screen) */}
        <OrbitalPreloader
          isReady={globeReady}
          onRevealComplete={handleRevealComplete}
        />

        <div className={`app-chrome-header ${introComplete ? 'is-visible' : 'is-pending'}`}>
          <Headers />
        </div>

        <main
          id="main-content"
          tabIndex={-1}
          ref={mainRef}
          className={`app-main ${introComplete ? 'is-visible' : 'is-pending'}`}
          key={pathname}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>

        {/* Minimal cinematic orbital flight destination card */}
        <OrbitalFlightHUD
          target={activeFlightChapter}
          index={flightIndex >= 0 ? flightIndex : 0}
          total={FEATURED_CHAPTERS.length}
          onPrev={handlePrevFlight}
          onNext={handleNextFlight}
          onClose={exitFlight}
        />

        <div className={`app-chrome-footer ${introComplete ? 'is-visible' : 'is-pending'}`}>
          <Footers />
        </div>
      </div>
    </GlobeStageContext.Provider>
  );
});

export default AppLayout;