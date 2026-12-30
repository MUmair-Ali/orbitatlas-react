import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import Headers from '../UI/Headers';
import Footers from '../UI/Footers';
import OrbitalPreloader from '../UI/OrbitalPreloader';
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
    autoRotateSpeed: 0.34,
    showMarkers: true,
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
    autoRotateSpeed: 0.24,
    showMarkers: false,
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

const GLOBE_CONFIG = {
  radius: 2,
  showAtmosphere: true,
  atmosphereColor: '#4da6ff',
  atmosphereIntensity: 0.82,
  atmosphereBlur: 2.2,
  bumpScale: 1.85,
  autoRotateSpeed: 0.34,
  ambientIntensity: 0.56,
  pointLightIntensity: 1.95,
  backgroundColor: null,
};

const DEFAULT_MARKERS = FEATURED_CHAPTERS.map((chapter) => ({
  lat: chapter.lat,
  lng: chapter.lng,
  label: chapter.countryName,
  sublabel: chapter.capital,
  code: chapter.indexLabel,
}));

const AppLayout = memo(() => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef(null);
  const prevPathnameRef = useRef(pathname);
  const pulseTimerRef = useRef(null);

  const [globeReady, setGlobeReady] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [markers, setMarkers] = useState(DEFAULT_MARKERS);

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
    autoRotateSpeed: 0.52,
    showMarkers: false,
  });

  const handleGlobeReady = useCallback(() => {
    setGlobeReady(true);
  }, []);

  // Safety timeout so intro never stalls on software WebGL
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
      // Subtle orbital pull-back pulse before settling into the next route pose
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

  const handleMarkerClick = useCallback(
    (marker) => {
      if (marker?.label) {
        navigate(`/country/${encodeURIComponent(marker.label)}`);
      }
    },
    [navigate],
  );

  // Coordinate seamless Earth glide & masked content transition strictly on route changes
  useEffect(() => {
    if (prevPathnameRef.current === pathname) return;
    prevPathnameRef.current = pathname;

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
  }, [pathname, introComplete, applyRoutePose]);

  const contextValue = useMemo(
    () => ({
      globeStateRef,
      setGlobePose,
      markers,
      setMarkers,
      globeReady,
      introComplete,
    }),
    [setGlobePose, markers, globeReady, introComplete],
  );

  const routeKey = getRouteKey(pathname);

  return (
    <GlobeStageContext.Provider value={contextValue}>
      <div className="app-shell" data-route={routeKey} data-intro={introComplete ? 'done' : 'active'}>
        {/* Single persistent 3D Earth shared by loading screen, hero, and every route */}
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

        {/* Transparent minimal preloader floating cleanly over the spinning 3D Earth */}
        <OrbitalPreloader
          isReady={globeReady}
          onRevealComplete={handleRevealComplete}
        />

        <div className={`app-chrome ${introComplete ? 'is-visible' : 'is-pending'}`}>
          <Headers />
        </div>

        <main
          ref={mainRef}
          className={`app-main ${introComplete ? 'is-visible' : 'is-pending'}`}
          key={pathname}
        >
          <Outlet />
        </main>

        <div className={`app-chrome ${introComplete ? 'is-visible' : 'is-pending'}`}>
          <Footers />
        </div>
      </div>
    </GlobeStageContext.Provider>
  );
});

export default AppLayout;