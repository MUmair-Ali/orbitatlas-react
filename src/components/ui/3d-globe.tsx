"use client";
import React, {
  useRef,
  useMemo,
  useState,
  useCallback,
  useEffect,
  Suspense,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { createEarthTextures } from "@/components/three/earthTextures";
import "./3d-globe.css";

// ============================================================================
// Types
// ============================================================================

export interface GlobeMarker {
  lat: number;
  lng: number;
  src?: string;
  label?: string;
  sublabel?: string;
  code?: string;
  size?: number;
}

export interface GlobeStageTarget {
  x?: number;
  y?: number;
  mobileX?: number;
  mobileY?: number;
  scale?: number;
  camZ?: number;
  focusLat?: number;
  focusLng?: number;
  activeCountry?: string | null;
  autoRotateSpeed?: number;
  opacity?: number;
  showMarkers?: boolean;
}

export interface Globe3DConfig {
  /** Globe radius */
  radius?: number;
  /** Globe base color (used as fallback or tint) */
  globeColor?: string;
  /** URL to the Earth texture map */
  textureUrl?: string;
  /** URL to the bump/elevation map for terrain */
  bumpMapUrl?: string;
  /** Whether to show atmosphere glow */
  showAtmosphere?: boolean;
  /** Atmosphere color */
  atmosphereColor?: string;
  /** Atmosphere intensity */
  atmosphereIntensity?: number;
  /** Atmosphere blur/softness (higher = more diffuse, default 2.5) */
  atmosphereBlur?: number;
  /** Terrain bump scale (0 = flat, higher = more pronounced) */
  bumpScale?: number;
  /** Auto rotate speed (0 = disabled) */
  autoRotateSpeed?: number;
  /** Enable zoom */
  enableZoom?: boolean;
  /** Enable pan */
  enablePan?: boolean;
  /** Enable manual orbit drag */
  enableRotate?: boolean;
  /** Min zoom distance */
  minDistance?: number;
  /** Max zoom distance */
  maxDistance?: number;
  /** Initial rotation */
  initialRotation?: { x: number; y: number };
  /** Marker default size */
  markerSize?: number;
  /** Show wireframe overlay */
  showWireframe?: boolean;
  /** Wireframe color */
  wireframeColor?: string;
  /** Ambient light intensity */
  ambientIntensity?: number;
  /** Point light intensity */
  pointLightIntensity?: number;
  /** Background color (null for transparent) */
  backgroundColor?: string | null;
}

interface Globe3DProps {
  /** Array of markers to display on the globe */
  markers?: GlobeMarker[];
  /** Globe configuration */
  config?: Globe3DConfig;
  /** Optional mutable stage ref for smooth scroll/route/preloader choreography */
  stageRef?: React.MutableRefObject<GlobeStageTarget>;
  /** Additional CSS classes */
  className?: string;
  /** Callback when a marker is clicked */
  onMarkerClick?: (marker: GlobeMarker) => void;
  /** Callback when a marker is hovered */
  onMarkerHover?: (marker: GlobeMarker | null) => void;
  /** Callback fired once the initial 3D Earth frame renders */
  onReady?: () => void;
  /** Whether pointer interactions are active on canvas */
  interactive?: boolean;
}

// ============================================================================
// Constants - Earth Texture URLs (NASA Blue Marble via 21st.dev component)
// ============================================================================

const DEFAULT_EARTH_TEXTURE =
  "https://cdn.21st.dev/assets/localized/228deba2e4b600146bdcb6cfa359b8ead6aacc2b1c13550a29cd82824cfa1c01.jpg";
const DEFAULT_BUMP_TEXTURE =
  "https://cdn.21st.dev/assets/localized/839b12da2e4dd346b256cebae72e10c479a102c8980a22084c41275e4b9a0e12.png";

// Module-level reusable math helpers (zero GC inside useFrame)
const _worldPos = new THREE.Vector3();
const _markerDir = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _centerVec = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _targetEuler = new THREE.Euler(0, 0, 0, "XYZ");
const _dummy = new THREE.Object3D();
const _starColor = new THREE.Color();

// ============================================================================
// Utility Functions
// ============================================================================

export function latLngToVector3(
  lat: number,
  lng: number,
  radius: number,
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

function shortestAngleDelta(current: number, target: number) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

// ============================================================================
// Resilient NASA Blue Marble Texture Hook
// Starts immediately with real Natural Earth local canvas textures (zero flash)
// and seamlessly upgrades to the NASA Blue Marble CDN textures when available.
// ============================================================================

function useResilientEarthMaps(textureUrl: string, bumpMapUrl: string) {
  const localMaps = useMemo(() => {
    const generated = createEarthTextures({ highRes: true });
    const albedo = new THREE.CanvasTexture(generated.albedoCanvas);
    albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = 8;

    const bump = new THREE.CanvasTexture(generated.bumpCanvas);
    bump.anisotropy = 4;

    const clouds = new THREE.CanvasTexture(generated.cloudCanvas);
    clouds.colorSpace = THREE.SRGBColorSpace;

    return { albedo, bump, clouds };
  }, []);

  const [colorMap, setColorMap] = useState<THREE.Texture>(localMaps.albedo);
  const [bumpMap, setBumpMap] = useState<THREE.Texture>(localMaps.bump);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    let loadedColor: THREE.Texture | null = null;
    let loadedBump: THREE.Texture | null = null;

    loader.load(
      textureUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 12;
        tex.needsUpdate = true;
        loadedColor = tex;
        setColorMap(tex);
      },
      undefined,
      () => {
        // Silently stay on bundled Natural Earth Blue Marble texture
      },
    );

    loader.load(
      bumpMapUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        loadedBump = tex;
        setBumpMap(tex);
      },
      undefined,
      () => {
        // Silently stay on bundled bump texture
      },
    );

    return () => {
      active = false;
      loadedColor?.dispose();
      loadedBump?.dispose();
    };
  }, [textureUrl, bumpMapUrl]);

  useEffect(() => {
    return () => {
      localMaps.albedo.dispose();
      localMaps.bump.dispose();
      localMaps.clouds.dispose();
    };
  }, [localMaps]);

  return { colorMap, bumpMap, cloudMap: localMaps.clouds };
}

