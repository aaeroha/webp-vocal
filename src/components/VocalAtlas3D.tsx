import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  RotateCcw,
  Volume2,
  Waves,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  VOCAL_ATLAS_TECHNIQUES,
  type ResonatorZoneId,
  type VocalTechniqueInfo,
} from '../data/content';
import {
  playVocalTechniqueVoice,
  preloadInstrument,
} from '../utils/instrumentSampler';

// Order chips anatomically from cranial vault down to chest/diaphragm
const ANATOMICAL_CHIP_ORDER: VocalTechniqueInfo['id'][] = [
  'head-register',
  'mix',
  'subtone',
  'distortion',
  'belt',
  'chest-support',
];

const ORDERED_TECHNIQUES: VocalTechniqueInfo[] = ANATOMICAL_CHIP_ORDER.map(
  (id) => VOCAL_ATLAS_TECHNIQUES.find((t) => t.id === id)
).filter((t): t is VocalTechniqueInfo => Boolean(t));

interface SubsurfaceUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uColor: THREE.IUniform<THREE.Color>;
  uEmissive: THREE.IUniform<THREE.Color>;
  uOpacity: THREE.IUniform<number>;
  uIntensity: THREE.IUniform<number>;
  uLightDir: THREE.IUniform<THREE.Vector3>;
}

interface SubsurfaceOrganHandle {
  material: THREE.ShaderMaterial;
  opacity: number;
  intensity: number;
}

function createHolographicGlassMaterial(
  initialAccentHex: string,
  fadeMode: 'head' | 'thorax'
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAccentColor: { value: new THREE.Color(initialAccentHex) },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader:
      fadeMode === 'head'
        ? `
          uniform vec3 uAccentColor;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float ndotv = abs(dot(normalize(vNormalView), viewDir));
            float fresnel = pow(1.0 - ndotv, 2.25);
            // Smoothly fade lower shoulder edge of LeePerrySmith into the thoracic ribcage envelope
            float bottomFade = smoothstep(-3.96, -2.55, vLocalPos.y);
            vec3 deepGlass = vec3(0.08, 0.19, 0.36);
            vec3 blueRim = vec3(0.36, 0.64, 0.95);
            vec3 rimColor = mix(blueRim, uAccentColor, 0.22);
            vec3 col = mix(deepGlass, rimColor, fresnel);
            float alpha = (0.045 + fresnel * 0.56) * bottomFade;
            gl_FragColor = vec4(col, alpha);
          }
        `
        : `
          uniform vec3 uAccentColor;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float ndotv = abs(dot(normalize(vNormalView), viewDir));
            float fresnel = pow(1.0 - ndotv, 2.3);
            // Seamless top blend into LeePerrySmith shoulders and clean base fade
            float topFade = 1.0 - smoothstep(-0.82, -0.54, vLocalPos.y);
            float bottomFade = smoothstep(-1.82, -1.62, vLocalPos.y);
            vec3 deepGlass = vec3(0.08, 0.18, 0.35);
            vec3 blueRim = vec3(0.34, 0.62, 0.94);
            vec3 rimColor = mix(blueRim, uAccentColor, 0.22);
            vec3 col = mix(deepGlass, rimColor, fresnel);
            float alpha = (0.04 + fresnel * 0.48) * topFade * bottomFade;
            gl_FragColor = vec4(col, alpha);
          }
        `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createSubsurfaceOrganMaterial(
  baseHex: number,
  emissiveHex: number,
  baseOpacity = 0.72,
  doubleSided = false
): THREE.ShaderMaterial {
  const uniforms: SubsurfaceUniforms = {
    uColor: { value: new THREE.Color(baseHex) },
    uEmissive: { value: new THREE.Color(emissiveHex) },
    uOpacity: { value: baseOpacity },
    uIntensity: { value: 0.22 },
    uLightDir: { value: new THREE.Vector3(0.45, 0.65, 0.72).normalize() },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uEmissive;
      uniform float uOpacity;
      uniform float uIntensity;
      uniform vec3 uLightDir;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 N = normalize(vNormalView);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewPos);
        vec3 L = normalize(uLightDir);

        // Soft anatomical wrap lighting + back-scattered subsurface glow
        float ndotl = dot(N, L);
        float wrapDiff = clamp((ndotl + 0.55) / 1.55, 0.0, 1.0);
        float backScatter = pow(clamp(dot(V, -L) + 0.42, 0.0, 1.0), 2.2);
        float ndotv = abs(dot(N, V));
        float fresnel = pow(1.0 - ndotv, 1.85);

        // Subtle inner tissue thickness radiance at center + luminous membrane rim
        float coreTranslucency = mix(0.65, 1.15, ndotv);
        vec3 lit = uColor * (0.28 + 0.72 * wrapDiff) * coreTranslucency;
        vec3 sss = uEmissive * (backScatter * 0.55 + uIntensity * 0.92 + fresnel * 0.48);

        vec3 finalCol = lit + sss;
        float finalAlpha = clamp(uOpacity + fresnel * 0.16, 0.0, 0.96);
        gl_FragColor = vec4(finalCol, finalAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });
}

