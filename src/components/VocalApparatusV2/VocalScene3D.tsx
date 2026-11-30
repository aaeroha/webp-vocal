import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Eye, Layers, Scissors, Tag } from 'lucide-react';
import {
  createDentalArchCurve,
  createDiaphragmGeometry,
  createLungGeometry,
  createNasalChamberGeometry,
  createThoraxEnvelopeGeometry,
  createThyroidShieldGeometry,
  createTongueGeometry,
} from './anatomyGeometry';
import {
  CAMERA_PRESETS,
  computeFormants,
  computeVocalMetrics,
  VIEW_MODES,
} from './constants';
import type { CameraPreset, ViewMode, VocalApparatusState } from './types';

interface VocalScene3DProps {
  state: VocalApparatusState;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  cameraPreset: CameraPreset;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  isAudioPlaying: boolean;
}

interface LabelProjection {
  id: string;
  title: string;
  x: number;
  y: number;
  visible: boolean;
  color: string;
}

const CAMERA_TARGETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  general: { pos: [0.42, -0.24, 4.65], target: [0, -0.32, 0.08] },
  larynx: { pos: [0.36, -0.2, 0.96], target: [0, -0.26, 0.12] },
  profile: { pos: [-4.15, -0.28, 0.22], target: [0, -0.32, 0.12] },
  top: { pos: [0, 1.55, 0.26], target: [0, -0.22, 0.12] },
};

const ANATOMICAL_PINS: { id: string; title: string; world: [number, number, number]; color: string }[] = [
  { id: 'nasal', title: 'Носовая полость и пазухи', world: [0, 0.42, 0.5], color: '#facc15' },
  { id: 'velum', title: 'Мягкое нёбо', world: [0, 0.24, 0.18], color: '#38bdf8' },
  { id: 'tongue', title: 'Язык и полость рта', world: [0, 0.15, 0.36], color: '#fb7185' },
  { id: 'larynx', title: 'Гортань и связки', world: [0, -0.28, 0.16], color: '#fb923c' },
  { id: 'trachea', title: 'Трахея и бронхи', world: [0, -0.62, 0.12], color: '#34d399' },
  { id: 'lungs', title: 'Лёгкие (опора дыхания)', world: [0.54, -1.04, 0.14], color: '#10b981' },
  { id: 'diaphragm', title: 'Купол диафрагмы', world: [0, -1.46, 0.16], color: '#2dd4bf' },
];