// ============================================================================
// Starfield Component (Instanced natural deep-space starfield)
// ============================================================================

function Starfield() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 900;

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const r = 16 + Math.random() * 26;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      _dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta),
      );
      _dummy.scale.setScalar(0.35 + Math.random() * 1.4);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      if (i % 6 === 0) _starColor.setHex(0xb3d9ff);
      else if (i % 10 === 0) _starColor.setHex(0xffe4c4);
      else _starColor.setHex(0xf4f7ff);
      mesh.setColorAt(i, _starColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y -= Math.min(delta, 0.05) * 0.008;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.022, 5, 5]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
    </instancedMesh>
  );
}

// ============================================================================
// Marker Component (rotation inherited from parent globe group)
// ============================================================================

interface MarkerProps {
  marker: GlobeMarker;
  radius: number;
  isActive: boolean;
  onClick?: (marker: GlobeMarker) => void;
  onHover?: (marker: GlobeMarker | null) => void;
}

function Marker({ marker, radius, isActive, onClick, onHover }: MarkerProps) {
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);
  const visibleRef = useRef(true);
  const pinRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const surfacePosition = useMemo(
    () => latLngToVector3(marker.lat, marker.lng, radius * 1.002),
    [marker.lat, marker.lng, radius],
  );

  const topPosition = useMemo(
    () => latLngToVector3(marker.lat, marker.lng, radius * (isActive ? 1.24 : 1.17)),
    [marker.lat, marker.lng, radius, isActive],
  );

  const lineHeight = topPosition.distanceTo(surfacePosition);

  const { lineCenter, lineQuaternion } = useMemo(() => {
    const center = surfacePosition.clone().lerp(topPosition, 0.5);
    const direction = topPosition.clone().sub(surfacePosition).normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction,
    );
    return { lineCenter: center, lineQuaternion: quaternion };
  }, [surfacePosition, topPosition]);

  useFrame(() => {
    if (!pinRef.current) return;
    pinRef.current.getWorldPosition(_worldPos);
    if (pinRef.current.parent) {
      pinRef.current.parent.getWorldPosition(_centerVec);
    } else {
      _centerVec.set(0, 0, 0);
    }
    _markerDir.copy(_worldPos).sub(_centerVec).normalize();
    _camDir.copy(camera.position).sub(_centerVec).normalize();
    const dot = _markerDir.dot(_camDir);
    const nextVis = dot > 0.16;
    if (nextVis !== visibleRef.current) {
      visibleRef.current = nextVis;
      setVisible(nextVis);
    }
  });

  const handlePointerEnter = useCallback(() => {
    setHovered(true);
    onHover?.(marker);
  }, [marker, onHover]);

  const handlePointerLeave = useCallback(() => {
    setHovered(false);
    onHover?.(null);
  }, [onHover]);

  const handleClick = useCallback(() => {
    onClick?.(marker);
  }, [marker, onClick]);

  const highlighted = hovered || isActive;

  return (
    <group visible={visible}>
      {/* Pin stem */}
      <mesh position={lineCenter} quaternion={lineQuaternion}>
        <cylinderGeometry args={[0.004, 0.004, lineHeight, 8]} />
        <meshBasicMaterial
          color={highlighted ? "#54c7ff" : "#94a3b8"}
          transparent
          opacity={highlighted ? 0.95 : 0.52}
        />
      </mesh>

      {/* Surface pin cone */}
      <mesh position={surfacePosition} quaternion={lineQuaternion}>
        <coneGeometry args={[highlighted ? 0.022 : 0.015, 0.048, 8]} />
        <meshBasicMaterial color={highlighted ? "#54c7ff" : "#0060fe"} />
      </mesh>

      {/* Interactive pin cap / badge */}
      <group ref={pinRef} position={topPosition}>
        <Html
          center
          style={{
            pointerEvents: visible ? "auto" : "none",
            opacity: visible ? 1 : 0,
            transition: "opacity 0.2s ease-out",
          }}
        >
          <button
            type="button"
            className={cn(
              "globe-marker-btn",
              highlighted && "is-highlighted",
            )}
            onMouseEnter={handlePointerEnter}
            onMouseLeave={handlePointerLeave}
            onClick={handleClick}
            aria-label={marker.label ? `Inspect ${marker.label}` : "Inspect marker"}
          >
            {marker.src ? (
              <img
                src={marker.src}
                alt={marker.label || "Marker"}
                className="globe-marker-img"
                draggable={false}
              />
            ) : (
              <span className="globe-marker-dot" />
            )}
            {(highlighted || marker.label) && (
              <span className="globe-marker-label">
                {marker.label}
              </span>
            )}
          </button>
        </Html>
      </group>
    </group>
  );
}