function buildThoraxEnvelopeGeometry(): THREE.BufferGeometry {
  // Smooth organic ribcage shell from clavicle (-0.54) down to diaphragmatic base (-1.82)
  const slices = [
    { y: -0.54, rx: 0.98, zf: 0.37, zb: 0.38 },
    { y: -0.74, rx: 1.14, zf: 0.44, zb: 0.44 },
    { y: -0.98, rx: 1.10, zf: 0.46, zb: 0.45 },
    { y: -1.28, rx: 1.04, zf: 0.45, zb: 0.43 },
    { y: -1.56, rx: 0.98, zf: 0.42, zb: 0.40 },
    { y: -1.82, rx: 0.92, zf: 0.39, zb: 0.39 },
  ];

  const radialSegs = 60;
  const cols = radialSegs + 1;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < slices.length; r++) {
    const s = slices[r];
    for (let c = 0; c < cols; c++) {
      const theta = (c / radialSegs) * Math.PI * 2;
      const x = Math.sin(theta) * s.rx;
      const cosT = Math.cos(theta);
      const z = cosT >= 0 ? cosT * s.zf : cosT * s.zb;
      positions.push(x, s.y, z);
    }
  }

  for (let r = 0; r < slices.length - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Full-sized anatomical lung geometry:
 * - Extends from rounded apex slightly above the clavicles down to broad concave diaphragmatic base
 * - Right lung is wider and slightly shorter; Left lung has a carved anterior-medial cardiac notch
 * - Includes gentle interlobar oblique fissure indentation for natural lobar silhouette
 */
function createAnatomicalLungGeometry(lungSide: 'left' | 'right'): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 36, 30);
  const pos = geom.attributes.position;
  const isLeft = lungSide === 'left';

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i); // -1..1
    const vy = pos.getY(i); // -1..1 (top = +1 apex, bottom = -1 diaphragmatic base)
    const vz = pos.getZ(i); // -1..1 (+1 = anterior, -1 = posterior)

    // Taper smoothly toward upper conical apex, flare broadly toward ribcage base
    const verticalNorm = (vy + 1) * 0.5; // 0 bottom .. 1 top
    const apexTaperX = 0.42 + (1 - verticalNorm) * 0.68;
    const apexTaperZ = 0.52 + (1 - verticalNorm) * 0.56;

    // Right lung wider (+12%) & slightly shorter (0.47 vs 0.50 half-height)
    const widthScale = isLeft ? 0.34 : 0.385;
    const heightScale = isLeft ? 0.495 : 0.465;

    let x = vx * widthScale * apexTaperX;
    let y = vy * heightScale;
    let z = vz * 0.28 * apexTaperZ;

    // Flatten & slightly concave mediastinal face facing heart/trachea
    // Note: anatomically subject's LEFT lung sits at +X on viewer right, RIGHT lung sits at -X on viewer left
    const medialSign = isLeft ? -1 : 1; // direction pointing toward center spine (x=0)
    const isMedial = vx * medialSign > 0;
    if (isMedial) {
      x *= 0.54;
    }

    // Carved Cardiac Notch (incisura cardiaca) on anterior-medial lower half of LEFT lung
    if (isLeft && vx < 0.15 && vz > -0.1 && vy < 0.05) {
      const notchFactor =
        Math.max(0, 1 - (vx + 0.15) * 1.1) *
        Math.max(0, vz + 0.1) *
        Math.max(0, (-vy + 0.05) / 1.05);
      const carve = Math.pow(notchFactor, 1.15);
      x += carve * 0.19; // pushes anterior-medial margin outward laterally around heart
      z -= carve * 0.06;
    }

    // Concave diaphragmatic base hugging the curved diaphragm dome
    if (vy < -0.58) {
      const baseBlend = Math.pow((-vy - 0.58) / 0.42, 1.35);
      const radialDome = Math.max(0, 1 - (vx * vx * 0.65 + vz * vz * 0.65));
      y += baseBlend * (0.11 + radialDome * 0.08);
    }

    // Subtle oblique fissure indentation slanting downward & anteriorly
    const fissurePlane = vy + vz * 0.42 - 0.04;
    const fissureGroove = Math.exp(-Math.pow(fissurePlane * 14.0, 2));
    x *= 1 - fissureGroove * 0.055;
    z *= 1 - fissureGroove * 0.055;

    // Right lung secondary horizontal fissure anteriorly above middle lobe
    if (!isLeft && vz > 0) {
      const horizFissure = Math.exp(-Math.pow((vy - 0.12) * 18.0, 2));
      z *= 1 - horizFissure * 0.05;
    }

    // Slight posterior thoracic curve
    z -= verticalNorm * 0.04;

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Thick dome-shaped muscular diaphragm spanning the inferior thoracic aperture:
 * Right cupola sits higher (over liver) than left cupola, with central tendinous saddle
 * and radial muscular fascicle contours descending toward the lower costal margin.
 */
function createMuscularDiaphragmGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(0.95, 1.02, 0.24, 48, 12, false);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i) * 0.44; // oval thoracic cross-section depth

    const isTop = y > 0;
    const normX = x / 1.02;
    const normZ = z / 0.45;
    const radialSq = Math.min(1.4, normX * normX + normZ * normZ);

    // Double cupola dome: anatomical right cupola (-X viewer) sits higher (+0.05) than left (+X viewer)
    const rightCupola = Math.exp(-Math.pow((normX + 0.46) * 2.2, 2)) * 0.15;
    const leftCupola = Math.exp(-Math.pow((normX - 0.46) * 2.2, 2)) * 0.11;
    const centralSaddle = Math.exp(-Math.pow(normX * 3.5, 2)) * 0.04;
    const domeHeight = (rightCupola + leftCupola + centralSaddle) * Math.max(0, 1 - normZ * normZ * 0.72);

    // Downward lateral sweep clinging to lower rib margins + gentle posterior crura descent
    const rimDrop = Math.pow(radialSq, 1.35) * 0.18 + (z < 0 ? Math.abs(normZ) * 0.08 : 0);

    // Subtle radial muscular fascicle undulations
    const angle = Math.atan2(normZ, normX);
    const fiberRipple = Math.sin(angle * 16) * 0.008 * Math.sqrt(radialSq);

    const surfaceY = domeHeight - rimDrop + fiberRipple;
    y = isTop ? surfaceY + 0.032 : surfaceY - 0.032;

    // Taper outer rim cleanly into costal arch
    if (radialSq > 0.85) {
      x *= 0.96;
      z *= 0.96;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Anatomically notched Thyroid Cartilage V-shield with anterior laryngeal prominence,
 * paired posterior laminae, and superior horns.
 */
function createThyroidCartilageGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(0.135, 0.125, 0.15, 28, 10, true, -Math.PI * 0.65, Math.PI * 1.3);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const frontWeight = Math.max(0, 1 - Math.abs(x) / 0.11);
    // Crisp V-shaped anterior shield prominence (+Z facing forward)
    if (z > 0) {
      z += frontWeight * 0.055;
      // Superior thyroid notch dipping at top center (+Y, +Z)
      if (y > 0.02) {
        y -= frontWeight * 0.038;
      }
    }
    // Superior & inferior posterior cornua accents
    if (z < -0.02 && Math.abs(x) > 0.085) {
      y *= 1.24;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Anatomical sagittal nasal septum/chamber wedge extending cleanly behind the nose bridge
 * to the nasopharyngeal choanae.
 */
function createNasalCavityGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0.0); // floor anterior near anterior nasal spine
  shape.lineTo(0.24, 0.01); // posterior hard palate / choana floor
  shape.lineTo(0.25, 0.16); // choana roof / sphenoethmoidal recess
  shape.lineTo(0.11, 0.21); // cribriform plate roof
  shape.lineTo(-0.08, 0.14); // nasal bone bridge slope
  shape.lineTo(-0.12, 0.02); // nasal vestibule / nares
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 4,
    curveSegments: 16,
  });
  // Rotate so shape X maps from anterior (+Z) to posterior (-Z), thickness across X
  extrude.translate(0, 0, -0.055);
  extrude.rotateY(-Math.PI / 2);
  extrude.computeVertexNormals();
  return extrude;
}

