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

export interface GlobeFlightTarget {
  id: number;
  lat: number;
  lng: number;
  label?: string | null;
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
  flight?: GlobeFlightTarget | null;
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
  /** Whether to show dynamic atmospheric scattering & terminator glow */
  showAtmosphere?: boolean;
  /** Daylight Rayleigh scattering color */
  atmosphereColor?: string;
  /** Sunrise/sunset terminator color */
  terminatorColor?: string;
  /** Atmosphere intensity */
  atmosphereIntensity?: number;
  /** Atmosphere blur/softness */
  atmosphereBlur?: number;
  /** Terrain bump scale */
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
  /** Optional mutable stage ref for smooth scroll/route/preloader/flight choreography */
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
const _sunDir = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _startQuat = new THREE.Quaternion();
const _flightQuat = new THREE.Quaternion();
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

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ============================================================================
// Resilient NASA Blue Marble Texture Hook
// Starts immediately with real Natural Earth local canvas textures (zero flash)
// and seamlessly upgrades to the NASA Blue Marble CDN textures when available.
// Also provides night-side city lights & cloud cover maps.
// ============================================================================

function detectLowPowerDevice(): boolean {
  if (typeof window === "undefined") return false;
  const smallScreen = window.innerWidth < 768;
  const lowCores =
    typeof navigator !== "undefined" &&
    typeof navigator.hardwareConcurrency === "number" &&
    navigator.hardwareConcurrency <= 4;
  return smallScreen || lowCores;
}

function useResilientEarthMaps(textureUrl: string, bumpMapUrl: string) {
  const localMaps = useMemo(() => {
    const isLowPower = detectLowPowerDevice();
    const generated = createEarthTextures({ highRes: !isLowPower });
    const albedo = new THREE.CanvasTexture(generated.albedoCanvas);
    albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = isLowPower ? 2 : 8;

    const bump = new THREE.CanvasTexture(generated.bumpCanvas);
    bump.anisotropy = isLowPower ? 1 : 4;

    const clouds = new THREE.CanvasTexture(generated.cloudCanvas);
    clouds.colorSpace = THREE.SRGBColorSpace;

    const nightLights = new THREE.CanvasTexture(generated.emissiveCanvas);
    nightLights.colorSpace = THREE.SRGBColorSpace;

    return { albedo, bump, clouds, nightLights };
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
      localMaps.nightLights.dispose();
    };
  }, [localMaps]);

  return {
    colorMap,
    bumpMap,
    cloudMap: localMaps.clouds,
    nightMap: localMaps.nightLights,
  };
}

// ============================================================================
// Starfield Component (Natural deep-space instanced starfield)
// ============================================================================

function Starfield() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = useMemo(() => (detectLowPowerDevice() ? 360 : 720), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 26;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      _dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta),
      );
      _dummy.scale.setScalar(0.32 + Math.random() * 1.28);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      if (i % 6 === 0) _starColor.setHex(0xd7e7ff);
      else if (i % 10 === 0) _starColor.setHex(0xffe6cc);
      else _starColor.setHex(0xf4f7ff);
      mesh.setColorAt(i, _starColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [count]);

  useFrame((_, delta) => {
    if (typeof document !== "undefined" && document.hidden) return;
    if (meshRef.current) {
      meshRef.current.rotation.y -= Math.min(delta, 0.05) * 0.006;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.02, 4, 4]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.72} />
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
    () => latLngToVector3(marker.lat, marker.lng, radius * (isActive ? 1.24 : 1.15)),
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

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onClick?.(marker);
    },
    [marker, onClick],
  );

  const highlighted = hovered || isActive;

  return (
    <group visible={visible}>
      {/* Delicate pin stem */}
      <mesh position={lineCenter} quaternion={lineQuaternion}>
        <cylinderGeometry args={[0.0038, 0.0038, lineHeight, 8]} />
        <meshBasicMaterial
          color={highlighted ? "#ffba75" : "#cbd5e1"}
          transparent
          opacity={highlighted ? 0.96 : 0.48}
        />
      </mesh>

      {/* Surface pin anchor */}
      <mesh position={surfacePosition} quaternion={lineQuaternion}>
        <coneGeometry args={[highlighted ? 0.022 : 0.013, 0.044, 8]} />
        <meshBasicMaterial color={highlighted ? "#ffad66" : "#f8fafc"} />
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
            aria-label={marker.label ? `Fly to ${marker.label}` : "Fly to marker"}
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
            {marker.label && (
              <span className="globe-marker-label">{marker.label}</span>
            )}
          </button>
        </Html>
      </group>
    </group>
  );
}