// ============================================================================
// Atmosphere Component
// ============================================================================

interface AtmosphereProps {
  radius: number;
  color: string;
  intensity: number;
  blur: number;
}

function Atmosphere({ radius, color, intensity, blur }: AtmosphereProps) {
  const fresnelPower = Math.max(1.2, 5.2 - blur);
  const clampedIntensity = Math.min(intensity, 1.35);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        atmosphereColor: { value: new THREE.Color(color) },
        intensity: { value: clampedIntensity },
        fresnelPower: { value: fresnelPower },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 atmosphereColor;
        uniform float intensity;
        uniform float fresnelPower;
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          float rim = pow(1.0 - max(dot(vNormal, normalize(-vPosition)), 0.0), fresnelPower);
          gl_FragColor = vec4(atmosphereColor * 1.15, rim * intensity);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
  }, [color, clampedIntensity, fresnelPower]);

  useEffect(() => {
    return () => atmosphereMaterial.dispose();
  }, [atmosphereMaterial]);

  return (
    <mesh scale={[1.14, 1.14, 1.14]}>
      <sphereGeometry args={[radius, 64, 42]} />
      <primitive object={atmosphereMaterial} attach="material" />
    </mesh>
  );
}

// ============================================================================
// Inner Rotating Globe + Stage Choreography
// ============================================================================