function createShellFresnelMaterial(fadeMode: 'head' | 'thorax'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(0x162944) },
      uRimColor: { value: new THREE.Color(0x5ea2e8) },
      uBaseAlpha: { value: 0.06 },
      uRimAlpha: { value: 0.54 },
      uCutaway: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader:
      fadeMode === 'head'
        ? `
          uniform vec3 uBaseColor;
          uniform vec3 uRimColor;
          uniform float uBaseAlpha;
          uniform float uRimAlpha;
          uniform float uCutaway;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          varying vec3 vWorldPos;
          void main() {
            if (uCutaway > 0.5 && vWorldPos.x < -0.002) discard;
            vec3 viewDir = normalize(vViewPos);
            float ndotv = abs(dot(normalize(vNormalView), viewDir));
            float fresnel = pow(1.0 - ndotv, 2.2);
            float bottomFade = smoothstep(-3.95, -2.55, vLocalPos.y);
            vec3 col = mix(uBaseColor, uRimColor, fresnel);
            float alpha = (uBaseAlpha + fresnel * uRimAlpha) * bottomFade;
            gl_FragColor = vec4(col, alpha);
          }
        `
        : `
          uniform vec3 uBaseColor;
          uniform vec3 uRimColor;
          uniform float uBaseAlpha;
          uniform float uRimAlpha;
          uniform float uCutaway;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vLocalPos;
          varying vec3 vWorldPos;
          void main() {
            if (uCutaway > 0.5 && vWorldPos.x < -0.002) discard;
            vec3 viewDir = normalize(vViewPos);
            float ndotv = abs(dot(normalize(vNormalView), viewDir));
            float fresnel = pow(1.0 - ndotv, 2.25);
            float topFade = 1.0 - smoothstep(-0.82, -0.54, vLocalPos.y);
            float bottomFade = smoothstep(-1.82, -1.62, vLocalPos.y);
            vec3 col = mix(uBaseColor, uRimColor, fresnel);
            float alpha = (uBaseAlpha + fresnel * uRimAlpha) * topFade * bottomFade;
            gl_FragColor = vec4(col, alpha);
          }
        `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function VocalScene3D({
  state,
  viewMode,
  onChangeViewMode,
  cameraPreset,
  onChangeCameraPreset,
  isAudioPlaying,
}: VocalScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<VocalApparatusState>(state);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const isAudioRef = useRef<boolean>(isAudioPlaying);

  const [cutaway, setCutaway] = useState(true);
  const cutawayRef = useRef(true);

  const [showLabels, setShowLabels] = useState(false);
  const showLabelsRef = useRef(false);
  const [labelPins, setLabelPins] = useState<LabelProjection[]>([]);

  const cameraMoveRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_TARGETS.general.pos),
    targetLook: new THREE.Vector3(...CAMERA_TARGETS.general.target),
  });

  stateRef.current = state;
  viewModeRef.current = viewMode;
  isAudioRef.current = isAudioPlaying;
  cutawayRef.current = cutaway;
  showLabelsRef.current = showLabels;

  useEffect(() => {
    const cfg = CAMERA_TARGETS[cameraPreset];
    cameraMoveRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...cfg.pos),
      targetLook: new THREE.Vector3(...cfg.target),
    };
  }, [cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 30);
    camera.position.set(...CAMERA_TARGETS.general.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.general.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 0.55;
    controls.maxDistance = 7.5;
    controls.update();

    const cancelAutoCam = () => {
      cameraMoveRef.current.active = false;
    };
    controls.addEventListener('start', cancelAutoCam);

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x0f172a, 0.55);
    const keyLight = new THREE.DirectionalLight(0xfff1e6, 1.35);
    keyLight.position.set(-1.6, 2.2, 2.6);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(2.2, 0.8, -2.0);
    const chestFill = new THREE.PointLight(0x10b981, 0.7, 5.5);
    chestFill.position.set(0, -1.0, 1.2);
    scene.add(ambient, hemi, keyLight, rimLight, chestFill);

    // World sagittal clipping plane for cutaway ribs/jaw (keeps x >= 0)
    const sagittalClipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // ------------------------------------------------------------------
    // 1. OUTER HEAD & THORAX SHELL + SAGITTAL MIDLINE GUIDE
    // ------------------------------------------------------------------
    const headShellMat = createShellFresnelMaterial('head');
    const thoraxShellMat = createShellFresnelMaterial('thorax');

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
            mesh.material = headShellMat;
            mesh.renderOrder = 6;
          }
        });
        headRoot.scale.setScalar(0.28);
        headRoot.position.set(0, 0.16, 0);
        rootGroup.add(headRoot);
      },
      undefined,
      () => {
        if (isDisposed) return;
        const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 22), thoraxShellMat);
        fallback.scale.set(0.86, 1.15, 0.96);
        fallback.position.set(0, 0.56, 0.08);
        rootGroup.add(fallback);
      }
    );

    const thoraxMesh = new THREE.Mesh(createThoraxEnvelopeGeometry(), thoraxShellMat);
    thoraxMesh.renderOrder = 6;
    rootGroup.add(thoraxMesh);

    const sagittalSeamGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.02, 0.04),
      new THREE.Vector3(0, 0.65, 0.55),
      new THREE.Vector3(0, 0.25, 0.58),
      new THREE.Vector3(0, -0.35, 0.26),
      new THREE.Vector3(0, -1.78, 0.42),
    ]);
    const sagittalSeamMat = new THREE.LineBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.42,
    });
    const sagittalSeam = new THREE.Line(sagittalSeamGeom, sagittalSeamMat);
    rootGroup.add(sagittalSeam);

    // ------------------------------------------------------------------
    // 2. CERVICAL + THORACIC SPINE & RIBCAGE SKELETON
    // ------------------------------------------------------------------
    const skeletonGroup = new THREE.Group();
    const boneMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2dfd5,
      emissive: 0x1e293b,
      emissiveIntensity: 0.18,
      roughness: 0.48,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      clippingPlanes: [sagittalClipPlane],
    });
    const spineMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6d1c4,
      emissive: 0x1e293b,
      emissiveIntensity: 0.18,
      roughness: 0.5,
      metalness: 0.04,
      transparent: true,
      opacity: 0.85,
    });

    // Cervical C1-C7 + Thoracic T1-T10 vertebrae along posterior axis
    for (let v = 0; v < 16; v++) {
      const vy = 0.22 - v * 0.11;
      const vz = v < 6 ? -0.14 - v * 0.025 : -0.30;
      const radius = v < 6 ? 0.044 : 0.056;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, 0.072, 14), spineMat);
      body.position.set(0, vy, vz);
      const process = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.068), spineMat);
      process.position.set(0, vy - 0.015, vz - 0.052);
      process.rotation.x = 0.42;
      skeletonGroup.add(body, process);
    }

    // Sternum + Clavicles + 8 pairs of curved ribs (clipped on -X in cutaway mode)
    const manubrium = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.032), boneMat);
    manubrium.position.set(0, -0.68, 0.35);
    manubrium.rotation.x = -0.22;
    const sternumBody = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.44, 0.026), boneMat);
    sternumBody.position.set(0, -0.96, 0.38);
    sternumBody.rotation.x = -0.06;
    skeletonGroup.add(manubrium, sternumBody);

    for (const side of [-1, 1] as const) {
      const clavCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, -0.62, 0.34),
        new THREE.Vector3(side * 0.36, -0.58, 0.32),
        new THREE.Vector3(side * 0.72, -0.59, 0.14),
        new THREE.Vector3(side * 0.92, -0.61, 0.02),
      ]);
      skeletonGroup.add(new THREE.Mesh(new THREE.TubeGeometry(clavCurve, 18, 0.022, 8, false), boneMat));
    }

    for (let r = 0; r < 8; r++) {
      const tRib = r / 7;
      const spineY = -0.62 - r * 0.105;
      const frontY = spineY - 0.13 - r * 0.012;
      const ribWidth = 0.62 + Math.sin(Math.min(1, tRib * 1.15) * Math.PI * 0.82) * 0.34;
      const depthZ = 0.32 + Math.sin(tRib * Math.PI * 0.85) * 0.08;
      const sternalTargetY = r < 6 ? Math.max(-1.18, frontY + 0.04) : frontY - 0.04;
      const sternalTargetX = r < 6 ? 0.045 : 0.18 + (r - 5) * 0.16;

      for (const side of [-1, 1] as const) {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.05, spineY, -0.31),
          new THREE.Vector3(side * (ribWidth * 0.52), spineY - 0.01, -depthZ),
          new THREE.Vector3(side * ribWidth, (spineY + frontY) * 0.5 - 0.02, -0.02),
          new THREE.Vector3(side * (ribWidth * 0.76), frontY - 0.03, depthZ - 0.06),
          new THREE.Vector3(side * sternalTargetX, sternalTargetY, r < 6 ? 0.37 : 0.31),
        ]);
        skeletonGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 22, 0.012, 8, false), boneMat));
      }
    }
    rootGroup.add(skeletonGroup);

    // ------------------------------------------------------------------
    // 3. UPPER VOCAL TRACT: NASAL, PALATE, JAWS, LIPS, TONGUE, PHARYNX
    // ------------------------------------------------------------------
    const nasalMat = new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.35,
      roughness: 0.32,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const nasalChamber = new THREE.Mesh(createNasalChamberGeometry(), nasalMat);
    nasalChamber.position.set(0, 0.37, 0.46);
    rootGroup.add(nasalChamber);

    // Frontal & maxillary sinuses
    for (const side of [-1, 1] as const) {
      const frontalSinus = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), nasalMat);
      frontalSinus.scale.set(0.85, 1.15, 0.65);
      frontalSinus.position.set(side * 0.07, 0.54, 0.50);
      const maxSinus = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), nasalMat);
      maxSinus.scale.set(0.95, 0.85, 0.9);
      maxSinus.position.set(side * 0.145, 0.31, 0.42);
      rootGroup.add(frontalSinus, maxSinus);
    }

    // Pharynx muscular tube (scales X/Z with pharynxWidth)
    const pharynxMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x075985,
      emissiveIntensity: 0.35,
      roughness: 0.36,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pharynxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.24),
      new THREE.Vector3(0, 0.32, 0.11),
      new THREE.Vector3(0, 0.14, 0.08),
      new THREE.Vector3(0, -0.09, 0.10),
      new THREE.Vector3(0, -0.24, 0.11),
    ]);
    const pharynxMesh = new THREE.Mesh(new THREE.TubeGeometry(pharynxCurve, 28, 0.088, 20, false), pharynxMat);
    rootGroup.add(pharynxMesh);

    // Hard palate + Upper Dental Arch & Lips
    const palateMat = new THREE.MeshPhysicalMaterial({
      color: 0xf9a8d4,
      emissive: 0x831843,
      emissiveIntensity: 0.22,
      roughness: 0.4,
      transparent: true,
      opacity: 0.88,
      clippingPlanes: [sagittalClipPlane],
    });
    const teethMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: 0x334155,
      emissiveIntensity: 0.12,
      roughness: 0.24,
      clippingPlanes: [sagittalClipPlane],
    });
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: 0xf472b6,
      emissive: 0x9d174d,
      emissiveIntensity: 0.28,
      roughness: 0.36,
      transparent: true,
      opacity: 0.92,
      clippingPlanes: [sagittalClipPlane],
    });

    const upperJawCurve = createDentalArchCurve(true);
    const upperGums = new THREE.Mesh(new THREE.TubeGeometry(upperJawCurve, 22, 0.018, 10, false), palateMat);
    const upperTeeth = new THREE.Mesh(
      new THREE.TubeGeometry(createDentalArchCurve(true), 22, 0.012, 8, false),
      teethMat
    );
    upperTeeth.position.y = -0.014;
    const hardPalateDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      palateMat
    );
    hardPalateDome.scale.set(0.82, 0.42, 1.32);
    hardPalateDome.position.set(0, 0.215, 0.31);
    rootGroup.add(upperGums, upperTeeth, hardPalateDome);

    // Soft Palate / Velum pivot group (pivots down when softPalate increases -> nasal passage opens)
    const softPalateGroup = new THREE.Group();
    softPalateGroup.position.set(0, 0.23, 0.20);
    const softPalateVelum = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.085, 8, 14), palateMat);
    softPalateVelum.scale.set(1.5, 1.0, 0.38);
    softPalateVelum.rotation.x = 1.15;
    softPalateVelum.position.set(0, -0.015, -0.045);
    softPalateGroup.add(softPalateVelum);
    rootGroup.add(softPalateGroup);

    // Lower jaw & lower teeth pivot group
    const lowerJawGroup = new THREE.Group();
    lowerJawGroup.position.set(0, 0.16, 0.19); // temporomandibular pivot
    const lowerJawBone = new THREE.Mesh(
      new THREE.TubeGeometry(createDentalArchCurve(false), 22, 0.022, 10, false),
      boneMat
    );
    lowerJawBone.position.set(0, -0.175, -0.19);
    const lowerTeeth = new THREE.Mesh(
      new THREE.TubeGeometry(createDentalArchCurve(false), 22, 0.012, 8, false),
      teethMat
    );
    lowerTeeth.position.set(0, -0.14, -0.19);
    lowerJawGroup.add(lowerJawBone, lowerTeeth);
    rootGroup.add(lowerJawGroup);

    // Sculpted 3D Tongue inside oral cavity
    const tongueMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.32,
      roughness: 0.38,
      transparent: true,
      opacity: 0.94,
    });
    const tongueMesh = new THREE.Mesh(createTongueGeometry(), tongueMat);
    tongueMesh.position.set(0, 0.13, 0.30);
    rootGroup.add(tongueMesh);

    // Articulating Upper & Lower Lips
    const upperLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.075, 0.19, 0.46),
      new THREE.Vector3(-0.035, 0.205, 0.51),
      new THREE.Vector3(0, 0.202, 0.52),
      new THREE.Vector3(0.035, 0.205, 0.51),
      new THREE.Vector3(0.075, 0.19, 0.46),
    ]);
    const upperLipMesh = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 18, 0.016, 10, false), lipMat);
    const lowerLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.155, 0.46),
      new THREE.Vector3(-0.032, 0.145, 0.505),
      new THREE.Vector3(0, 0.143, 0.515),
      new THREE.Vector3(0.032, 0.145, 0.505),
      new THREE.Vector3(0.072, 0.155, 0.46),
    ]);
    const lowerLipMesh = new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 18, 0.017, 10, false), lipMat);
    rootGroup.add(upperLipMesh, lowerLipMesh);

    // ------------------------------------------------------------------
    // 4. LARYNX (MOVABLE VERTICAL HEIGHT), ARYTENOIDS, TRUE & FALSE FOLDS
    // ------------------------------------------------------------------
    const larynxGroup = new THREE.Group();
    const cartilageMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      emissive: 0x334155,
      emissiveIntensity: 0.24,
      roughness: 0.36,
      transparent: true,
      opacity: 0.78,
    });
    const thyroidMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb923c,
      emissive: 0xc2410c,
      emissiveIntensity: 0.34,
      roughness: 0.34,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const trueFoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      transparent: true,
      opacity: 0.96,
    });
    const falseFoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.42,
      roughness: 0.36,
      transparent: true,
      opacity: 0.88,
    });

    const cricoidRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.021, 12, 28), cartilageMat);
    cricoidRing.rotation.x = Math.PI / 2;
    cricoidRing.position.set(0, -0.36, 0.09);
    larynxGroup.add(cricoidRing);

    const thyroidShield = new THREE.Mesh(createThyroidShieldGeometry(), thyroidMat);
    thyroidShield.position.set(0, -0.27, 0.11);
    larynxGroup.add(thyroidShield);

    const hyoidArch = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 10, 24, Math.PI * 1.15), cartilageMat);
    hyoidArch.rotation.x = Math.PI / 2;
    hyoidArch.rotation.z = -Math.PI * 0.075;
    hyoidArch.position.set(0, -0.15, 0.11);
    larynxGroup.add(hyoidArch);

    const epiglottisMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.105, 8, 14), falseFoldMat);
    epiglottisMesh.scale.set(1.2, 1.0, 0.26);
    epiglottisMesh.position.set(0, -0.13, 0.18);
    epiglottisMesh.rotation.x = 0.44;
    larynxGroup.add(epiglottisMesh);

    const arytenoids: THREE.Mesh[] = [];
    const trueFolds: THREE.Mesh[] = [];
    const falseFoldsMeshes: THREE.Mesh[] = [];

    for (const side of [-1, 1] as const) {
      const ary = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.052, 8), cartilageMat);
      ary.position.set(side * 0.036, -0.27, 0.045);
      larynxGroup.add(ary);
      arytenoids.push(ary);

      const tFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.118, 6, 12), trueFoldMat);
      tFold.rotation.x = Math.PI / 2;
      tFold.rotation.z = side * 0.16;
      tFold.position.set(side * 0.022, -0.27, 0.115);
      larynxGroup.add(tFold);
      trueFolds.push(tFold);

      const fFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.112, 6, 12), falseFoldMat);
      fFold.rotation.x = Math.PI / 2;
      fFold.rotation.z = side * 0.14;
      fFold.position.set(side * 0.044, -0.21, 0.125);
      larynxGroup.add(fFold);
      falseFoldsMeshes.push(fFold);
    }
    rootGroup.add(larynxGroup);

    // ------------------------------------------------------------------
    // 5. FULL LOWER RESPIRATORY SYSTEM: TRACHEA, BRONCHI, LUNGS, DIAPHRAGM
    // ------------------------------------------------------------------
    const respiratoryGroup = new THREE.Group();

    const tracheaMat = new THREE.MeshPhysicalMaterial({
      color: 0x059669,
      emissive: 0x065f46,
      emissiveIntensity: 0.38,
      roughness: 0.34,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const tracheaRingMat = new THREE.MeshPhysicalMaterial({
      color: 0x6ee7b7,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      transparent: true,
      opacity: 0.88,
    });
    const bronchialMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.48,
      roughness: 0.32,
      transparent: true,
      opacity: 0.76,
    });
    const lungMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.38,
      roughness: 0.38,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const alveolarWireMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    });
    const diaphragmMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      emissive: 0x065f46,
      emissiveIntensity: 0.42,
      roughness: 0.42,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });

    const tracheaGroup = new THREE.Group();
    const tracheaTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.084, 0.09, 0.43, 24, 1, true),
      tracheaMat
    );
    tracheaTube.position.set(0, -0.605, 0.085);
    tracheaGroup.add(tracheaTube);

    for (let i = 0; i < 9; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.092, 0.011, 10, 26, Math.PI * 1.46),
        tracheaRingMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = -Math.PI * 0.73;
      ring.position.set(0, -0.42 - i * 0.045, 0.085);
      tracheaGroup.add(ring);
    }
    respiratoryGroup.add(tracheaGroup);

    // Primary + lobar bronchi
    const rightPrimary = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.81, 0.08),
      new THREE.Vector3(-0.16, -0.92, 0.05),
      new THREE.Vector3(-0.34, -1.03, 0.03),
    ]);
    const leftPrimary = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.81, 0.08),
      new THREE.Vector3(0.18, -0.89, 0.05),
      new THREE.Vector3(0.42, -0.99, 0.03),
    ]);
    respiratoryGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(rightPrimary, 16, 0.05, 12, false), bronchialMat),
      new THREE.Mesh(new THREE.TubeGeometry(leftPrimary, 16, 0.044, 12, false), bronchialMat)
    );

    const secondaryBranches: THREE.Vector3[][] = [
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.46, -0.84, 0.04), new THREE.Vector3(-0.42, -0.68, 0.02)],
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.56, -1.08, 0.12), new THREE.Vector3(-0.68, -1.18, 0.14)],
      [new THREE.Vector3(-0.34, -1.03, 0.03), new THREE.Vector3(-0.52, -1.24, -0.02), new THREE.Vector3(-0.66, -1.40, -0.04)],
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.50, -0.80, 0.04), new THREE.Vector3(0.44, -0.66, 0.02)],
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.60, -1.06, 0.10), new THREE.Vector3(0.70, -1.16, 0.08)],
      [new THREE.Vector3(0.42, -0.99, 0.03), new THREE.Vector3(0.54, -1.24, -0.02), new THREE.Vector3(0.68, -1.42, -0.04)],
    ];
    secondaryBranches.forEach((pts) => {
      respiratoryGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.021, 8, false),
          bronchialMat
        )
      );
    });

    // Asymmetric Full-sized Lungs
    const rightLungGeom = createLungGeometry('right');
    const rightLungMesh = new THREE.Mesh(rightLungGeom, lungMat);
    rightLungMesh.position.set(-0.48, -1.02, 0.04);
    rightLungMesh.rotation.z = 0.05;
    const rightAlveolar = new THREE.Mesh(rightLungGeom, alveolarWireMat);
    rightAlveolar.scale.setScalar(0.92);
    rightLungMesh.add(rightAlveolar);

    const leftLungGeom = createLungGeometry('left');
    const leftLungMesh = new THREE.Mesh(leftLungGeom, lungMat);
    leftLungMesh.position.set(0.49, -1.04, 0.04);
    leftLungMesh.rotation.z = -0.05;
    const leftAlveolar = new THREE.Mesh(leftLungGeom, alveolarWireMat);
    leftAlveolar.scale.setScalar(0.92);
    leftLungMesh.add(leftAlveolar);

    respiratoryGroup.add(rightLungMesh, leftLungMesh);

    const diaphragmMesh = new THREE.Mesh(createDiaphragmGeometry(), diaphragmMat);
    diaphragmMesh.position.set(0, -1.5, 0.02);
    respiratoryGroup.add(diaphragmMesh);

    rootGroup.add(respiratoryGroup);

    // ------------------------------------------------------------------
    // 6. ANIMATED AIRFLOW PARTICLES FROM LUNGS THROUGH VOCAL FOLDS
    // ------------------------------------------------------------------
    const particleCount = 150;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleMeta = Array.from({ length: particleCount }, (_, i) => ({
      progress: (i / particleCount) + Math.random() * 0.04,
      side: i % 2 === 0 ? -1 : 1,
      speedJitter: 0.85 + Math.random() * 0.35,
      radialJitterX: (Math.random() - 0.5) * 0.05,
      radialJitterZ: (Math.random() - 0.5) * 0.04,
      nasalBranch: i % 5 === 0,
    }));

    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.032,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const airflowPoints = new THREE.Points(particleGeom, particleMat);
    rootGroup.add(airflowPoints);

    // ------------------------------------------------------------------
    // 7. VIEW MODE APPLICATION HELPER
    // ------------------------------------------------------------------
    let activeAppliedMode: ViewMode | null = null;
    const applyViewModeMaterials = (mode: ViewMode) => {
      activeAppliedMode = mode;
      if (mode === 'atlas') {
        scene.background = new THREE.Color(0x0b0f17);
        headShellMat.uniforms.uBaseColor.value.setHex(0x162944);
        headShellMat.uniforms.uRimColor.value.setHex(0x5ea2e8);
        headShellMat.uniforms.uBaseAlpha.value = 0.055;
        headShellMat.uniforms.uRimAlpha.value = 0.52;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x132540);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0x589ee5);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.05;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.46;

        lungMat.color.setHex(0x10b981);
        lungMat.emissive.setHex(0x047857);
        lungMat.emissiveIntensity = 0.38;
        lungMat.opacity = 0.38;
        lungMat.wireframe = false;
        alveolarWireMat.opacity = 0.14;
        alveolarWireMat.color.setHex(0x6ee7b7);

        diaphragmMat.color.setHex(0x0d9488);
        diaphragmMat.opacity = 0.82;
        diaphragmMat.wireframe = false;

        tracheaMat.opacity = 0.42;
        tracheaMat.wireframe = false;
        thyroidMat.opacity = 0.72;
        thyroidMat.wireframe = false;
        tongueMat.opacity = 0.94;
        tongueMat.wireframe = false;
        pharynxMat.opacity = 0.34;
        pharynxMat.wireframe = false;
        boneMat.opacity = 0.7;
        boneMat.wireframe = false;
        particleMat.color.setHex(0x38bdf8);
        particleMat.opacity = 0.58;
        particleMat.size = 0.03;
      } else if (mode === 'neon') {
        scene.background = new THREE.Color(0x060911);
        headShellMat.uniforms.uBaseColor.value.setHex(0x0b1120);
        headShellMat.uniforms.uRimColor.value.setHex(0x22d3ee);
        headShellMat.uniforms.uBaseAlpha.value = 0.025;
        headShellMat.uniforms.uRimAlpha.value = 0.88;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x0b1120);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0x34d399);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.025;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.8;

        lungMat.color.setHex(0x22d3ee);
        lungMat.emissive.setHex(0x06b6d4);
        lungMat.emissiveIntensity = 0.85;
        lungMat.opacity = 0.46;
        lungMat.wireframe = true;
        alveolarWireMat.opacity = 0.32;
        alveolarWireMat.color.setHex(0xf472b6);

        diaphragmMat.color.setHex(0x34d399);
        diaphragmMat.opacity = 0.65;
        diaphragmMat.wireframe = true;

        tracheaMat.opacity = 0.5;
        tracheaMat.wireframe = true;
        thyroidMat.opacity = 0.78;
        thyroidMat.wireframe = true;
        tongueMat.opacity = 0.78;
        tongueMat.wireframe = true;
        pharynxMat.opacity = 0.46;
        pharynxMat.wireframe = true;
        boneMat.opacity = 0.45;
        boneMat.wireframe = true;
        particleMat.color.setHex(0xf472b6);
        particleMat.opacity = 0.92;
        particleMat.size = 0.038;
      } else {
        // 'xray' Рентген
        scene.background = new THREE.Color(0x070d16);
        headShellMat.uniforms.uBaseColor.value.setHex(0x1e3a5f);
        headShellMat.uniforms.uRimColor.value.setHex(0xe0f2fe);
        headShellMat.uniforms.uBaseAlpha.value = 0.04;
        headShellMat.uniforms.uRimAlpha.value = 0.72;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x1e3a5f);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0xbae6fd);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.035;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.68;

        lungMat.color.setHex(0x38bdf8);
        lungMat.emissive.setHex(0x0284c7);
        lungMat.emissiveIntensity = 0.48;
        lungMat.opacity = 0.17;
        lungMat.wireframe = false;
        alveolarWireMat.opacity = 0.09;
        alveolarWireMat.color.setHex(0xbae6fd);

        diaphragmMat.color.setHex(0x7dd3fc);
        diaphragmMat.opacity = 0.28;
        diaphragmMat.wireframe = false;

        tracheaMat.opacity = 0.22;
        tracheaMat.wireframe = false;
        thyroidMat.opacity = 0.34;
        thyroidMat.wireframe = false;
        tongueMat.opacity = 0.35;
        tongueMat.wireframe = false;
        pharynxMat.opacity = 0.18;
        pharynxMat.wireframe = false;
        boneMat.opacity = 0.56;
        boneMat.wireframe = false;
        particleMat.color.setHex(0x7dd3fc);
        particleMat.opacity = 0.96;
        particleMat.size = 0.042;
      }
    };

    // ------------------------------------------------------------------
    // 8. ANIMATION LOOP
    // ------------------------------------------------------------------
    const startTime = performance.now();
    let prevTime = startTime;
    let frameCounter = 0;
    let animId = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      if (isDisposed) return;
      animId = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      const s = stateRef.current;
      const mode = viewModeRef.current;
      const cut = cutawayRef.current;

      if (activeAppliedMode !== mode) {
        applyViewModeMaterials(mode);
      }

      // Sync sagittal cutaway on shell shaders & bone/palate clipping planes
      const cutVal = cut ? 1.0 : 0.0;
      headShellMat.uniforms.uCutaway.value = cutVal;
      thoraxShellMat.uniforms.uCutaway.value = cutVal;
      sagittalSeam.visible = cut;
      sagittalClipPlane.constant = cut ? 0.0 : 5.0;

      // Smooth camera preset transition
      if (cameraMoveRef.current.active) {
        camera.position.lerp(cameraMoveRef.current.targetPos, 0.085);
        controls.target.lerp(cameraMoveRef.current.targetLook, 0.085);
        if (
          camera.position.distanceTo(cameraMoveRef.current.targetPos) < 0.015 &&
          controls.target.distanceTo(cameraMoveRef.current.targetLook) < 0.015
        ) {
          cameraMoveRef.current.active = false;
        }
      }
      controls.update();

      // 1) Larynx vertical height (-10..+10 mm) + subtle tilt on twang/cry
      const larynxYOffset = (s.larynxHeight / 10) * 0.085;
      larynxGroup.position.y = larynxYOffset;
      thyroidShield.rotation.x = ((s.foldTensionPitch - 220) / 300) * 0.14;

      // Trachea adapts top stretch slightly to remain seamlessly connected to cricoid
      const tracheaStretch = 1 + larynxYOffset * 1.4;
      tracheaGroup.scale.y = tracheaStretch;
      tracheaGroup.position.y = larynxYOffset * 0.45;

      // 2) Arytenoids, vocal folds & false folds
      const closureNorm = s.foldClosure / 100;
      const thickNorm = s.foldThickness / 100;
      const pitchStretch = 1 + ((s.foldTensionPitch - 180) / 340) * 0.22;
      const vibAmp = isAudioRef.current ? 0.008 * (s.subglotticPressure / 14) : 0.002;
      const glottalOsc = Math.sin(elapsed * (isAudioRef.current ? 36 : 8)) * vibAmp;

      for (let idx = 0; idx < 2; idx++) {
        const side = idx === 0 ? -1 : 1;
        const gap = (1 - closureNorm) * 0.026 + Math.abs(glottalOsc);
        arytenoids[idx].position.x = side * (0.024 + (1 - closureNorm) * 0.028);
        arytenoids[idx].rotation.y = side * (1 - closureNorm) * 0.45;

        trueFolds[idx].position.x = side * (0.014 + gap);
        trueFolds[idx].scale.set(0.75 + thickNorm * 0.65, pitchStretch, 0.8 + thickNorm * 0.45);
        trueFolds[idx].rotation.z = side * (0.08 + (1 - closureNorm) * 0.22);

        const falseOffset = 0.048 - (s.falseFolds / 100) * 0.028;
        falseFoldsMeshes[idx].position.x = side * falseOffset;
      }
      trueFoldMat.emissiveIntensity = isAudioRef.current ? 0.72 + Math.sin(elapsed * 24) * 0.18 : 0.45;

      // 3) Tongue XY + Pharynx width + Soft palate + Jaw & Lips
      tongueMesh.position.set(0, 0.115 + s.tongueY * 0.068, 0.255 + s.tongueX * 0.095);
      tongueMesh.scale.set(
        0.95 - s.tongueX * 0.08,
        0.86 + s.tongueY * 0.28,
        0.94 + s.tongueX * 0.14
      );
      tongueMesh.rotation.x = (0.5 - s.tongueY) * 0.28 - (s.tongueX - 0.5) * 0.18;

      const pharynxScale = 0.76 + (s.pharynxWidth / 100) * 0.55 - (s.twang / 100) * 0.14;
      pharynxMesh.scale.set(pharynxScale, 1, pharynxScale);

      // Soft palate drops down/forward into open position when softPalate increases
      softPalateGroup.rotation.x = -0.15 + s.softPalate * 0.68;

      // Lower jaw opening (mouthOpening: 2..22 mm)
      const openNorm = (s.mouthOpening - 2) / 20;
      lowerJawGroup.rotation.x = openNorm * 0.34;
      lowerLipMesh.position.y = -openNorm * 0.052;
      lowerLipMesh.position.z = -openNorm * 0.016 + Math.max(0, s.lipRounding) * 0.032;
      upperLipMesh.position.z = Math.max(0, s.lipRounding) * 0.032;
      const lipWidthScale = 1 - s.lipRounding * 0.26;
      upperLipMesh.scale.x = lipWidthScale;
      lowerLipMesh.scale.x = lipWidthScale;

      // Epiglottis tilts posteriorly on twang (aryepiglottic narrowing)
      epiglottisMesh.rotation.x = 0.42 - (s.twang / 100) * 0.28;

      // 4) Lower Respiratory Lungs & Diaphragm expansion from Subglottic Pressure
      const pressureNorm = (s.subglotticPressure - 2) / 22;
      const breathWave = Math.sin(elapsed * 1.45) * 0.018;
      const lungScaleXZ = 0.94 + pressureNorm * 0.085 + breathWave;
      const lungScaleY = 0.96 + pressureNorm * 0.05 + breathWave * 0.6;
      rightLungMesh.scale.set(lungScaleXZ, lungScaleY, lungScaleXZ);
      leftLungMesh.scale.set(lungScaleXZ, lungScaleY, lungScaleXZ);

      // Diaphragm descends on deep breath/support and pulses subtly
      const diagDrop = -pressureNorm * 0.065 - breathWave * 0.7;
      diaphragmMesh.position.y = -1.5 + diagDrop;
      diaphragmMesh.scale.y = 1.0 - pressureNorm * 0.18;

      // 5) Airflow Particles from Lungs -> Bronchi -> Trachea -> Glottis -> Mouth/Nose
      const flowPos = particleGeom.attributes.position as THREE.BufferAttribute;
      const flowSpeed = 0.22 + pressureNorm * 0.56;
      for (let i = 0; i < particleCount; i++) {
        const meta = particleMeta[i];
        meta.progress += dt * flowSpeed * meta.speedJitter;
        if (meta.progress > 1) {
          meta.progress -= 1;
        }
        const t = meta.progress;
        let px = 0;
        let py = 0;
        let pz = 0;

        if (t < 0.28) {
          // Rising from alveoli through bronchi to carina
          const k = t / 0.28;
          px = meta.side * (0.52 * (1 - k));
          py = -1.36 + k * 0.55;
          pz = 0.03 + k * 0.05;
        } else if (t < 0.56) {
          // Ascending through trachea up to glottis
          const k = (t - 0.28) / 0.28;
          const glottalPinch = k > 0.7 ? 1 - closureNorm * 0.55 : 1;
          px = meta.radialJitterX * glottalPinch;
          py = -0.81 + k * (0.55 + larynxYOffset);
          pz = 0.085 + k * 0.025;
        } else if (t < 0.78) {
          // Pharynx rise behind tongue
          const k = (t - 0.56) / 0.22;
          px = meta.radialJitterX * (0.6 + 0.4 * (pharynxScale - 0.5));
          py = -0.26 + larynxYOffset + k * (0.48 - larynxYOffset);
          pz = 0.11 - k * 0.02;
        } else {
          // Oral exit vs nasal exit (proportional to softPalate)
          const k = (t - 0.78) / 0.22;
          const routeNasal = meta.nasalBranch && s.softPalate > 0.22;
          if (routeNasal) {
            px = meta.radialJitterX * 0.55;
            py = 0.22 + k * 0.16;
            pz = 0.12 + k * 0.44;
          } else {
            px = meta.radialJitterX * (1 - s.lipRounding * 0.3);
            py = 0.21 - k * (0.04 + openNorm * 0.04);
            pz = 0.14 + k * 0.44;
          }
        }

        flowPos.setXYZ(i, px, py, pz + meta.radialJitterZ * (t > 0.3 && t < 0.75 ? 0.5 : 1));
      }
      flowPos.needsUpdate = true;

      // Project anatomical labels cleanly when toggled on (every 3 frames to minimize React renders)
      frameCounter++;
      if (showLabelsRef.current && frameCounter % 3 === 0) {
        const w = renderer.domElement.clientWidth || width;
        const h = renderer.domElement.clientHeight || height;
        const nextPins: LabelProjection[] = ANATOMICAL_PINS.map((pin) => {
          tempVec.set(pin.world[0], pin.world[1], pin.world[2]);
          if (pin.id === 'larynx') tempVec.y += larynxYOffset;
          if (pin.id === 'diaphragm') tempVec.y += diagDrop;
          tempVec.project(camera);
          const visible = tempVec.z < 1 && tempVec.z > -1;
          return {
            id: pin.id,
            title: pin.title,
            x: ((tempVec.x + 1) * 0.5) * w,
            y: ((-tempVec.y + 1) * 0.5) * h,
            visible,
            color: pin.color,
          };
        });
        setLabelPins(nextPins);
      }

      renderer.render(scene, camera);
    };

    applyViewModeMaterials(viewModeRef.current);
    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(300, entry.contentRect.width);
      const h = Math.max(360, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelAutoCam);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine) {
          const item = obj as THREE.Mesh;
          item.geometry?.dispose();
          if (Array.isArray(item.material)) {
            item.material.forEach((m) => m.dispose());
          } else {
            item.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const metrics = computeVocalMetrics(state);
  const formants = computeFormants(state);

  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F17] shadow-2xl sm:h-[580px] lg:h-[630px]">
      {/* 3D WebGL Canvas Mount */}
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Non-overlapping Top Overlay Row: Pitch HUD (left) + View/Camera Toolbar (right) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
        {/* Pitch & Formants HUD */}
        <div className="pointer-events-auto rounded-xl border border-white/10 bg-[#0B0F17]/82 px-3 py-2 backdrop-blur-md">
          <div className="text-xs font-semibold tracking-tight text-white sm:text-sm">
            {metrics.noteLabel}
          </div>
          <div className="mt-0.5 text-[10.5px] text-zinc-400">
            механизм: <span className="text-zinc-200">{metrics.mechanismLabel}</span>
          </div>
          <div className="mt-0.5 font-mono text-[10.5px] text-[#E2A856]">
            F1 {formants.f1} · F2 {formants.f2} · F3 {formants.f3} Гц
          </div>
        </div>

        {/* View & Camera Toolbar */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {/* Render Mode Switcher: Атлас / Неон / Рентген */}
            <div
              role="group"
              aria-label="Режим отображения 3D"
              className="inline-flex items-center rounded-full border border-white/15 bg-[#0F1522]/90 p-0.5 backdrop-blur-md"
            >
              <Layers className="mx-1.5 hidden h-3 w-3 text-zinc-400 sm:block" />
              {VIEW_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeViewMode(m.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    viewMode === m.id
                      ? 'bg-[#E2A856] text-zinc-950 shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Cutaway Toggle (Разрез) */}
            <button
              type="button"
              onClick={() => setCutaway((prev) => !prev)}
              aria-pressed={cutaway}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-colors ${
                cutaway
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border-white/15 bg-[#0F1522]/90 text-zinc-300 hover:text-white'
              }`}
            >
              <Scissors className="h-3 w-3" />
              <span>Разрез</span>
            </button>

            {/* Labels Toggle (Подписи) */}
            <button
              type="button"
              onClick={() => setShowLabels((prev) => !prev)}
              aria-pressed={showLabels}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition-colors ${
                showLabels
                  ? 'border-[#E2A856]/60 bg-[#E2A856]/20 text-[#FDE68A]'
                  : 'border-white/15 bg-[#0F1522]/90 text-zinc-300 hover:text-white'
              }`}
            >
              <Tag className="h-3 w-3" />
              <span className="hidden sm:inline">Подписи</span>
            </button>
          </div>

          {/* Camera Presets Row: Общий / Гортань / Профиль / Сверху */}
          <div
            role="group"
            aria-label="Ракурс камеры"
            className="inline-flex items-center rounded-full border border-white/15 bg-[#0F1522]/90 p-0.5 backdrop-blur-md"
          >
            <Eye className="mx-1.5 h-3 w-3 text-zinc-400" />
            {CAMERA_PRESETS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeCameraPreset(c.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  cameraPreset === c.id
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Projected Anatomical Callouts */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labelPins.map(
            (pin) =>
              pin.visible && (
                <div
                  key={pin.id}
                  style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0F17]/88 px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-zinc-100 shadow-lg backdrop-blur-sm">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: pin.color }}
                    />
                    <span>{pin.title}</span>
                  </div>
                </div>
              )
          )}
        </div>
      )}
    </div>
  );
}