// ============================================================================
// Dynamic Atmospheric Scattering + Sunrise/Sunset Terminator Shaders
// Replaces any hard blue outline with physically-inspired soft Rayleigh haze,
// golden-amber dawn/dusk terminator glow, and twilight fading into space.
// ============================================================================

interface DynamicAtmosphereProps {
  radius: number;
  sunDirRef: React.MutableRefObject<THREE.Vector3>;
  dayColor: string;
  terminatorColor: string;
  intensity: number;
}

function DynamicAtmosphere({
  radius,
  sunDirRef,
  dayColor,
  terminatorColor,
  intensity,
}: DynamicAtmosphereProps) {
  // Subtle surface Rayleigh & warm sunrise/sunset terminator glow shell
  const surfaceMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDirRef.current.clone() },
        uDayColor: { value: new THREE.Color(dayColor) },
        uSunsetColor: { value: new THREE.Color(terminatorColor) },
        uDeepSunset: { value: new THREE.Color("#e85d38") },
        uIntensity: { value: Math.min(intensity, 1.0) },
      },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPosition.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uDayColor;
        uniform vec3 uSunsetColor;
        uniform vec3 uDeepSunset;
        uniform float uIntensity;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          float ndotl = dot(N, L);
          float ndotv = clamp(dot(N, V), 0.0, 1.0);

          // Grazing limb factor — kept very gentle so no harsh outline ring forms
          float fresnel = pow(1.0 - ndotv, 4.2);

          // Narrow atmospheric band centered right along the day/night terminator
          float terminatorBand = exp(-pow((ndotl - 0.02) / 0.22, 2.0));
          float sunsetEdge = exp(-pow((ndotl + 0.08) / 0.14, 2.0));

          // Daylight Rayleigh forward haze only on the sunlit face
          float dayMask = smoothstep(-0.08, 0.55, ndotl);
          vec3 dayScatter = uDayColor * (fresnel * 0.42 * dayMask);

          // Warm golden-amber sunrise/sunset glow sweeping over clouds & terrain
          vec3 warmGlow = mix(uDeepSunset, uSunsetColor, smoothstep(-0.18, 0.12, ndotl));
          vec3 terminatorScatter = warmGlow * (terminatorBand * (0.28 + fresnel * 0.65) + sunsetEdge * 0.14);

          vec3 col = (dayScatter + terminatorScatter) * uIntensity;
          float alpha = clamp(length(col) * 0.85, 0.0, 0.72);

          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    });
  }, [sunDirRef, dayColor, terminatorColor, intensity]);

  // Tight natural BackSide limb halo — lit only by the sun & warm terminator
  const limbMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: sunDirRef.current.clone() },
        uDayColor: { value: new THREE.Color("#9ecbff") },
        uSunsetColor: { value: new THREE.Color(terminatorColor) },
        uIntensity: { value: Math.min(intensity, 0.95) },
      },
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPosition.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform vec3 uDayColor;
        uniform vec3 uSunsetColor;
        uniform float uIntensity;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 L = normalize(uSunDir);

          float ndotl = dot(N, L);
          // BackSide sphere: edge approaches 0 at horizon, peak just outside Earth rim
          float rim = pow(clamp(0.62 - dot(N, -V), 0.0, 1.0), 4.6);

          // Suppress night-side halo completely so there is NO uniform blue outline
          float sunVisibility = smoothstep(-0.22, 0.42, ndotl);
          float terminatorMix = exp(-pow((ndotl - 0.0) / 0.24, 2.0));

          vec3 scatterColor = mix(uDayColor * 0.58, uSunsetColor * 1.15, terminatorMix * 0.88);
          vec3 col = scatterColor * rim * sunVisibility * (0.95 * uIntensity);
          float alpha = clamp(rim * sunVisibility * 0.72 * uIntensity, 0.0, 0.65);

          gl_FragColor = vec4(col, alpha);
        }
      `,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
  }, [sunDirRef, terminatorColor, intensity]);

  useFrame(() => {
    surfaceMaterial.uniforms.uSunDir.value.copy(sunDirRef.current);
    limbMaterial.uniforms.uSunDir.value.copy(sunDirRef.current);
  });

  useEffect(() => {
    return () => {
      surfaceMaterial.dispose();
      limbMaterial.dispose();
    };
  }, [surfaceMaterial, limbMaterial]);

  return (
    <>
      <mesh>
        <sphereGeometry args={[radius * 1.008, 64, 48]} />
        <primitive object={surfaceMaterial} attach="material" />
      </mesh>
      <mesh scale={[1.088, 1.088, 1.088]}>
        <sphereGeometry args={[radius, 64, 48]} />
        <primitive object={limbMaterial} attach="material" />
      </mesh>
    </>
  );
}

// ============================================================================
// Night-Side City Lights Shader (fades cleanly across the terminator)
// ============================================================================

interface NightLightsLayerProps {
  radius: number;
  nightMap: THREE.Texture;
  sunDirRef: React.MutableRefObject<THREE.Vector3>;
}

function NightLightsLayer({ radius, nightMap, sunDirRef }: NightLightsLayerProps) {
  const mat = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uNightMap: { value: nightMap },
        uSunDir: { value: sunDirRef.current.clone() },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uNightMap;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec3 N = normalize(vWorldNormal);
          float ndotl = dot(N, normalize(uSunDir));
          // Fade golden city lights in gently past twilight
          float nightMask = smoothstep(0.08, -0.22, ndotl);
          vec3 lights = texture2D(uNightMap, vUv).rgb * nightMask * 1.15;
          gl_FragColor = vec4(lights, nightMask * 0.92);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }, [nightMap, sunDirRef]);

  useFrame(() => {
    mat.uniforms.uSunDir.value.copy(sunDirRef.current);
  });

  useEffect(() => {
    return () => mat.dispose();
  }, [mat]);

  return (
    <mesh>
      <sphereGeometry args={[radius * 1.003, 64, 48]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

// ============================================================================
// Inner Rotating Globe + Curved Orbital Flight Engine + Stage Choreography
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
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const readySentRef = useRef(false);
  const { camera } = useThree();

  const sunDirRef = useRef(new THREE.Vector3(0.76, 0.24, 0.56).normalize());
  const sunAngleRef = useRef(0.64);

  const { colorMap, bumpMap, cloudMap, nightMap } = useResilientEarthMaps(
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
    rollZ: 0,
  });

  // Active cinematic orbital camera flight state
  const flightRef = useRef<{
    id: number;
    active: boolean;
    elapsed: number;
    duration: number;
    startQuat: THREE.Quaternion;
    endQuat: THREE.Quaternion;
    startCamZ: number;
    endCamZ: number;
    arcApex: number;
    endX: number;
    endY: number;
    targetRotX: number;
    targetRotY: number;
    bankSign: number;
  }>({
    id: -1,
    active: false,
    elapsed: 0,
    duration: 1.6,
    startQuat: new THREE.Quaternion(),
    endQuat: new THREE.Quaternion(),
    startCamZ: 6.5,
    endCamZ: 5.2,
    arcApex: 2.1,
    endX: 0.72,
    endY: 0.04,
    targetRotX: 0.2,
    targetRotY: -1.4,
    bankSign: 1,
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
    () => new THREE.SphereGeometry(config.radius * 1.015, 48, 36),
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
    if (typeof document !== "undefined" && document.hidden) return;
    const dt = Math.min(rawDelta, 0.055);
    const s = stageRef?.current;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 900;

    // Slowly sweep the solar terminator around Earth for dynamic dawn/dusk light
    sunAngleRef.current += dt * 0.028;
    _sunDir.set(
      Math.cos(sunAngleRef.current),
      0.24 + Math.sin(sunAngleRef.current * 0.35) * 0.14,
      Math.sin(sunAngleRef.current) * 0.72 + 0.12,
    ).normalize();
    sunDirRef.current.copy(_sunDir);

    if (keyLightRef.current) {
      keyLightRef.current.position.set(
        _sunDir.x * config.radius * 6.5,
        _sunDir.y * config.radius * 6.5,
        _sunDir.z * config.radius * 6.5,
      );
    }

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

    // Check for new cinematic orbital camera flight command
    const flightCmd = s?.flight ?? null;
    if (flightCmd && flightCmd.id !== flightRef.current.id) {
      const f = flightRef.current;
      f.id = flightCmd.id;
      f.active = true;
      f.elapsed = 0;

      if (spinGroupRef.current) {
        f.startQuat.copy(spinGroupRef.current.quaternion);
      } else {
        _targetEuler.set(cur.current.rotX, cur.current.rotY, 0, "XYZ");
        f.startQuat.setFromEuler(_targetEuler);
      }

      const targetRotY = -((flightCmd.lng + 90) * (Math.PI / 180));
      const targetRotX = flightCmd.lat * (Math.PI / 180) * 0.76;
      f.targetRotX = targetRotX;
      f.targetRotY = targetRotY;

      _targetEuler.set(targetRotX, targetRotY, 0, "XYZ");
      f.endQuat.setFromEuler(_targetEuler);

      // Compute great-circle quaternion separation to scale flight duration & orbit arc height
      const angleRad = Math.min(Math.PI, f.startQuat.angleTo(f.endQuat));
      const distNorm = angleRad / Math.PI;
      f.duration = 1.25 + distNorm * 0.9;
      f.startCamZ = cur.current.camZ;
      f.endCamZ = isMobile ? 6.6 : 5.35;
      f.arcApex = Math.max(1.25, 1.45 + distNorm * 2.15);
      f.endX = isMobile ? 0 : 0.78;
      f.endY = isMobile ? 0.34 : 0.04;
      f.bankSign = shortestAngleDelta(cur.current.rotY, targetRotY) >= 0 ? 1 : -1;
    }

    // Pointer parallax dampening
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

    const f = flightRef.current;
    const tx = s ? (isMobile ? (s.mobileX ?? 0) : (s.x ?? 0)) : 0;
    const ty = s ? (isMobile ? (s.mobileY ?? -0.45) : (s.y ?? 0)) : 0;
    const ts = (s?.scale ?? 1) * (isMobile ? 0.72 : 1);
    const tz = (s?.camZ ?? config.radius * 3.15) + (isMobile ? 1.4 : 0);

    if (f.active && flightCmd) {
      f.elapsed += dt;
      const rawT = Math.min(1, f.elapsed / f.duration);
      const eased = easeInOutCubic(rawT);
      const arc = Math.sin(rawT * Math.PI); // 0 -> 1 -> 0 orbital sweep curve

      // Great-circle quaternion slerp across continents/oceans
      _flightQuat.copy(f.startQuat).slerp(f.endQuat, eased);
      if (spinGroupRef.current) {
        spinGroupRef.current.quaternion.copy(_flightQuat);
      }

      // Smoothly pull out to high-orbit apex and dive gently into target marker
      cur.current.camZ = THREE.MathUtils.lerp(f.startCamZ, f.endCamZ, eased) + arc * f.arcApex;
      cur.current.x = THREE.MathUtils.damp(cur.current.x, f.endX + cur.current.pointerX * 0.08, 3.8, dt);
      cur.current.y = THREE.MathUtils.damp(cur.current.y, f.endY - cur.current.pointerY * 0.05, 3.8, dt);
      cur.current.scale = THREE.MathUtils.damp(cur.current.scale, isMobile ? 0.86 : 1.12, 3.4, dt);
      cur.current.rollZ = arc * 0.055 * f.bankSign;

      if (rawT >= 1) {
        f.active = false;
        cur.current.rotX = f.targetRotX;
        cur.current.rotY = f.targetRotY;
        cur.current.driftY = f.targetRotY;
      }
    } else {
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
      cur.current.rollZ = THREE.MathUtils.damp(cur.current.rollZ, 0, 3.8, dt);

      // Focus rotation toward active country coordinates or gentle auto-orbit
      if (s && s.focusLat !== undefined && s.focusLng !== undefined && s.activeCountry) {
        const targetRotY = -((s.focusLng + 90) * (Math.PI / 180));
        const targetRotX = s.focusLat * (Math.PI / 180) * 0.72;
        cur.current.rotY += shortestAngleDelta(cur.current.rotY, targetRotY) * (1 - Math.exp(-3.1 * dt));
        cur.current.rotX = THREE.MathUtils.damp(cur.current.rotX, targetRotX, 3.1, dt);
        cur.current.driftY = cur.current.rotY;
      } else {
        const speed = s?.autoRotateSpeed ?? config.autoRotateSpeed;
        cur.current.driftY += dt * speed * 0.28;
        cur.current.rotY = THREE.MathUtils.damp(cur.current.rotY, cur.current.driftY, 2.5, dt);
        cur.current.rotX = THREE.MathUtils.damp(
          cur.current.rotX,
          0.22 + cur.current.pointerY * 0.08,
          2.5,
          dt,
        );
      }

      if (spinGroupRef.current) {
        _targetEuler.set(cur.current.rotX, cur.current.rotY, 0, "XYZ");
        _targetQuat.setFromEuler(_targetEuler);
        spinGroupRef.current.quaternion.slerp(_targetQuat, 1 - Math.exp(-6.0 * dt));
      }
    }

    if (stageGroupRef.current) {
      stageGroupRef.current.position.set(cur.current.x, cur.current.y, 0);
      stageGroupRef.current.scale.setScalar(cur.current.scale);
      stageGroupRef.current.rotation.z = cur.current.rollZ;
    }

    if (s) {
      camera.position.z = cur.current.camZ;
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        cur.current.pointerY * 0.1,
        2.4,
        dt,
      );
      camera.lookAt(cur.current.x * 0.16, cur.current.y * 0.12, 0);
    }

    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * 0.022;
    }

    if (!readySentRef.current) {
      readySentRef.current = true;
      onReady?.();
    }
  });

  return (
    <>
      {/* Solar key light synced dynamically with the atmospheric scattering terminator */}
      <directionalLight
        ref={keyLightRef}
        position={[config.radius * 5, config.radius * 1.6, config.radius * 3.6]}
        intensity={config.pointLightIntensity}
        color="#fff4e6"
      />
      <ambientLight intensity={config.ambientIntensity * 0.42} color="#9ab2d4" />

      <group ref={stageGroupRef}>
        {/* Tilted Earth Sphere + Night Lights + Clouds + Markers */}
        <group ref={spinGroupRef}>
          <mesh geometry={geometry}>
            <meshStandardMaterial
              map={colorMap}
              bumpMap={bumpMap}
              bumpScale={config.bumpScale * 0.045}
              roughness={0.78}
              metalness={0.04}
            />
          </mesh>

          {/* Night hemisphere city lights emerging smoothly past sunset terminator */}
          <NightLightsLayer
            radius={config.radius}
            nightMap={nightMap}
            sunDirRef={sunDirRef}
          />

          {/* Drifting atmospheric cloud shell */}
          <mesh ref={cloudsRef} geometry={cloudGeometry}>
            <meshStandardMaterial
              map={cloudMap}
              transparent
              opacity={0.44}
              depthWrite={false}
              roughness={0.92}
              metalness={0}
            />
          </mesh>

          {/* Optional wireframe (disabled by default) */}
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

        {/* Dynamic Atmospheric Scattering & Sunrise/Sunset Terminator Glow (NO blue outline ring!) */}
        {config.showAtmosphere && (
          <DynamicAtmosphere
            radius={config.radius}
            sunDirRef={sunDirRef}
            dayColor={config.atmosphereColor}
            terminatorColor={config.terminatorColor}
            intensity={config.atmosphereIntensity}
          />
        )}
      </group>
    </>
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
// Loading Fallback
// ============================================================================

function LoadingFallback() {
  return null;
}

// ============================================================================
// Main Globe3D Component
// ============================================================================

const defaultConfig: Required<Globe3DConfig> = {
  radius: 2,
  globeColor: "#141822",
  textureUrl: DEFAULT_EARTH_TEXTURE,
  bumpMapUrl: DEFAULT_BUMP_TEXTURE,
  showAtmosphere: true,
  atmosphereColor: "#72b7ff",
  terminatorColor: "#ff9b54",
  atmosphereIntensity: 0.78,
  atmosphereBlur: 2.3,
  bumpScale: 1.65,
  autoRotateSpeed: 0.28,
  enableZoom: false,
  enablePan: false,
  enableRotate: true,
  minDistance: 4.5,
  maxDistance: 15,
  initialRotation: { x: 0, y: 0 },
  markerSize: 0.06,
  showWireframe: false,
  wireframeColor: "#4a9eff",
  ambientIntensity: 0.42,
  pointLightIntensity: 2.15,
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

  const isLowPower = useMemo(() => detectLowPowerDevice(), []);

  if (webglFailed) {
    return (
      <div className={cn("globe3d-container globe3d-fallback", className)}>
        <img
          src="/images/banner-opt.webp"
          alt="OrbitAtlas Earth"
          className="globe3d-fallback-img"
          decoding="async"
        />
      </div>
    );
  }

  return (
    <div className={cn("globe3d-container", className)}>
      <Canvas
        gl={{
          antialias: !isLowPower,
          alpha: true,
          powerPreference: "high-performance",
        }}
        dpr={isLowPower ? [1, 1.35] : [1, 1.75]}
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
          gl.toneMappingExposure = 1.14;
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