interface GlobeAssemblyProps {
  config: Required<Globe3DConfig>;
  markers: GlobeMarker[];
  stageRef?: React.MutableRefObject<GlobeStageTarget>;
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
  onReady?: () => void;
}

function GlobeAssembly({
  config,
  markers,
  stageRef,
  onMarkerClick,
  onMarkerHover,
  onReady,
}: GlobeAssemblyProps) {
  const stageGroupRef = useRef<THREE.Group>(null);
  const spinGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const readySentRef = useRef(false);
  const { camera } = useThree();

  const { colorMap, bumpMap, cloudMap } = useResilientEarthMaps(
    config.textureUrl,
    config.bumpMapUrl,
  );

  const cur = useRef({
    x: stageRef?.current?.x ?? 0,
    y: stageRef?.current?.y ?? 0,
    scale: stageRef?.current?.scale ?? 1,
    camZ: stageRef?.current?.camZ ?? config.radius * 3.15,
    rotY: -1.45,
    rotX: 0.25,
    driftY: -1.45,
    pointerX: 0,
    pointerY: 0,
  });

  const pointerTarget = useRef({ x: 0, y: 0 });
  const [activeCountry, setActiveCountry] = useState<string | null>(null);
  const activeCountryRef = useRef<string | null>(null);
  const [markersVisible, setMarkersVisible] = useState<boolean>(
    stageRef?.current?.showMarkers ?? true,
  );
  const markersVisibleRef = useRef<boolean>(
    stageRef?.current?.showMarkers ?? true,
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerTarget.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const geometry = useMemo(
    () => new THREE.SphereGeometry(config.radius, 64, 48),
    [config.radius],
  );
  const cloudGeometry = useMemo(
    () => new THREE.SphereGeometry(config.radius * 1.016, 48, 36),
    [config.radius],
  );
  const wireframeGeometry = useMemo(
    () => new THREE.SphereGeometry(config.radius * 1.003, 32, 16),
    [config.radius],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      cloudGeometry.dispose();
      wireframeGeometry.dispose();
    };
  }, [geometry, cloudGeometry, wireframeGeometry]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.06);
    const s = stageRef?.current;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

    // Sync active marker name & marker visibility only on change
    const nextActive = s?.activeCountry ?? null;
    if (nextActive !== activeCountryRef.current) {
      activeCountryRef.current = nextActive;
      setActiveCountry(nextActive);
    }

    const nextShowMarkers = s?.showMarkers ?? true;
    if (nextShowMarkers !== markersVisibleRef.current) {
      markersVisibleRef.current = nextShowMarkers;
      setMarkersVisible(nextShowMarkers);
    }

    const tx = s ? (isMobile ? (s.mobileX ?? 0) : (s.x ?? 0)) : 0;
    const ty = s ? (isMobile ? (s.mobileY ?? -0.45) : (s.y ?? 0)) : 0;
    const ts = (s?.scale ?? 1) * (isMobile ? 0.72 : 1);
    const tz = (s?.camZ ?? config.radius * 3.15) + (isMobile ? 1.4 : 0);

    cur.current.pointerX = THREE.MathUtils.damp(
      cur.current.pointerX,
      pointerTarget.current.x,
      2.6,
      dt,
    );
    cur.current.pointerY = THREE.MathUtils.damp(
      cur.current.pointerY,
      pointerTarget.current.y,
      2.6,
      dt,
    );

    cur.current.x = THREE.MathUtils.damp(
      cur.current.x,
      tx + cur.current.pointerX * 0.14,
      3.4,
      dt,
    );
    cur.current.y = THREE.MathUtils.damp(
      cur.current.y,
      ty - cur.current.pointerY * 0.09,
      3.4,
      dt,
    );
    cur.current.scale = THREE.MathUtils.damp(cur.current.scale, ts, 3.4, dt);
    cur.current.camZ = THREE.MathUtils.damp(cur.current.camZ, tz, 3.2, dt);

    if (stageGroupRef.current) {
      stageGroupRef.current.position.set(cur.current.x, cur.current.y, 0);
      stageGroupRef.current.scale.setScalar(cur.current.scale);
    }

    if (s) {
      camera.position.z = cur.current.camZ;
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        cur.current.pointerY * 0.12,
        2.4,
        dt,
      );
      camera.lookAt(cur.current.x * 0.15, cur.current.y * 0.1, 0);
    }

    // Focus rotation toward active country coordinates or gentle auto-orbit
    if (s && s.focusLat !== undefined && s.focusLng !== undefined && s.activeCountry) {
      const targetRotY = -((s.focusLng + 90) * (Math.PI / 180));
      const targetRotX = s.focusLat * (Math.PI / 180) * 0.7;
      cur.current.rotY += shortestAngleDelta(cur.current.rotY, targetRotY) * (1 - Math.exp(-3.1 * dt));
      cur.current.rotX = THREE.MathUtils.damp(cur.current.rotX, targetRotX, 3.1, dt);
    } else {
      const speed = s?.autoRotateSpeed ?? config.autoRotateSpeed;
      cur.current.driftY += dt * speed * 0.28;
      cur.current.rotY = THREE.MathUtils.damp(cur.current.rotY, cur.current.driftY, 2.5, dt);
      cur.current.rotX = THREE.MathUtils.damp(
        cur.current.rotX,
        0.24 + cur.current.pointerY * 0.08,
        2.5,
        dt,
      );
    }

    if (spinGroupRef.current) {
      _targetEuler.set(cur.current.rotX, cur.current.rotY, 0, "XYZ");
      _targetQuat.setFromEuler(_targetEuler);
      spinGroupRef.current.quaternion.slerp(_targetQuat, 1 - Math.exp(-6.0 * dt));
    }

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.025;
    }

    if (!readySentRef.current) {
      readySentRef.current = true;
      onReady?.();
    }
  });

  return (
    <group ref={stageGroupRef}>
      {/* Tilted Earth Sphere + Markers */}
      <group ref={spinGroupRef}>
        <mesh geometry={geometry}>
          <meshStandardMaterial
            map={colorMap}
            bumpMap={bumpMap}
            bumpScale={config.bumpScale * 0.045}
            roughness={0.76}
            metalness={0.04}
          />
        </mesh>

        {/* Drifting atmospheric cloud shell */}
        <mesh ref={cloudsRef} geometry={cloudGeometry}>
          <meshStandardMaterial
            map={cloudMap}
            transparent
            opacity={0.46}
            depthWrite={false}
            roughness={0.9}
            metalness={0}
          />
        </mesh>

        {/* Subtle optional wireframe overlay */}
        {config.showWireframe && (
          <mesh geometry={wireframeGeometry}>
            <meshBasicMaterial
              color={config.wireframeColor}
              wireframe
              transparent
              opacity={0.07}
            />
          </mesh>
        )}

        {/* Interactive country/location markers */}
        {markersVisible &&
          markers.map((marker, index) => (
            <Marker
              key={`marker-${index}-${marker.label || marker.lat}-${marker.lng}`}
              marker={marker}
              radius={config.radius}
              isActive={activeCountry === marker.label}
              onClick={onMarkerClick}
              onHover={onMarkerHover}
            />
          ))}
      </group>

      {/* Delicate orbital ring */}
      <mesh rotation={[Math.PI / 2 - 0.22, 0, 0]}>
        <torusGeometry args={[config.radius * 1.32, 0.0045, 8, 128]} />
        <meshBasicMaterial color="#54c7ff" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Atmosphere Fresnel glow */}
      {config.showAtmosphere && (
        <Atmosphere
          radius={config.radius}
          color={config.atmosphereColor}
          intensity={config.atmosphereIntensity}
          blur={config.atmosphereBlur}
        />
      )}
    </group>
  );
}