/**
 * Paired pyramidal Maxillary Sinus chamber sitting accurately inside cheek maxilla,
 * tapering laterally/downward from the medial orbital wall toward molar roots.
 */
function createMaxillarySinusGeometry(side: -1 | 1): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.085, 22, 18);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flat medial wall facing nasal cavity, pyramidal apex pointing laterally/posteriorly
    if (x * side < 0) x *= 0.45;
    else x *= 1.22;

    if (y > 0) y *= 0.85;
    else y *= 1.15;

    z *= 1.28 - Math.max(0, x * side) * 0.25;
    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Lobulated paired Frontal Sinus air pocket tucked behind the brow/glabella,
 * tapering cleanly down toward the ethmoid/nasal roof.
 */
function createFrontalSinusGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.09, 24, 18);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.45;
    let y = pos.getY(i) * 0.85;
    let z = pos.getZ(i) * 0.56;

    // Bilateral scalloped wing lobes + narrow midline septum dip
    const centerDip = Math.exp(-Math.pow(x * 18.0, 2));
    y -= centerDip * 0.024;
    if (y > 0) {
      y *= 1.0 - centerDip * 0.18;
    } else {
      // Narrow inferior funnel toward nasofrontal ducts
      x *= 0.72;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

export default function VocalAtlas3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);

  const [selectedId, setSelectedId] = useState<VocalTechniqueInfo['id']>('mix');
  const [hoveredId, setHoveredId] = useState<VocalTechniqueInfo['id'] | null>(null);
  const [playingId, setPlayingId] = useState<VocalTechniqueInfo['id'] | null>(null);
  const [verticalPan, setVerticalPan] = useState<number>(0);
  const [calloutCoords, setCalloutCoords] = useState<{
    ax: number;
    ay: number;
    cx: number;
    cy: number;
    visible: boolean;
  }>({ ax: 220, ay: 220, cx: 520, cy: 220, visible: true });

  const activeTech = useMemo(() => {
    const id = hoveredId || selectedId;
    return VOCAL_ATLAS_TECHNIQUES.find((t) => t.id === id) || VOCAL_ATLAS_TECHNIQUES[0];
  }, [hoveredId, selectedId]);

  const activeTechRef = useRef(activeTech);
  activeTechRef.current = activeTech;

  const panOffsetRef = useRef(0);
  panOffsetRef.current = verticalPan;

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const soundTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      preloadInstrument('choir_aahs');
      preloadInstrument('voice_oohs');
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  const triggerTechniquePlay = (tech: VocalTechniqueInfo) => {
    setSelectedId(tech.id);
    setPlayingId(tech.id);
    if (soundTimerRef.current) window.clearTimeout(soundTimerRef.current);
    playVocalTechniqueVoice(tech.freqHz, tech.id);
    soundTimerRef.current = window.setTimeout(() => {
      setPlayingId(null);
    }, 1500);
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvasHost = canvasHostRef.current;
    if (!container || !canvasHost) return;

    const width = canvasHost.clientWidth || 640;
    const height = canvasHost.clientHeight || 520;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(1.05, 0.08, 5.85);
    cameraRef.current = camera;

    const applyResponsiveCameraFrustum = (w: number, h: number) => {
      camera.aspect = w / h;
      if (w >= 768) {
        const viewShiftPx = Math.round(w * 0.145);
        camera.setViewOffset(w, h, viewShiftPx, 0, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
    };
    applyResponsiveCameraFrustum(width, height);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    canvasHost.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.9;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.target.set(0, -0.18, 0);
    controlsRef.current = controls;

    // Three-point anatomical studio lighting (supports cartilage/spine PBR + shader illumination)
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
    keyLight.position.set(2.6, 3.8, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-3.2, 1.5, -2.6);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x38bdf8, 0.75, 9);
    fillLight.position.set(0, -1.6, 2.5);
    scene.add(fillLight);

    const atlasGroup = new THREE.Group();
    scene.add(atlasGroup);

    const zoneOrgans: Record<ResonatorZoneId, SubsurfaceOrganHandle[]> = {
      chest: [],
      larynx: [],
      'false-folds': [],
      palate: [],
      mask: [],
      head: [],
    };

    const zoneMeshes: Record<ResonatorZoneId, THREE.Object3D[]> = {
      chest: [],
      larynx: [],
      'false-folds': [],
      palate: [],
      mask: [],
      head: [],
    };

    const makeSubsurfaceOrganMat = (
      zone: ResonatorZoneId,
      baseHex: number,
      emissiveHex: number,
      opacity = 0.74,
      doubleSided = false
    ) => {
      const material = createSubsurfaceOrganMaterial(
        baseHex,
        emissiveHex,
        opacity,
        doubleSided
      );
      zoneOrgans[zone].push({ material, opacity, intensity: 0.22 });
      return material;
    };

    // ------------------------------------------------------------------
    // 1. TRANSLUCENT DARK-BLUE/GLASS HUMAN BUST SHELL (.GLB + THORAX)
    // ------------------------------------------------------------------
    const headHoloMat = createHolographicGlassMaterial(activeTech.accentColor, 'head');
    const thoraxHoloMat = createHolographicGlassMaterial(activeTech.accentColor, 'thorax');

    let isDisposed = false;
    const gltfLoader = new GLTFLoader();
    gltfLoader.load(
      './media/models/LeePerrySmith.glb',
      (gltf) => {
        if (isDisposed) return;
        const headRoot = gltf.scene;
        headRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.material = headHoloMat;
            mesh.renderOrder = 4;
          }
        });
        headRoot.scale.setScalar(0.28);
        headRoot.position.set(0, 0.16, 0);
        atlasGroup.add(headRoot);
      },
      undefined,
      () => {
        if (isDisposed) return;
        const fallbackHead = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 24), thoraxHoloMat);
        fallbackHead.scale.set(0.86, 1.15, 0.96);
        fallbackHead.position.set(0, 0.56, 0.08);
        atlasGroup.add(fallbackHead);
      }
    );

    const thoraxMesh = new THREE.Mesh(buildThoraxEnvelopeGeometry(), thoraxHoloMat);
    thoraxMesh.renderOrder = 4;
    atlasGroup.add(thoraxMesh);

    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0xe2a856,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.94, 0.99, 64), baseRingMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = -1.80;
    atlasGroup.add(baseRing);

    // ------------------------------------------------------------------
    // 2. CURVED THORACIC CAGE: SPINE + STERNUM + 8 PAIRS CONNECTED RIBS
    // ------------------------------------------------------------------
    const skeletonGroup = new THREE.Group();
    const boneMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      emissive: 0x1e293b,
      emissiveIntensity: 0.25,
      roughness: 0.45,
      metalness: 0.08,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });

    // Posterior thoracic spine column (10 vertebrae segments T1-T10)
    for (let v = 0; v < 10; v++) {
      const vy = -0.60 - v * 0.102;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.072, 14), boneMat);
      body.position.set(0, vy, -0.32);
      const process = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.07), boneMat);
      process.position.set(0, vy - 0.02, -0.37);
      process.rotation.x = 0.45;
      skeletonGroup.add(body, process);
    }

    // Anterior sternum (manubrium + gladiolus body + xiphoid tip)
    const manubrium = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.034), boneMat);
    manubrium.position.set(0, -0.68, 0.35);
    manubrium.rotation.x = -0.22;
    const sternumBody = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.44, 0.028), boneMat);
    sternumBody.position.set(0, -0.96, 0.38);
    sternumBody.rotation.x = -0.06;
    const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 8), boneMat);
    xiphoid.rotation.x = Math.PI;
    xiphoid.position.set(0, -1.22, 0.37);
    skeletonGroup.add(manubrium, sternumBody, xiphoid);

    // Clavicles (collarbones connecting manubrium out to shoulders)
    for (const side of [-1, 1] as const) {
      const clavicleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, -0.62, 0.34),
        new THREE.Vector3(side * 0.36, -0.58, 0.32),
        new THREE.Vector3(side * 0.72, -0.59, 0.14),
        new THREE.Vector3(side * 0.92, -0.61, 0.02),
      ]);
      skeletonGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(clavicleCurve, 18, 0.022, 8, false), boneMat)
      );
    }

    // 8 Pairs of anatomically sloped curved ribs from spine (posterior) -> sternum/costal arch (anterior)
    for (let r = 0; r < 8; r++) {
      const tRib = r / 7;
      const spineY = -0.62 - r * 0.105;
      // Realistic downward anterior tilt + costal cartilage up-swing to sternum
      const frontY = spineY - 0.13 - r * 0.012;
      const ribWidth = 0.62 + Math.sin(Math.min(1, tRib * 1.15) * Math.PI * 0.82) * 0.34;
      const depthZ = 0.32 + Math.sin(tRib * Math.PI * 0.85) * 0.08;
      const sternalTargetY = r < 6 ? Math.max(-1.18, frontY + 0.04) : frontY - 0.04;
      const sternalTargetX = r < 6 ? 0.045 : 0.18 + (r - 5) * 0.16;

      for (const side of [-1, 1] as const) {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.05, spineY, -0.33),
          new THREE.Vector3(side * (ribWidth * 0.52), spineY - 0.01, -depthZ),
          new THREE.Vector3(side * ribWidth, (spineY + frontY) * 0.5 - 0.02, -0.02),
          new THREE.Vector3(side * (ribWidth * 0.76), frontY - 0.03, depthZ - 0.06),
          new THREE.Vector3(side * sternalTargetX, sternalTargetY, r < 6 ? 0.37 : 0.31),
        ]);
        skeletonGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 24, 0.013, 8, false), boneMat)
        );
      }
    }

    atlasGroup.add(skeletonGroup);

    // ------------------------------------------------------------------
    // 3. GREEN TRACHEA, BRONCHI, FULL-SIZED ASYMMETRIC LUNGS & DIAPHRAGM
    // ------------------------------------------------------------------
    const chestGroup = new THREE.Group();

    const tracheaMat = makeSubsurfaceOrganMat('chest', 0x059669, 0x34d399, 0.56, true);
    const tracheaRingMat = makeSubsurfaceOrganMat('chest', 0x10b981, 0x6ee7b7, 0.84);
    const bronchialMat = makeSubsurfaceOrganMat('chest', 0x10b981, 0x6ee7b7, 0.76);

    // Shorter anatomical trachea (y = -0.40 down to bifurcation carina y = -0.82)
    const tracheaTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.092, 0.42, 24, 1, true),
      tracheaMat
    );
    tracheaTube.position.set(0, -0.61, 0.08);
    chestGroup.add(tracheaTube);

    // 9 Distinct C-shaped cartilaginous rings (open posteriorly at -Z)
    for (let i = 0; i < 9; i++) {
      const cRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.094, 0.012, 10, 26, Math.PI * 1.46),
        tracheaRingMat
      );
      cRing.rotation.x = Math.PI / 2;
      cRing.rotation.z = -Math.PI * 0.73; // aligns opening symmetrically toward posterior (-Z)
      cRing.position.set(0, -0.43 - i * 0.044, 0.08);
      chestGroup.add(cRing);
    }

    // Asymmetric primary bronchi from carina (right side=-1 viewer left steeper/wider; left side=+1 viewer right longer/flatter)
    const rightPrimaryCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.81, 0.08),
      new THREE.Vector3(-0.16, -0.92, 0.05),
      new THREE.Vector3(-0.34, -1.03, 0.03),
    ]);
    const leftPrimaryCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.81, 0.08),
      new THREE.Vector3(0.18, -0.89, 0.05),
      new THREE.Vector3(0.42, -0.99, 0.03),
    ]);
    chestGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(rightPrimaryCurve, 18, 0.052, 14, false), bronchialMat),
      new THREE.Mesh(new THREE.TubeGeometry(leftPrimaryCurve, 18, 0.045, 14, false), bronchialMat)
    );

    // Secondary & tertiary bronchial tree branches inside both lungs
    const bronchioleBranches: THREE.Vector3[][] = [
      // Right lung (viewer -X): upper, middle, lower lobar trees
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.46, -0.84, 0.04), new THREE.Vector3(-0.42, -0.68, 0.02)],
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.56, -1.08, 0.12), new THREE.Vector3(-0.68, -1.18, 0.14)],
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.52, -1.24, -0.02), new THREE.Vector3(-0.66, -1.40, -0.04)],
      // Left lung (viewer +X): upper & lower lobar trees
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.50, -0.80, 0.04), new THREE.Vector3(0.44, -0.66, 0.02)],
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.60, -1.06, 0.10), new THREE.Vector3(0.70, -1.16, 0.08)],
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.54, -1.24, -0.02), new THREE.Vector3(0.68, -1.42, -0.04)],
    ];
    bronchioleBranches.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      chestGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.022, 10, false), bronchialMat));
    });

    // Full-sized anatomical Lungs extending apex slightly above clavicles (y ~ -0.56) down to diaphragm
    const lungMat = makeSubsurfaceOrganMat('chest', 0x059669, 0x34d399, 0.44);
    const alveolarWireMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    });

    const rightLungGeom = createAnatomicalLungGeometry('right');
    const rightLungMesh = new THREE.Mesh(rightLungGeom, lungMat);
    rightLungMesh.position.set(-0.48, -1.02, 0.04);
    rightLungMesh.rotation.z = 0.05;
    // Inner alveolar micro-lattice scaled slightly inside lung pleura
    const rightAlveolar = new THREE.Mesh(rightLungGeom, alveolarWireMat);
    rightAlveolar.scale.setScalar(0.92);
    rightLungMesh.add(rightAlveolar);

    const leftLungGeom = createAnatomicalLungGeometry('left');
    const leftLungMesh = new THREE.Mesh(leftLungGeom, lungMat);
    leftLungMesh.position.set(0.49, -1.04, 0.04);
    leftLungMesh.rotation.z = -0.05;
    const leftAlveolar = new THREE.Mesh(leftLungGeom, alveolarWireMat);
    leftAlveolar.scale.setScalar(0.92);
    leftLungMesh.add(leftAlveolar);

    chestGroup.add(rightLungMesh, leftLungMesh);

    // Muscular double-cupola Diaphragm at inferior thoracic aperture
    const diaphragmMat = makeSubsurfaceOrganMat('chest', 0x047857, 0x10b981, 0.72, true);
    const diaphragmMesh = new THREE.Mesh(createMuscularDiaphragmGeometry(), diaphragmMat);
    diaphragmMesh.position.set(0, -1.50, 0.02);
    chestGroup.add(diaphragmMesh);

    atlasGroup.add(chestGroup);
    zoneMeshes.chest.push(chestGroup);

    // ------------------------------------------------------------------
    // 4. ORANGE LARYNX CARTILAGE ARCHITECTURE & TRUE VOCAL FOLDS
    // ------------------------------------------------------------------
    const larynxGroup = new THREE.Group();
    const larynxMat = makeSubsurfaceOrganMat('larynx', 0xea580c, 0xfb923c, 0.78, true);
    const cricoidMat = makeSubsurfaceOrganMat('larynx', 0xf97316, 0xfdba74, 0.84);

    // Cricoid signet ring (thicker posteriorly)
    const cricoidRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.022, 12, 32),
      cricoidMat
    );
    cricoidRing.rotation.x = Math.PI / 2;
    cricoidRing.position.set(0, -0.37, 0.09);
    larynxGroup.add(cricoidRing);

    // Detailed V-notched Thyroid Cartilage Shield (instead of plain cylinder)
    const thyroidShield = new THREE.Mesh(createThyroidCartilageGeometry(), larynxMat);
    thyroidShield.position.set(0, -0.28, 0.11);
    larynxGroup.add(thyroidShield);

    // Paired posterior Arytenoid pyramids anchoring vocal folds
    for (const side of [-1, 1] as const) {
      const arytenoid = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), cricoidMat);
      arytenoid.position.set(side * 0.036, -0.28, 0.04);
      larynxGroup.add(arytenoid);
    }

    // Glottic True Vocal Folds stretching from arytenoids to anterior thyroid inner angle
    const vocalFoldsMat = makeSubsurfaceOrganMat('larynx', 0xfdba74, 0xfef08a, 0.92);
    for (const side of [-1, 1] as const) {
      const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.125, 6, 12), vocalFoldsMat);
      fold.rotation.x = Math.PI / 2;
      fold.rotation.z = side * 0.22;
      fold.position.set(side * 0.024, -0.28, 0.12);
      larynxGroup.add(fold);
    }

    atlasGroup.add(larynxGroup);
    zoneMeshes.larynx.push(larynxGroup);

    // ------------------------------------------------------------------
    // 5. FALSE (VENTRICULAR) FOLDS & EPIGLOTTIS
    // ------------------------------------------------------------------
    const falseGroup = new THREE.Group();
    const falseMat = makeSubsurfaceOrganMat('false-folds', 0xe11d48, 0xfb7185, 0.86);

    for (const side of [-1, 1] as const) {
      const vFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.12, 6, 12), falseMat);
      vFold.rotation.x = Math.PI / 2;
      vFold.rotation.z = side * 0.15;
      vFold.position.set(side * 0.042, -0.21, 0.13);
      falseGroup.add(vFold);
    }

    const epiglottis = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.042, 0.11, 8, 16),
      falseMat
    );
    epiglottis.scale.set(1.22, 1.0, 0.28);
    epiglottis.position.set(0, -0.14, 0.19);
    epiglottis.rotation.x = 0.44;
    falseGroup.add(epiglottis);

    atlasGroup.add(falseGroup);
    zoneMeshes['false-folds'].push(falseGroup);

    // ------------------------------------------------------------------
    // 6. CYAN PHARYNX, NASOPHARYNX CONDUIT & ORAL PALATE ARCH
    // ------------------------------------------------------------------
    const palateGroup = new THREE.Group();
    const pharynxMat = makeSubsurfaceOrganMat('palate', 0x0284c7, 0x38bdf8, 0.56, true);
    const palateMat = makeSubsurfaceOrganMat('palate', 0x0ea5e9, 0x7dd3fc, 0.78, true);

    // Continuous Nasopharynx -> Oropharynx -> Laryngopharynx tract connecting choanae to larynx
    const pharynxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.24), // choana / nasopharynx junction behind nasal cavity
      new THREE.Vector3(0, 0.36, 0.11), // upper nasopharyngeal vault
      new THREE.Vector3(0, 0.18, 0.07), // oropharynx behind uvula
      new THREE.Vector3(0, -0.08, 0.09), // laryngopharynx
      new THREE.Vector3(0, -0.22, 0.11), // laryngeal vestibule
    ]);
    palateGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(pharynxCurve, 32, 0.095, 22, false), pharynxMat)
    );

    // Oral cavity palate vault + soft palate/velum arch extending forward to upper teeth
    const oralBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.20, 0.10),
      new THREE.Vector3(0, 0.27, 0.28),
      new THREE.Vector3(0, 0.25, 0.45),
    ]);
    palateGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(oralBranchCurve, 18, 0.092, 18, false), pharynxMat)
    );

    const palateVault = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      palateMat
    );
    palateVault.scale.set(0.84, 0.55, 1.30);
    palateVault.position.set(0, 0.23, 0.29);
    palateGroup.add(palateVault);

    atlasGroup.add(palateGroup);
    zoneMeshes.palate.push(palateGroup);

    // ------------------------------------------------------------------
    // 7. YELLOW ANATOMICAL NASAL CAVITY, CONCHAE, MAXILLARY & FRONTAL SINUSES
    // ------------------------------------------------------------------
    const maskGroup = new THREE.Group();
    const maskMat = makeSubsurfaceOrganMat('mask', 0xd97706, 0xfacc15, 0.72, true);
    const sinusMat = makeSubsurfaceOrganMat('mask', 0xeab308, 0xfef08a, 0.78);

    // Sculpted sagittal nasal cavity connected straight back to nasopharynx
    const nasalCavity = new THREE.Mesh(createNasalCavityGeometry(), maskMat);
    nasalCavity.position.set(0, 0.36, 0.48);
    maskGroup.add(nasalCavity);

    // Internal nasal conchae (turbinate scrolls) for crisp inner respiratory detail
    for (const side of [-1, 1] as const) {
      for (let tIdx = 0; tIdx < 3; tIdx++) {
        const turbinateCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.036, 0.39 + tIdx * 0.04, 0.50 - tIdx * 0.02),
          new THREE.Vector3(side * 0.042, 0.40 + tIdx * 0.04, 0.39),
          new THREE.Vector3(side * 0.032, 0.38 + tIdx * 0.04, 0.29),
        ]);
        maskGroup.add(
          new THREE.Mesh(new THREE.TubeGeometry(turbinateCurve, 12, 0.011, 8, false), sinusMat)
        );
      }

      // Paired pyramidal Maxillary Sinuses inside cheeks with ostia links to nasal cavity
      const maxSinus = new THREE.Mesh(createMaxillarySinusGeometry(side), sinusMat);
      maxSinus.position.set(side * 0.165, 0.36, 0.39);
      maskGroup.add(maxSinus);

      const ostiumCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.12, 0.40, 0.40),
        new THREE.Vector3(side * 0.05, 0.42, 0.39),
      ]);
      maskGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(ostiumCurve, 8, 0.012, 8, false), maskMat)
      );
    }

    // Bilateral Frontal Sinuses behind brow + frontonasal ducts linking into nasal roof
    const frontalSinus = new THREE.Mesh(createFrontalSinusGeometry(), sinusMat);
    frontalSinus.position.set(0, 0.61, 0.47);
    maskGroup.add(frontalSinus);

    for (const side of [-1, 1] as const) {
      const ductCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.045, 0.56, 0.46),
        new THREE.Vector3(side * 0.032, 0.50, 0.43),
      ]);
      maskGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(ductCurve, 8, 0.013, 8, false), maskMat)
      );
    }

    atlasGroup.add(maskGroup);
    zoneMeshes.mask.push(maskGroup);

    // ------------------------------------------------------------------
    // 8. CRANIAL RESONANCE DOME (Head Register)
    // ------------------------------------------------------------------
    const headGroup = new THREE.Group();
    const headDomeMat = makeSubsurfaceOrganMat('head', 0x7c3aed, 0xa78bfa, 0.48);
    const headDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 30, 22), headDomeMat);
    headDome.scale.set(0.92, 0.80, 1.06);
    headDome.position.set(0, 0.88, 0.04);

    const headHalo = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.012, 12, 48), headDomeMat);
    headHalo.rotation.x = Math.PI / 2 - 0.14;
    headHalo.position.set(0, 0.94, 0.04);

    headGroup.add(headDome, headHalo);
    atlasGroup.add(headGroup);
    zoneMeshes.head.push(headGroup);

    // ------------------------------------------------------------------
    // 9. ACOUSTIC PARTICLES & ORGAN ANCHOR DOT
    // ------------------------------------------------------------------
    const particleCount = 42;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 0.42;
      particlePos[i * 3 + 1] = -0.3 + Math.random() * 1.1;
      particlePos[i * 3 + 2] = 0.06 + (Math.random() - 0.5) * 0.34;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xe2a856,
      size: 0.026,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    atlasGroup.add(new THREE.Points(particleGeom, particleMat));

    const anchorDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe2a856 })
    );
    atlasGroup.add(anchorDot);

    // ------------------------------------------------------------------
    // ANIMATION LOOP & RESPONSIVE PROJECTION
    // ------------------------------------------------------------------
    let rafId = 0;
    const startMs = performance.now();
    const anchorVec = new THREE.Vector3();
    const tempTargetAnchor = new THREE.Vector3();
    let frameTick = 0;

    const handleResize = () => {
      if (!canvasHost) return;
      const w = canvasHost.clientWidth || 640;
      const h = canvasHost.clientHeight || 520;
      applyResponsiveCameraFrustum(w, h);
      renderer.setSize(w, h);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(canvasHost);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startMs) * 0.001;
      const current = activeTechRef.current;
      const hostWidth = canvasHost.clientWidth || 640;
      const hostHeight = canvasHost.clientHeight || 520;
      const isDesktopOverlay = hostWidth >= 768;

      atlasGroup.position.y = THREE.MathUtils.lerp(
        atlasGroup.position.y,
        panOffsetRef.current,
        0.14
      );
      controls.target.set(0, -0.18 + panOffsetRef.current * 0.25, 0);

      atlasGroup.rotation.y = Math.sin(t * 0.32) * 0.14 + 0.16;

      headHoloMat.uniforms.uAccentColor.value.set(current.accentColor);
      thoraxHoloMat.uniforms.uAccentColor.value.set(current.accentColor);

      const activeSet = new Set<ResonatorZoneId>(current.activeZones);
      (Object.keys(zoneOrgans) as ResonatorZoneId[]).forEach((zKey) => {
        const isActive = activeSet.has(zKey);
        const targetIntensity = isActive ? 0.56 + Math.sin(t * 4.2) * 0.24 : 0.08;
        const targetOp = isActive ? 0.88 : 0.22;

        zoneOrgans[zKey].forEach((handle) => {
          handle.intensity = THREE.MathUtils.lerp(handle.intensity, targetIntensity, 0.12);
          handle.opacity = THREE.MathUtils.lerp(
            handle.opacity,
            isActive ? Math.min(0.92, targetOp) : 0.20,
            0.12
          );
          handle.material.uniforms.uIntensity.value = handle.intensity;
          handle.material.uniforms.uOpacity.value = handle.opacity;
        });

        const baseScale = zKey === 'chest'
          ? isActive
            ? 1.015 + Math.sin(t * 2.1) * 0.024
            : 1.0 + Math.sin(t * 1.4) * 0.008
          : isActive
          ? 1.02 + Math.sin(t * 5.0) * 0.013
          : 1.0;

        zoneMeshes[zKey].forEach((obj) => {
          obj.scale.lerp(new THREE.Vector3(baseScale, baseScale, baseScale), 0.12);
        });
      });

      alveolarWireMat.opacity = activeSet.has('chest') ? 0.24 : 0.09;

      const [ax, ay, az] = current.anchor3D;
      tempTargetAnchor.set(ax, ay, az);
      anchorDot.position.lerp(tempTargetAnchor, 0.18);
      (anchorDot.material as THREE.MeshBasicMaterial).color.set(current.accentColor);
      baseRingMat.color.set(current.accentColor);

      particleMat.color.set(current.accentColor);
      const pAttr = particleGeom.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = pAttr.getY(i) + 0.004;
        if (py > ay + 0.55) py = Math.max(-1.45, ay - 0.55);
        pAttr.setY(i, py);
      }
      pAttr.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      frameTick++;
      if (frameTick % 2 === 0 && isDesktopOverlay && calloutRef.current) {
        anchorDot.getWorldPosition(anchorVec);
        anchorVec.project(camera);

        const sx = (anchorVec.x * 0.5 + 0.5) * hostWidth;
        const sy = (-anchorVec.y * 0.5 + 0.5) * hostHeight;
        const hostRect = canvasHost.getBoundingClientRect();
        const cardRect = calloutRef.current.getBoundingClientRect();

        const cx = cardRect.left - hostRect.left;
        const cy = cardRect.top - hostRect.top + cardRect.height * 0.5;
        const visible =
          anchorVec.z < 1 && sx > 15 && sx < hostWidth - 15 && sy > 15 && sy < hostHeight - 15;

        setCalloutCoords((prev) => {
          if (
            Math.abs(prev.ax - sx) < 0.8 &&
            Math.abs(prev.ay - sy) < 0.8 &&
            Math.abs(prev.cx - cx) < 0.8 &&
            Math.abs(prev.cy - cy) < 0.8 &&
            prev.visible === visible
          ) {
            return prev;
          }
          return { ax: sx, ay: sy, cx, cy, visible };
        });
      }
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === canvasHost) {
        canvasHost.removeChild(renderer.domElement);
      }
      if (soundTimerRef.current) window.clearTimeout(soundTimerRef.current);
    };
  }, []);

  const handleZoom = (factor: number) => {
    const controls = controlsRef.current;
    const cam = cameraRef.current;
    if (!controls || !cam) return;
    const offset = cam.position.clone().sub(controls.target);
    const nextDist = THREE.MathUtils.clamp(offset.length() * factor, 2.9, 8.4);
    offset.setLength(nextDist);
    cam.position.copy(controls.target).add(offset);
    controls.update();
  };

  const handleResetView = () => {
    const controls = controlsRef.current;
    const cam = cameraRef.current;
    setVerticalPan(0);
    if (!controls || !cam) return;
    cam.position.set(1.05, 0.08, 5.85);
    controls.target.set(0, -0.18, 0);
    controls.update();
  };

  const thumbTopPercent = ((0.9 - verticalPan) / 1.8) * 100;

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-[26px] border border-zinc-200/80 bg-[#0b0d17] shadow-2xl dark:border-white/10"
    >
      {/* Ambient scan aura shifted slightly toward the model on left */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60 transition-colors duration-700"
        style={{
          background: `radial-gradient(ellipse 62% 62% at 36% 48%, ${activeTech.accentColor}1d, transparent 70%), radial-gradient(circle at 80% 20%, rgba(56,189,248,0.08), transparent 48%)`,
        }}
      />

      {/* Full-width 3D Viewport */}
      <div
        ref={canvasHostRef}
        className="relative h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[420px] md:h-[520px] lg:h-[560px]"
      >
        {/* Top-left subtle diagnostic pill */}
        <div className="pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/35 px-3 py-1.5 text-[11px] font-medium text-zinc-200 backdrop-blur-md">
          <span
            className="h-2 w-2 rounded-full animate-pulse"
            style={{ backgroundColor: activeTech.accentColor }}
          />
          <span>3D-скан · Вращайте и приближайте</span>
        </div>

        {/* DESKTOP LEFT OVERLAY: Colored technique chips running TOP-TO-BOTTOM close to 3D model */}
        <div
          className="absolute left-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-2 md:flex lg:left-6"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {ORDERED_TECHNIQUES.map((tech) => {
            const isSelected = activeTech.id === tech.id;
            const isPlaying = playingId === tech.id;
            return (
              <button
                key={tech.id}
                type="button"
                onMouseEnter={() => setHoveredId(tech.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => triggerTechniquePlay(tech)}
                className={`group flex items-center gap-2.5 rounded-full border px-3.5 py-2 text-left text-xs font-medium transition-all duration-200 backdrop-blur-md ${
                  isSelected
                    ? 'scale-[1.03] bg-[#141726]/92 text-white shadow-lg'
                    : 'border-white/12 bg-[#0d101d]/70 text-zinc-300 hover:border-white/25 hover:bg-[#141726]/85 hover:text-white'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: tech.accentColor,
                        boxShadow: `0 0 22px ${tech.accentColor}38`,
                      }
                    : undefined
                }
              >
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full transition-transform ${
                    isPlaying ? 'scale-125 animate-ping' : ''
                  }`}
                  style={{
                    backgroundColor: tech.accentColor,
                    boxShadow: `0 0 8px ${tech.accentColor}`,
                  }}
                />
                <span className="whitespace-nowrap">{tech.chipLabel}</span>
              </button>
            );
          })}
        </div>

        {/* DESKTOP LIVE DOTTED SVG LEADER LINE */}
        <svg
          className="pointer-events-none absolute inset-0 z-10 hidden h-full w-full md:block"
          aria-hidden="true"
        >
          {calloutCoords.visible && (
            <g>
              <circle
                cx={calloutCoords.ax}
                cy={calloutCoords.ay}
                r="8.5"
                fill={activeTech.accentColor}
                fillOpacity="0.22"
              />
              <circle
                cx={calloutCoords.ax}
                cy={calloutCoords.ay}
                r="4"
                fill={activeTech.accentColor}
              />
              <polyline
                points={`${calloutCoords.ax},${calloutCoords.ay} ${(
                  calloutCoords.ax +
                  (calloutCoords.cx - calloutCoords.ax) * 0.42
                ).toFixed(1)},${calloutCoords.cy} ${calloutCoords.cx},${calloutCoords.cy}`}
                fill="none"
                stroke={activeTech.accentColor}
                strokeWidth="1.75"
                strokeDasharray="5 5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
              <circle
                cx={calloutCoords.cx}
                cy={calloutCoords.cy}
                r="4.5"
                fill={activeTech.accentColor}
              />
            </g>
          )}
        </svg>

        {/* DESKTOP RIGHT-INSIDE OVERLAY: Wider floating glass callout card */}
        <div
          ref={calloutRef}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-12 top-1/2 z-20 hidden w-[345px] -translate-y-1/2 rounded-2xl border bg-[#0e101c]/90 p-5 text-white shadow-2xl backdrop-blur-md transition-colors duration-300 md:block lg:right-14 lg:w-[420px] xl:w-[460px]"
          style={{
            borderColor: `${activeTech.accentColor}66`,
            boxShadow: `0 16px 42px rgba(0,0,0,0.52), 0 0 28px ${activeTech.accentColor}1c`,
          }}
        >
          <TechniqueCardContent
            tech={activeTech}
            isPlaying={playingId === activeTech.id}
            onPlay={() => triggerTechniquePlay(activeTech)}
          />
        </div>

        {/* FAR-RIGHT TRANSPARENT VERTICAL PAN SLIDER + ZOOM LOUPE CONTROLS AT BOTTOM */}
        <div
          className="absolute right-2.5 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-3 sm:right-4"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            role="slider"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Переместить 3D-модель выше или ниже"
            aria-valuemin={-0.9}
            aria-valuemax={0.9}
            aria-valuenow={verticalPan}
            title="Переместить модель вверх / вниз"
            className="relative flex h-44 w-6 cursor-ns-resize touch-none items-center justify-center sm:h-56"
            onPointerDown={(e) => {
              const el = e.currentTarget;
              el.setPointerCapture(e.pointerId);
              const rect = el.getBoundingClientRect();
              const ratio = THREE.MathUtils.clamp((e.clientY - rect.top) / rect.height, 0, 1);
              setVerticalPan(Number((0.9 - ratio * 1.8).toFixed(2)));
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = THREE.MathUtils.clamp((e.clientY - rect.top) / rect.height, 0, 1);
              setVerticalPan(Number((0.9 - ratio * 1.8).toFixed(2)));
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setVerticalPan((p) => Number(THREE.MathUtils.clamp(p + 0.1, -0.9, 0.9).toFixed(2)));
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setVerticalPan((p) => Number(THREE.MathUtils.clamp(p - 0.1, -0.9, 0.9).toFixed(2)));
              }
            }}
          >
            <div className="pointer-events-none h-full w-[3px] rounded-full bg-white/25" />
            <div
              className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0b0d17] shadow-md transition-colors"
              style={{
                top: `${thumbTopPercent}%`,
                backgroundColor: activeTech.accentColor,
                boxShadow: `0 0 12px ${activeTech.accentColor}`,
              }}
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleZoom(0.84)}
              aria-label="Приблизить"
              title="Приблизить"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/85 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/15 hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1.18)}
              aria-label="Отдалить"
              title="Отдалить"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/85 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/15 hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Сбросить ракурс"
              title="Сбросить ракурс"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white/75 backdrop-blur-sm transition hover:border-white/40 hover:bg-white/15 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE CLEAN UNOBSTRUCTED STACK (< md) */}
      <div className="border-t border-white/10 bg-[#0d101b]/95 px-3.5 py-4 md:hidden">
        <div className="mb-3.5 grid grid-cols-2 gap-1.5">
          {ORDERED_TECHNIQUES.map((tech) => {
            const isSelected = activeTech.id === tech.id;
            const isPlaying = playingId === tech.id;
            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => triggerTechniquePlay(tech)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-left text-[11.5px] font-medium transition-all ${
                  isSelected
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'border-white/10 bg-white/[0.03] text-zinc-300'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: tech.accentColor,
                        boxShadow: `0 0 14px ${tech.accentColor}33`,
                      }
                    : undefined
                }
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${isPlaying ? 'animate-ping' : ''}`}
                  style={{ backgroundColor: tech.accentColor }}
                />
                <span className="truncate">{tech.chipLabel}</span>
              </button>
            );
          })}
        </div>

        <div
          className="rounded-2xl border bg-[#0f1320]/90 p-4 text-white"
          style={{ borderColor: `${activeTech.accentColor}55` }}
        >
          <TechniqueCardContent
            tech={activeTech}
            isPlaying={playingId === activeTech.id}
            onPlay={() => triggerTechniquePlay(activeTech)}
          />
        </div>
      </div>
    </div>
  );
}

function TechniqueCardContent({
  tech,
  isPlaying,
  onPlay,
}: {
  tech: VocalTechniqueInfo;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  return (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]"
          style={{
            backgroundColor: `${tech.accentColor}22`,
            color: tech.accentColor,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: tech.accentColor }}
          />
          {tech.badge}
        </span>

        <button
          type="button"
          onClick={onPlay}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition hover:brightness-110 active:scale-95"
          style={{
            borderColor: `${tech.accentColor}75`,
            backgroundColor: isPlaying ? `${tech.accentColor}2f` : 'rgba(255,255,255,0.04)',
            color: tech.accentColor,
          }}
        >
          {isPlaying ? (
            <>
              <Waves className="h-3.5 w-3.5 animate-pulse" />
              <span>Звучит голос</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span>Голос</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-2.5 border-b border-white/10 pb-2.5">
        <h3 className="font-serif text-xl font-semibold leading-snug text-[#F5F3EF] lg:text-2xl">
          {tech.title}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">
          {tech.subtitle} · {tech.noteLabel}
        </p>
      </div>

      <div className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-zinc-200 lg:text-[13px]">
        <div>
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E2A856]">
            Вокальная механика
          </p>
          <p className="text-zinc-200/95">{tech.physiology}</p>
        </div>

        <div>
          <p className="mb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            Ощущения в теле
          </p>
          <p className="text-zinc-300">{tech.sensation}</p>
        </div>

        <p className="border-t border-white/10 pt-2 text-[11.5px] text-zinc-300">
          <span className="font-semibold text-white">Где применяется: </span>
          {tech.usage}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {tech.zoneNames.map((name) => (
          <span
            key={name}
            className="rounded-full border px-2 py-0.5 text-[10.5px] font-medium"
            style={{
              borderColor: `${tech.accentColor}4d`,
              backgroundColor: `${tech.accentColor}12`,
              color: tech.accentColor,
            }}
          >
            {name}
          </span>
        ))}
      </div>
    </>
  );
}