// ============================================================================
// Scene Component
// ============================================================================

interface SceneProps {
  markers: GlobeMarker[];
  config: Required<Globe3DConfig>;
  stageRef?: React.MutableRefObject<GlobeStageTarget>;
  onMarkerClick?: (marker: GlobeMarker) => void;
  onMarkerHover?: (marker: GlobeMarker | null) => void;
  onReady?: () => void;
  interactive: boolean;
}

function Scene({
  markers,
  config,
  stageRef,
  onMarkerClick,
  onMarkerHover,
  onReady,
  interactive,
}: SceneProps) {
  return (
    <>
      <ambientLight intensity={config.ambientIntensity} color="#d9e8ff" />
      <directionalLight
        position={[config.radius * 5.2, config.radius * 2.2, config.radius * 4.5]}
        intensity={config.pointLightIntensity}
        color="#fff6eb"
      />
      <directionalLight
        position={[-config.radius * 4, config.radius * 1.2, -config.radius * 2.5]}
        intensity={config.pointLightIntensity * 0.42}
        color="#54c7ff"
      />

      <Starfield />

      <GlobeAssembly
        config={config}
        markers={markers}
        stageRef={stageRef}
        onMarkerClick={onMarkerClick}
        onMarkerHover={onMarkerHover}
        onReady={onReady}
      />

      {!stageRef && interactive && (
        <OrbitControls
          makeDefault
          enablePan={config.enablePan}
          enableZoom={config.enableZoom}
          enableRotate={config.enableRotate}
          minDistance={config.minDistance}
          maxDistance={config.maxDistance}
          rotateSpeed={0.42}
          autoRotate={false}
          enableDamping
          dampingFactor={0.08}
        />
      )}
    </>
  );
}

// ============================================================================
// Loading Fallback (minimal silent placeholder — outer Earth stage handles intro)
// ============================================================================

function LoadingFallback() {
  return null;
}

// ============================================================================
// Main Globe3D Component
// ============================================================================

const defaultConfig: Required<Globe3DConfig> = {
  radius: 2,
  globeColor: "#1a1a2e",
  textureUrl: DEFAULT_EARTH_TEXTURE,
  bumpMapUrl: DEFAULT_BUMP_TEXTURE,
  showAtmosphere: true,
  atmosphereColor: "#4da6ff",
  atmosphereIntensity: 0.72,
  atmosphereBlur: 2.3,
  bumpScale: 1.6,
  autoRotateSpeed: 0.3,
  enableZoom: false,
  enablePan: false,
  enableRotate: true,
  minDistance: 5,
  maxDistance: 15,
  initialRotation: { x: 0, y: 0 },
  markerSize: 0.06,
  showWireframe: false,
  wireframeColor: "#4a9eff",
  ambientIntensity: 0.55,
  pointLightIntensity: 1.85,
  backgroundColor: null,
};

export function Globe3D({
  markers = [],
  config = {},
  stageRef,
  className,
  onMarkerClick,
  onMarkerHover,
  onReady,
  interactive = true,
}: Globe3DProps) {
  const mergedConfig = useMemo(
    () => ({ ...defaultConfig, ...config }),
    [config],
  );
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    try {
      const test = document.createElement("canvas");
      const ok = !!(
        window.WebGLRenderingContext &&
        (test.getContext("webgl2") || test.getContext("webgl"))
      );
      if (!ok) {
        setWebglFailed(true);
        onReady?.();
      }
    } catch {
      setWebglFailed(true);
      onReady?.();
    }
  }, [onReady]);

  if (webglFailed) {
    return (
      <div className={cn("globe3d-container globe3d-fallback", className)}>
        <img
          src="/banner.png"
          alt="OrbitAtlas Earth"
          className="globe3d-fallback-img"
        />
      </div>
    );
  }

  return (
    <div className={cn("globe3d-container", className)}>
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        dpr={[1, 2]}
        camera={{
          fov: 40,
          near: 0.1,
          far: 120,
          position: [0, 0, mergedConfig.radius * 3.15],
        }}
        style={{
          background: mergedConfig.backgroundColor || "transparent",
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.12;
        }}
      >
        <Suspense fallback={<LoadingFallback />}>
          <Scene
            markers={markers}
            config={mergedConfig}
            stageRef={stageRef}
            onMarkerClick={onMarkerClick}
            onMarkerHover={onMarkerHover}
            onReady={onReady}
            interactive={interactive}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default Globe3D;
