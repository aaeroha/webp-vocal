import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Eye, Layers, Scissors } from 'lucide-react';
import { AnatomicalLegend, AnatomicalLegendMobile } from './AnatomicalLegend';
import {
  createDiaphragmGeometry,
  createHardPalateGeometry,
  createNasalChamberGeometry,
  createThoraxEnvelopeGeometry,
  createTongueGeometry,
} from './anatomyGeometry';
import {
  ANATOMICAL_ORGANS,
  CAMERA_PRESETS,
  computeFormants,
  computeVocalMetrics,
  VIEW_MODES,
} from './constants';
import type {
  CameraPreset,
  OrganId,
  ViewMode,
  VocalApparatusState,
} from './types';

interface VocalScene3DProps {
  state: VocalApparatusState;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  cameraPreset: CameraPreset;
  onChangeCameraPreset: (preset: CameraPreset) => void;
  isAudioPlaying: boolean;
}

interface OrganRenderRecord {
  id: OrganId;
  colorHex: number;
  emissiveHex: number;
  baseEmissiveHex: number;
  atlasOpacity: number;
  xrayOpacity: number;
  neonWireframe: boolean;
  anchorTarget: THREE.Object3D;
  materials: THREE.MeshPhysicalMaterial[];
}

const CAMERA_TARGETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  // Negative target offsets keep the 3D body clear of the left anatomical legend on desktop
  general: { pos: [0.16, -0.34, 4.95], target: [-0.26, -0.44, 0.06] },
  larynx: { pos: [0.22, -0.26, 0.92], target: [-0.08, -0.3, 0.08] },
  profile: { pos: [-4.25, -0.3, 0.06], target: [0, -0.38, -0.24] },
  top: { pos: [0, 1.55, 0.28], target: [-0.08, -0.28, 0.1] },
};

function createShellFresnelMaterial(fadeMode: 'head' | 'thorax'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(0x162944) },
      uRimColor: { value: new THREE.Color(0x5ea2e8) },
      uBaseAlpha: { value: 0.055 },
      uRimAlpha: { value: 0.5 },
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
            float fresnel = pow(1.0 - ndotv, 2.25);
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
            float topFade = 1.0 - smoothstep(-0.82, -0.52, vLocalPos.y);
            float bottomFade = smoothstep(-1.92, -1.68, vLocalPos.y);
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

function mapLungsLarynxNodeToOrganId(nodeName: string): OrganId {
  if (/Epiglottis|Hyoid|Thyrohyoid/i.test(nodeName)) return 'epiglottis';
  if (/Thyroid|Cricoid/i.test(nodeName)) return 'larynx';
  if (/Lungs/i.test(nodeName)) return 'lungs';
  return 'trachea';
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
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef<VocalApparatusState>(state);
  const viewModeRef = useRef<ViewMode>(viewMode);
  const isAudioRef = useRef<boolean>(isAudioPlaying);

  const [cutaway, setCutaway] = useState(true);
  const cutawayRef = useRef(true);

  const [hoveredOrgan, setHoveredOrgan] = useState<OrganId | null>(null);
  const [pinnedOrgan, setPinnedOrgan] = useState<OrganId | null>(null);
  const hoveredOrganRef = useRef<OrganId | null>(null);
  const pinnedOrganRef = useRef<OrganId | null>(null);

  const legendItemRefs = useRef<Partial<Record<OrganId, HTMLButtonElement | null>>>({});
  const leaderSvgRef = useRef<SVGSVGElement | null>(null);
  const leaderPathRef = useRef<SVGPathElement | null>(null);
  const leaderGlowPathRef = useRef<SVGPathElement | null>(null);
  const leaderDotOuterRef = useRef<SVGCircleElement | null>(null);
  const leaderDotInnerRef = useRef<SVGCircleElement | null>(null);

  const registerItemRef = useCallback((id: OrganId, el: HTMLButtonElement | null) => {
    legendItemRefs.current[id] = el;
  }, []);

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
  hoveredOrganRef.current = hoveredOrgan;
  pinnedOrganRef.current = pinnedOrgan;

  useEffect(() => {
    const cfg = CAMERA_TARGETS[cameraPreset];
    cameraMoveRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...cfg.pos),
      targetLook: new THREE.Vector3(...cfg.target),
    };
  }, [cameraPreset]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const overlayContainer = containerRef.current;
    if (!host || !overlayContainer) return;

    const width = host.clientWidth || 720;
    const height = host.clientHeight || 620;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.08, 30);
    camera.position.set(...CAMERA_TARGETS.general.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-сцена голосового аппарата');
    renderer.domElement.setAttribute('role', 'img');
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.general.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 0.52;
    controls.maxDistance = 7.8;
    controls.update();

    const cancelAutoCam = () => {
      cameraMoveRef.current.active = false;
    };
    controls.addEventListener('start', cancelAutoCam);

    // Lighting
    const ambient = new THREE.AmbientLight(0xe0ecff, 0.72);
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x0f172a, 0.6);
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.4);
    keyLight.position.set(-1.6, 2.3, 2.8);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(2.4, 0.8, -2.1);
    const chestFill = new THREE.PointLight(0x10b981, 0.65, 5.5);
    chestFill.position.set(0, -1.1, 1.3);
    scene.add(ambient, hemi, keyLight, rimLight, chestFill);

    // Sagittal cutaway clipping plane (keeps x >= 0 when cutaway = true)
    const sagittalClipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Track pickable meshes & organ material registry
    const pickableMeshes: THREE.Mesh[] = [];
    const organRecords = new Map<OrganId, OrganRenderRecord>();

    const ensureOrganRecord = (
      id: OrganId,
      anchorTarget: THREE.Object3D,
      defaults: {
        colorHex?: number;
        baseEmissiveHex?: number;
        atlasOpacity?: number;
        xrayOpacity?: number;
        neonWireframe?: boolean;
      } = {}
    ): OrganRenderRecord => {
      const existing = organRecords.get(id);
      if (existing) return existing;
      const info = ANATOMICAL_ORGANS.find((o) => o.id === id);
      const rec: OrganRenderRecord = {
        id,
        colorHex: defaults.colorHex ?? info?.emissiveHex ?? 0x94a3b8,
        emissiveHex: info?.emissiveHex ?? 0x38bdf8,
        baseEmissiveHex: defaults.baseEmissiveHex ?? 0x1e293b,
        atlasOpacity: defaults.atlasOpacity ?? 0.85,
        xrayOpacity: defaults.xrayOpacity ?? 0.25,
        neonWireframe: defaults.neonWireframe ?? true,
        anchorTarget,
        materials: [],
      };
      organRecords.set(id, rec);
      return rec;
    };

    const registerOrganMesh = (
      id: OrganId,
      mesh: THREE.Mesh,
      mat: THREE.MeshPhysicalMaterial,
      anchorTarget: THREE.Object3D,
      defaults?: Parameters<typeof ensureOrganRecord>[2]
    ) => {
      mesh.userData.organId = id;
      pickableMeshes.push(mesh);
      const rec = ensureOrganRecord(id, anchorTarget, defaults);
      rec.materials.push(mat);
    };

    // ------------------------------------------------------------------
    // 1. OUTER HEAD & TORSO SHELL + CERVICAL/THORACIC SPINE
    // ------------------------------------------------------------------
    const headShellMat = createShellFresnelMaterial('head');
    const thoraxShellMat = createShellFresnelMaterial('thorax');

    const thoraxMesh = new THREE.Mesh(createThoraxEnvelopeGeometry(), thoraxShellMat);
    thoraxMesh.renderOrder = 6;
    rootGroup.add(thoraxMesh);

    const sagittalSeam = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1.05, 0.04),
        new THREE.Vector3(0, 0.62, 0.56),
        new THREE.Vector3(0, 0.22, 0.58),
        new THREE.Vector3(0, -0.38, 0.26),
        new THREE.Vector3(0, -1.88, 0.4),
      ]),
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.36 })
    );
    rootGroup.add(sagittalSeam);

    // Subtle vertebral column reference behind pharynx & lungs
    const spineMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6d1c4,
      emissive: 0x1e293b,
      emissiveIntensity: 0.16,
      roughness: 0.55,
      transparent: true,
      opacity: 0.45,
      clippingPlanes: [sagittalClipPlane],
    });
    const spineGroup = new THREE.Group();
    for (let v = 0; v < 17; v++) {
      const vy = 0.24 - v * 0.112;
      const vz = v < 6 ? -0.15 - v * 0.024 : -0.3;
      const rad = v < 6 ? 0.042 : 0.052;
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, 0.072, 12), spineMat);
      vert.position.set(0, vy, vz);
      spineGroup.add(vert);
    }
    rootGroup.add(spineGroup);

    // ------------------------------------------------------------------
    // 2. LOAD REAL GLB SCANS: LeePerrySmith.glb + skull.glb + lungs_larynx.glb
    // ------------------------------------------------------------------
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('./draco/gltf/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let isDisposed = false;

    // 2a. LeePerrySmith Head Silhouette
    gltfLoader.load(
      './models/LeePerrySmith.glb',
      (gltf) => {
        if (isDisposed) {
          gltf.scene.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
          });
          return;
        }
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
        const fallback = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 20), thoraxShellMat);
        fallback.scale.set(0.86, 1.15, 0.96);
        fallback.position.set(0, 0.56, 0.08);
        rootGroup.add(fallback);
      }
    );

    // 2b. Vladimir Petkovic CC0 Skull (compressed) aligned inside head envelope
    let skullMat: THREE.MeshPhysicalMaterial | null = null;
    gltfLoader.load(
      './models/skull.glb',
      (gltf) => {
        if (isDisposed) {
          gltf.scene.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
          });
          return;
        }
        let extractedAoMap: THREE.Texture | null = null;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const srcMat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (srcMat?.aoMap) extractedAoMap = srcMat.aoMap;
          }
        });
        skullMat = new THREE.MeshPhysicalMaterial({
          color: 0xc8c4b9,
          emissive: 0x1a2535,
          emissiveIntensity: 0.1,
          roughness: 0.55,
          metalness: 0.02,
          aoMap: extractedAoMap,
          aoMapIntensity: 0.4,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
          side: THREE.DoubleSide,
          clippingPlanes: [sagittalClipPlane],
        });
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.material = skullMat!;
            m.renderOrder = 3;
          }
        });
        gltf.scene.scale.setScalar(4.0);
        gltf.scene.position.set(0, 0.04, 0.02);
        rootGroup.add(gltf.scene);
      }
    );

    // Groups for movable larynx, stretchable trachea, expandable lungs
    const larynxMovableGroup = new THREE.Group();
    const epiglottisAnchor = new THREE.Group();
    const thyroidAnchor = new THREE.Group();
    const tracheaPivot = new THREE.Group();
    tracheaPivot.position.set(0, -0.79, 0);
    const lungsPivot = new THREE.Group();
    lungsPivot.position.set(0.035, -1.163, 0.074);

    rootGroup.add(larynxMovableGroup, tracheaPivot, lungsPivot);

    // 2c. High-precision Lungs, Trachea & Larynx scan (slung2 CC-BY-4.0, optimized)
    gltfLoader.load('./models/lungs_larynx.glb', (gltf) => {
      if (isDisposed) {
        gltf.scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry?.dispose();
        });
        return;
      }

      const nodesToPlace: { node: THREE.Object3D; organId: OrganId; name: string }[] = [];
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          nodesToPlace.push({
            node: obj,
            organId: mapLungsLarynxNodeToOrganId(obj.name),
            name: obj.name,
          });
        }
      });

      const SCALE = 1.0;
      const X_SHIFT = -0.134;
      const Y_SHIFT = -1.30;
      const Z_SHIFT = -0.055;

      for (const { node, organId, name } of nodesToPlace) {
        const mesh = node as THREE.Mesh;
        const origMat = mesh.material as THREE.MeshStandardMaterial;

        const baseColors: Record<OrganId, { col: number; em: number; op: number; xrOp: number }> = {
          epiglottis: { col: 0xf59e0b, em: 0x78350f, op: 0.9, xrOp: 0.34 },
          larynx: { col: 0xea580c, em: 0x9a3412, op: 0.84, xrOp: 0.3 },
          trachea: { col: 0x14b8a6, em: 0x0f766e, op: 0.86, xrOp: 0.28 },
          lungs: { col: 0x10b981, em: 0x064e3b, op: 0.72, xrOp: 0.2 },
          nasal: { col: 0xfacc15, em: 0x854d0e, op: 0.52, xrOp: 0.25 },
          oral: { col: 0xf97316, em: 0x9a3412, op: 0.82, xrOp: 0.28 },
          velum: { col: 0xc084fc, em: 0x6b21a8, op: 0.9, xrOp: 0.32 },
          tongue: { col: 0xe11d48, em: 0x881337, op: 0.94, xrOp: 0.34 },
          pharynx: { col: 0x0284c7, em: 0x075985, op: 0.34, xrOp: 0.16 },
          folds: { col: 0xfef08a, em: 0xf59e0b, op: 0.96, xrOp: 0.45 },
          diaphragm: { col: 0x0d9488, em: 0x065f46, op: 0.84, xrOp: 0.28 },
        };

        const cfg = baseColors[organId];
        const mat = new THREE.MeshPhysicalMaterial({
          color: origMat?.map ? 0xffffff : organId === 'trachea' && /Ring|Carinal/i.test(name) ? 0xd1fae5 : cfg.col,
          map: origMat?.map ?? null,
          emissive: cfg.em,
          emissiveIntensity: 0.28,
          roughness: organId === 'lungs' ? 0.55 : 0.36,
          metalness: 0.04,
          transparent: true,
          opacity: cfg.op,
          side: THREE.DoubleSide,
          depthWrite: organId !== 'lungs',
          clippingPlanes: [sagittalClipPlane],
        });
        mesh.material = mat;

        // Place into anatomical container keeping exact world alignment
        if (organId === 'epiglottis' || organId === 'larynx') {
          mesh.scale.setScalar(SCALE);
          mesh.position.set(X_SHIFT, Y_SHIFT, Z_SHIFT);
          larynxMovableGroup.add(mesh);

          if (/Epiglottis/i.test(name)) {
            epiglottisAnchor.position.set(0, -0.25, 0.11);
            larynxMovableGroup.add(epiglottisAnchor);
          }
          if (/Thyroid_Cartilage/i.test(name)) {
            thyroidAnchor.position.set(0, -0.31, 0.1);
            larynxMovableGroup.add(thyroidAnchor);
          }
          registerOrganMesh(
            organId,
            mesh,
            mat,
            organId === 'epiglottis' ? epiglottisAnchor : thyroidAnchor,
            {
              colorHex: cfg.col,
              baseEmissiveHex: cfg.em,
              atlasOpacity: cfg.op,
              xrayOpacity: cfg.xrOp,
            }
          );
        } else if (organId === 'trachea') {
          mesh.scale.setScalar(SCALE);
          mesh.position.set(X_SHIFT, Y_SHIFT + 0.79, Z_SHIFT);
          tracheaPivot.add(mesh);
          registerOrganMesh('trachea', mesh, mat, tracheaPivot, {
            colorHex: cfg.col,
            baseEmissiveHex: cfg.em,
            atlasOpacity: cfg.op,
            xrayOpacity: cfg.xrOp,
          });
        } else {
          // Lungs positioned around pulmonary hilum pivot
          mesh.scale.setScalar(SCALE);
          mesh.position.set(X_SHIFT - 0.035, Y_SHIFT + 1.163, Z_SHIFT - 0.074);
          lungsPivot.add(mesh);
          registerOrganMesh('lungs', mesh, mat, lungsPivot, {
            colorHex: cfg.col,
            baseEmissiveHex: cfg.em,
            atlasOpacity: cfg.op,
            xrayOpacity: cfg.xrOp,
          });
        }
      }
    });

    // Fallback anchors for larynx/epiglottis/trachea/lungs before async load completes
    epiglottisAnchor.position.set(0, -0.25, 0.11);
    thyroidAnchor.position.set(0, -0.31, 0.1);
    larynxMovableGroup.add(epiglottisAnchor, thyroidAnchor);

    // ------------------------------------------------------------------
    // 3. SCULPTED MOVABLE ORGANS (NOT IN SCANS)
    // ------------------------------------------------------------------
    // 3a. Nasal cavity & sinuses (clipped cleanly on -X during cutaway)
    const nasalMat = new THREE.MeshPhysicalMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.34,
      roughness: 0.34,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [sagittalClipPlane],
    });
    const nasalGroup = new THREE.Group();
    const nasalChamber = new THREE.Mesh(createNasalChamberGeometry(), nasalMat);
    nasalChamber.position.set(0, 0.38, 0.44);
    nasalGroup.add(nasalChamber);
    registerOrganMesh('nasal', nasalChamber, nasalMat, nasalChamber, {
      colorHex: 0xeab308,
      baseEmissiveHex: 0x854d0e,
      atlasOpacity: 0.52,
      xrayOpacity: 0.25,
    });

    for (const side of [-1, 1] as const) {
      const fSinus = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), nasalMat);
      fSinus.scale.set(0.85, 1.1, 0.65);
      fSinus.position.set(side * 0.068, 0.54, 0.48);
      const mSinus = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), nasalMat);
      mSinus.scale.set(0.95, 0.85, 0.9);
      mSinus.position.set(side * 0.138, 0.32, 0.4);
      nasalGroup.add(fSinus, mSinus);
      registerOrganMesh('nasal', fSinus, nasalMat, nasalChamber);
      registerOrganMesh('nasal', mSinus, nasalMat, nasalChamber);
    }
    rootGroup.add(nasalGroup);

    // 3b. Oral cavity & Hard palate
    const oralMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb923c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.24,
      roughness: 0.38,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      clippingPlanes: [sagittalClipPlane],
    });
    const hardPalateMesh = new THREE.Mesh(createHardPalateGeometry(), oralMat);
    hardPalateMesh.position.set(0, 0.225, 0.31);
    rootGroup.add(hardPalateMesh);
    registerOrganMesh('oral', hardPalateMesh, oralMat, hardPalateMesh, {
      colorHex: 0xfb923c,
      baseEmissiveHex: 0x9a3412,
      atlasOpacity: 0.82,
      xrayOpacity: 0.26,
    });

    // Sculpted articulating Upper & Lower Lips
    const lipMat = new THREE.MeshPhysicalMaterial({
      color: 0xf472b6,
      emissive: 0x9d174d,
      emissiveIntensity: 0.25,
      roughness: 0.36,
      transparent: true,
      opacity: 0.9,
      clippingPlanes: [sagittalClipPlane],
    });
    const upperLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.205, 0.46),
      new THREE.Vector3(-0.032, 0.22, 0.51),
      new THREE.Vector3(0, 0.216, 0.522),
      new THREE.Vector3(0.032, 0.22, 0.51),
      new THREE.Vector3(0.072, 0.205, 0.46),
    ]);
    const upperLipMesh = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 18, 0.015, 10, false), lipMat);
    const lowerLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.165, 0.46),
      new THREE.Vector3(-0.03, 0.154, 0.506),
      new THREE.Vector3(0, 0.152, 0.516),
      new THREE.Vector3(0.03, 0.154, 0.506),
      new THREE.Vector3(0.07, 0.165, 0.46),
    ]);
    const lowerLipMesh = new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 18, 0.016, 10, false), lipMat);
    rootGroup.add(upperLipMesh, lowerLipMesh);
    registerOrganMesh('oral', upperLipMesh, lipMat, hardPalateMesh);
    registerOrganMesh('oral', lowerLipMesh, lipMat, hardPalateMesh);

    // 3c. Soft palate / velum pivot
    const velumMat = new THREE.MeshPhysicalMaterial({
      color: 0xc084fc,
      emissive: 0x6b21a8,
      emissiveIntensity: 0.34,
      roughness: 0.36,
      transparent: true,
      opacity: 0.9,
      clippingPlanes: [sagittalClipPlane],
    });
    const softPalateGroup = new THREE.Group();
    softPalateGroup.position.set(0, 0.235, 0.195);
    const softPalateMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.088, 8, 16), velumMat);
    softPalateMesh.scale.set(1.45, 1.0, 0.36);
    softPalateMesh.rotation.x = 1.15;
    softPalateMesh.position.set(0, -0.014, -0.044);
    softPalateGroup.add(softPalateMesh);
    rootGroup.add(softPalateGroup);
    registerOrganMesh('velum', softPalateMesh, velumMat, softPalateMesh, {
      colorHex: 0xc084fc,
      baseEmissiveHex: 0x6b21a8,
      atlasOpacity: 0.9,
      xrayOpacity: 0.32,
    });

    // 3d. Pharynx muscular airway wall (extended to trachea junction)
    const pharynxMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x075985,
      emissiveIntensity: 0.32,
      roughness: 0.38,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [sagittalClipPlane],
    });
    const pharynxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.22),
      new THREE.Vector3(0, 0.31, 0.1),
      new THREE.Vector3(0, 0.11, 0.075),
      new THREE.Vector3(0, -0.11, 0.085),
      new THREE.Vector3(0, -0.27, 0.085),
      new THREE.Vector3(0, -0.39, 0.09),
    ]);
    const pharynxMesh = new THREE.Mesh(new THREE.TubeGeometry(pharynxCurve, 32, 0.084, 20, false), pharynxMat);
    rootGroup.add(pharynxMesh);
    registerOrganMesh('pharynx', pharynxMesh, pharynxMat, pharynxMesh, {
      colorHex: 0x0284c7,
      baseEmissiveHex: 0x075985,
      atlasOpacity: 0.34,
      xrayOpacity: 0.16,
    });

    // 3d-bis. Nasopharyngeal passage connecting nasal cavity → pharynx top
    const nasopharynxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0.34),
      new THREE.Vector3(0, 0.36, 0.26),
      new THREE.Vector3(0, 0.40, 0.22),
    ]);
    const nasopharynxMesh = new THREE.Mesh(
      new THREE.TubeGeometry(nasopharynxCurve, 12, 0.055, 16, false),
      pharynxMat
    );
    rootGroup.add(nasopharynxMesh);
    registerOrganMesh('nasal', nasopharynxMesh, pharynxMat, nasalChamber);

    // 3e. Movable 3D Tongue
    const tongueMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.32,
      roughness: 0.38,
      transparent: true,
      opacity: 0.94,
      clippingPlanes: [sagittalClipPlane],
    });
    const tongueMesh = new THREE.Mesh(createTongueGeometry(), tongueMat);
    tongueMesh.position.set(0, 0.14, 0.3);
    rootGroup.add(tongueMesh);
    registerOrganMesh('tongue', tongueMesh, tongueMat, tongueMesh, {
      colorHex: 0xe11d48,
      baseEmissiveHex: 0x881337,
      atlasOpacity: 0.94,
      xrayOpacity: 0.34,
    });

    // 3f. Vocal Folds & Arytenoids inside Scanned Thyroid Cartilage
    const foldsGroupAnchor = new THREE.Group();
    foldsGroupAnchor.position.set(0, -0.3, 0.095);
    larynxMovableGroup.add(foldsGroupAnchor);

    const trueFoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.56,
      roughness: 0.26,
      transparent: true,
      opacity: 0.96,
      clippingPlanes: [sagittalClipPlane],
    });
    const aryMat = new THREE.MeshPhysicalMaterial({
      color: 0xfde68a,
      emissive: 0x92400e,
      emissiveIntensity: 0.28,
      roughness: 0.38,
      transparent: true,
      opacity: 0.88,
      clippingPlanes: [sagittalClipPlane],
    });
    const arytenoids: THREE.Mesh[] = [];
    const trueFolds: THREE.Mesh[] = [];
    for (const side of [-1, 1] as const) {
      const ary = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.044, 10), aryMat);
      ary.position.set(side * 0.028, -0.3, 0.035);
      larynxMovableGroup.add(ary);
      arytenoids.push(ary);

      const tFold = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.098, 8, 14), trueFoldMat);
      tFold.rotation.x = Math.PI / 2;
      tFold.rotation.z = side * 0.16;
      tFold.position.set(side * 0.018, -0.3, 0.095);
      larynxMovableGroup.add(tFold);
      trueFolds.push(tFold);
      registerOrganMesh('folds', tFold, trueFoldMat, foldsGroupAnchor, {
        colorHex: 0xfef3c7,
        baseEmissiveHex: 0xf59e0b,
        atlasOpacity: 0.96,
        xrayOpacity: 0.45,
      });
    }

    // 3g. Muscular Dome Diaphragm hugging the base of the scanned Lungs
    const diaphragmMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d9488,
      emissive: 0x065f46,
      emissiveIntensity: 0.36,
      roughness: 0.42,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      clippingPlanes: [sagittalClipPlane],
    });
    const diaphragmMesh = new THREE.Mesh(createDiaphragmGeometry(), diaphragmMat);
    diaphragmMesh.position.set(0.035, -1.60, 0.07);
    rootGroup.add(diaphragmMesh);
    registerOrganMesh('diaphragm', diaphragmMesh, diaphragmMat, diaphragmMesh, {
      colorHex: 0x0d9488,
      baseEmissiveHex: 0x065f46,
      atlasOpacity: 0.82,
      xrayOpacity: 0.28,
    });

    // ------------------------------------------------------------------
    // 4. ANIMATED AIRFLOW PARTICLES (LUNGS -> TRACHEA -> GLOTTIS -> TRACT)
    // ------------------------------------------------------------------
    const particleCount = 150;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleMeta = Array.from({ length: particleCount }, (_, i) => ({
      progress: i / particleCount + Math.random() * 0.04,
      side: i % 2 === 0 ? -1 : 1,
      speedJitter: 0.85 + Math.random() * 0.35,
      radialJitterX: (Math.random() - 0.5) * 0.045,
      radialJitterZ: (Math.random() - 0.5) * 0.038,
      nasalBranch: i % 5 === 0,
    }));

    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.032,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    rootGroup.add(new THREE.Points(particleGeom, particleMat));

    // ------------------------------------------------------------------
    // 5. RAYCASTER BIDIRECTIONAL 3D HOVER & CLICK PICKING
    // ------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };

    const pickOrganAtClientXY = (clientX: number, clientY: number): OrganId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      const cutActive = cutawayRef.current;

      for (const hit of hits) {
        const mesh = hit.object as THREE.Mesh;
        const mat = mesh.material as THREE.Material;
        if (cutActive && mat.clippingPlanes && hit.point.x < -0.002) {
          continue;
        }
        const organId = mesh.userData.organId as OrganId | undefined;
        if (organId) return organId;
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const found = pickOrganAtClientXY(e.clientX, e.clientY);
      renderer.domElement.style.cursor = found ? 'pointer' : 'grab';
      if (found !== hoveredOrganRef.current) {
        hoveredOrganRef.current = found;
        setHoveredOrgan(found);
      }
    };

    const handlePointerLeave = () => {
      if (hoveredOrganRef.current !== null) {
        hoveredOrganRef.current = null;
        setHoveredOrgan(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownXY.x;
      const dy = e.clientY - pointerDownXY.y;
      if (dx * dx + dy * dy > 36) return; // ignore camera orbit drags
      const found = pickOrganAtClientXY(e.clientX, e.clientY);
      if (found) {
        setPinnedOrgan((prev) => (prev === found ? null : found));
      } else {
        setPinnedOrgan(null);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerleave', handlePointerLeave);
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointerup', handlePointerUp);

    // ------------------------------------------------------------------
    // 6. VIEW MODE STYLING + HIGHLIGHT SYNC HELPER
    // ------------------------------------------------------------------
    const applyModeAndHighlight = (mode: ViewMode, activeOrganId: OrganId | null, elapsed: number) => {
      if (mode === 'atlas') {
        scene.background = new THREE.Color(0x0b0f17);
        headShellMat.uniforms.uBaseColor.value.setHex(0x162944);
        headShellMat.uniforms.uRimColor.value.setHex(0x5ea2e8);
        headShellMat.uniforms.uBaseAlpha.value = 0.02;
        headShellMat.uniforms.uRimAlpha.value = 0.14;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x132540);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0x589ee5);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.015;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.12;

        particleMat.color.setHex(0x38bdf8);
        particleMat.opacity = 0.58;
        particleMat.size = 0.03;
      } else if (mode === 'neon') {
        scene.background = new THREE.Color(0x060911);
        headShellMat.uniforms.uBaseColor.value.setHex(0x0b1120);
        headShellMat.uniforms.uRimColor.value.setHex(0x22d3ee);
        headShellMat.uniforms.uBaseAlpha.value = 0.01;
        headShellMat.uniforms.uRimAlpha.value = 0.18;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x0b1120);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0x34d399);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.01;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.16;

        particleMat.color.setHex(0xf472b6);
        particleMat.opacity = 0.92;
        particleMat.size = 0.036;
      } else {
        scene.background = new THREE.Color(0x070d16);
        headShellMat.uniforms.uBaseColor.value.setHex(0x1e3a5f);
        headShellMat.uniforms.uRimColor.value.setHex(0xe0f2fe);
        headShellMat.uniforms.uBaseAlpha.value = 0.015;
        headShellMat.uniforms.uRimAlpha.value = 0.16;

        thoraxShellMat.uniforms.uBaseColor.value.setHex(0x1e3a5f);
        thoraxShellMat.uniforms.uRimColor.value.setHex(0xbae6fd);
        thoraxShellMat.uniforms.uBaseAlpha.value = 0.012;
        thoraxShellMat.uniforms.uRimAlpha.value = 0.14;

        particleMat.color.setHex(0x7dd3fc);
        particleMat.opacity = 0.96;
        particleMat.size = 0.04;
      }

      // Attenuate skull slightly when highlighting interior oral/nasal/pharynx structures
      if (skullMat) {
        const cranialSelected =
          activeOrganId === 'nasal' ||
          activeOrganId === 'oral' ||
          activeOrganId === 'velum' ||
          activeOrganId === 'tongue' ||
          activeOrganId === 'pharynx';
        skullMat.wireframe = mode === 'neon';
        skullMat.opacity =
          mode === 'xray'
            ? cranialSelected
              ? 0.06
              : 0.1
            : cranialSelected
              ? 0.08
              : 0.12;
      }

      const audioPulse = isAudioRef.current ? 0.16 * Math.sin(elapsed * 22) : 0;

      for (const rec of organRecords.values()) {
        const isHighlighted = activeOrganId === rec.id;
        const isDimmed = Boolean(activeOrganId && !isHighlighted);

        const baseOp = mode === 'xray' ? rec.xrayOpacity : mode === 'neon' ? Math.min(0.85, rec.atlasOpacity) : rec.atlasOpacity;
        const targetOp = isHighlighted
          ? Math.min(0.98, baseOp + 0.22)
          : isDimmed
            ? Math.max(0.1, baseOp * 0.34)
            : baseOp;

        const baseEmIntensity =
          rec.id === 'folds'
            ? (isAudioRef.current ? 0.74 : 0.46) + audioPulse
            : mode === 'neon'
              ? 0.72
              : mode === 'xray'
                ? 0.45
                : 0.28;

        for (const mat of rec.materials) {
          mat.wireframe = mode === 'neon' && rec.neonWireframe;
          mat.opacity = targetOp;
          if (isHighlighted) {
            mat.emissive.setHex(rec.emissiveHex);
            mat.emissiveIntensity = mode === 'xray' ? 1.25 : 0.92;
          } else {
            mat.emissive.setHex(rec.baseEmissiveHex);
            mat.emissiveIntensity = isDimmed ? baseEmIntensity * 0.25 : baseEmIntensity;
          }
        }
      }
    };

    // ------------------------------------------------------------------
    // 7. ANIMATION LOOP + 60FPS SVG LEADER LINE PROJECTION
    // ------------------------------------------------------------------
    const startTime = performance.now();
    let prevTime = startTime;
    let animId = 0;
    const tmpBox = new THREE.Box3();
    const tmpAnchorVec = new THREE.Vector3();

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
      const activeOrganId = hoveredOrganRef.current ?? pinnedOrganRef.current;

      // Sync sagittal cutaway plane
      headShellMat.uniforms.uCutaway.value = cut ? 1.0 : 0.0;
      thoraxShellMat.uniforms.uCutaway.value = cut ? 1.0 : 0.0;
      sagittalSeam.visible = cut;
      sagittalClipPlane.constant = cut ? 0.0 : 5.0;

      // Apply modes & hover/pin highlights smoothly
      applyModeAndHighlight(mode, activeOrganId, elapsed);

      // Camera preset smoothing
      if (cameraMoveRef.current.active) {
        camera.position.lerp(cameraMoveRef.current.targetPos, 0.09);
        controls.target.lerp(cameraMoveRef.current.targetLook, 0.09);
        if (
          camera.position.distanceTo(cameraMoveRef.current.targetPos) < 0.015 &&
          controls.target.distanceTo(cameraMoveRef.current.targetLook) < 0.015
        ) {
          cameraMoveRef.current.active = false;
        }
      }
      controls.update();

      // 1) Larynx vertical travel & Trachea seamless stretch
      const larynxYOffset = (s.larynxHeight / 10) * 0.09;
      larynxMovableGroup.position.y = larynxYOffset;
      tracheaPivot.scale.y = 1 + larynxYOffset * 1.35;

      // 2) Vocal folds mechanics
      const closureNorm = s.foldClosure / 100;
      const thickNorm = s.foldThickness / 100;
      const pitchStretch = 1 + ((s.foldTensionPitch - 180) / 340) * 0.22;
      const vibAmp = isAudioRef.current ? 0.008 * (s.subglotticPressure / 14) : 0.002;
      const glottalOsc = Math.sin(elapsed * (isAudioRef.current ? 36 : 8)) * vibAmp;

      for (let idx = 0; idx < 2; idx++) {
        const side = idx === 0 ? -1 : 1;
        const gap = (1 - closureNorm) * 0.022 + Math.abs(glottalOsc);
        arytenoids[idx].position.x = side * (0.02 + (1 - closureNorm) * 0.022);
        arytenoids[idx].rotation.y = side * (1 - closureNorm) * 0.45;
        trueFolds[idx].position.x = side * (0.012 + gap);
        trueFolds[idx].scale.set(0.75 + thickNorm * 0.65, pitchStretch, 0.8 + thickNorm * 0.45);
        trueFolds[idx].rotation.z = side * (0.08 + (1 - closureNorm) * 0.2);
      }

      // 3) Tongue, Soft Palate, Pharynx, Lips articulation
      tongueMesh.position.set(0, 0.125 + s.tongueY * 0.068, 0.255 + s.tongueX * 0.095);
      tongueMesh.scale.set(
        0.95 - s.tongueX * 0.08,
        0.86 + s.tongueY * 0.28,
        0.94 + s.tongueX * 0.14
      );
      tongueMesh.rotation.x = (0.5 - s.tongueY) * 0.28 - (s.tongueX - 0.5) * 0.18;

      const pharynxScale = 0.78 + (s.pharynxWidth / 100) * 0.52 - (s.twang / 100) * 0.14;
      pharynxMesh.scale.set(pharynxScale, 1, pharynxScale);
      softPalateGroup.rotation.x = -0.15 + s.softPalate * 0.68;

      const openNorm = (s.mouthOpening - 2) / 20;
      lowerLipMesh.position.y = -openNorm * 0.052;
      lowerLipMesh.position.z = -openNorm * 0.016 + Math.max(0, s.lipRounding) * 0.032;
      upperLipMesh.position.z = Math.max(0, s.lipRounding) * 0.032;
      const lipWidthScale = 1 - s.lipRounding * 0.26;
      upperLipMesh.scale.x = lipWidthScale;
      lowerLipMesh.scale.x = lipWidthScale;

      // 4) Scanned Lungs expansion & Diaphragm dome descent on Subglottic Pressure
      const pressureNorm = (s.subglotticPressure - 2) / 22;
      const breathWave = Math.sin(elapsed * 1.45) * 0.016;
      const lungScaleXZ = 0.96 + pressureNorm * 0.08 + breathWave;
      const lungScaleY = 0.97 + pressureNorm * 0.055 + breathWave * 0.6;
      lungsPivot.scale.set(lungScaleXZ, lungScaleY, lungScaleXZ);

      const diagDrop = -pressureNorm * 0.068 - breathWave * 0.7;
      diaphragmMesh.position.y = -1.60 + diagDrop;
      diaphragmMesh.scale.y = 1.0 - pressureNorm * 0.18;

      // 5) Airflow Particles through bronchi -> trachea -> vocal folds -> oral/nasal tract
      const flowPos = particleGeom.attributes.position as THREE.BufferAttribute;
      const flowSpeed = 0.24 + pressureNorm * 0.55;
      for (let i = 0; i < particleCount; i++) {
        const meta = particleMeta[i];
        meta.progress += dt * flowSpeed * meta.speedJitter;
        if (meta.progress > 1) meta.progress -= 1;

        const t = meta.progress;
        let px = 0;
        let py = 0;
        let pz = 0;

        if (t < 0.28) {
          const k = t / 0.28;
          px = meta.side * (0.45 * (1 - k));
          py = -1.48 + k * 0.46;
          pz = 0.04 + k * 0.03;
        } else if (t < 0.56) {
          const k = (t - 0.28) / 0.28;
          const glottalPinch = k > 0.7 ? 1 - closureNorm * 0.55 : 1;
          px = meta.radialJitterX * glottalPinch;
          py = -1.02 + k * (0.72 + larynxYOffset);
          pz = 0.06 + k * 0.035;
        } else if (t < 0.78) {
          const k = (t - 0.56) / 0.22;
          px = meta.radialJitterX * (0.6 + 0.4 * (pharynxScale - 0.5));
          py = -0.3 + larynxYOffset + k * (0.52 - larynxYOffset);
          pz = 0.095;
        } else {
          const k = (t - 0.78) / 0.22;
          const routeNasal = meta.nasalBranch && s.softPalate > 0.22;
          if (routeNasal) {
            px = meta.radialJitterX * 0.55;
            py = 0.22 + k * 0.16;
            pz = 0.12 + k * 0.42;
          } else {
            px = meta.radialJitterX * (1 - s.lipRounding * 0.3);
            py = 0.2 - k * (0.035 + openNorm * 0.04);
            pz = 0.14 + k * 0.42;
          }
        }

        flowPos.setXYZ(i, px, py, pz + meta.radialJitterZ * (t > 0.3 && t < 0.75 ? 0.5 : 1));
      }
      flowPos.needsUpdate = true;

      renderer.render(scene, camera);

      // 6) Real-time 60 FPS SVG Leader Line & Glowing Dot Anchor
      const svgEl = leaderSvgRef.current;
      const pathEl = leaderPathRef.current;
      const glowEl = leaderGlowPathRef.current;
      const outerDot = leaderDotOuterRef.current;
      const innerDot = leaderDotInnerRef.current;

      if (svgEl && pathEl && glowEl && outerDot && innerDot) {
        const rec = activeOrganId ? organRecords.get(activeOrganId) : undefined;
        if (!rec || !activeOrganId) {
          svgEl.style.opacity = '0';
        } else {
          tmpBox.setFromObject(rec.anchorTarget);
          if (tmpBox.isEmpty()) {
            svgEl.style.opacity = '0';
          } else {
            tmpBox.getCenter(tmpAnchorVec);
            // Offset anchor slightly toward visible anterior half for crisp visual attachment
            if (activeOrganId === 'lungs') {
              tmpAnchorVec.set(0.24, -1.08, 0.18);
            } else if (activeOrganId === 'diaphragm') {
              tmpAnchorVec.set(0.26, -1.6 + diagDrop, 0.22);
            }
            tmpAnchorVec.project(camera);

            const inFront = tmpAnchorVec.z < 1 && tmpAnchorVec.z > -1;
            const cRect = overlayContainer.getBoundingClientRect();
            const hRect = host.getBoundingClientRect();
            const x2 = ((tmpAnchorVec.x + 1) * 0.5) * hRect.width;
            const y2 = ((-tmpAnchorVec.y + 1) * 0.5) * hRect.height;

            const btnEl = legendItemRefs.current[activeOrganId];
            const btnRect = btnEl?.getBoundingClientRect();
            const organColor = ANATOMICAL_ORGANS.find((o) => o.id === activeOrganId)?.color ?? '#38bdf8';

            if (!inFront) {
              svgEl.style.opacity = '0';
            } else {
              svgEl.style.opacity = '1';
              outerDot.setAttribute('cx', x2.toFixed(1));
              outerDot.setAttribute('cy', y2.toFixed(1));
              outerDot.setAttribute('stroke', organColor);

              innerDot.setAttribute('cx', x2.toFixed(1));
              innerDot.setAttribute('cy', y2.toFixed(1));
              innerDot.setAttribute('fill', organColor);

              if (btnRect && btnRect.width > 0) {
                const x1 = btnRect.right - cRect.left + 4;
                const y1 = btnRect.top + btnRect.height * 0.5 - cRect.top;
                const elbowX = x1 + Math.max(24, (x2 - x1) * 0.35);
                const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${elbowX.toFixed(1)} ${y1.toFixed(1)}, ${(x2 - 24).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
                pathEl.setAttribute('d', d);
                pathEl.setAttribute('stroke', organColor);
                glowEl.setAttribute('d', d);
                glowEl.setAttribute('stroke', organColor);
                pathEl.style.display = '';
                glowEl.style.display = '';
              } else {
                pathEl.style.display = 'none';
                glowEl.style.display = 'none';
              }
            }
          }
        }
      }
    };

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
    resizeObserver.observe(host);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelAutoCam);
      controls.dispose();
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerleave', handlePointerLeave);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointerup', handlePointerUp);
      dracoLoader.dispose();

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
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  const metrics = computeVocalMetrics(state);
  const formants = computeFormants(state);

  return (
    <div
      ref={containerRef}
      className="relative h-[540px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F17] shadow-2xl sm:h-[620px] lg:h-[660px]"
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={canvasHostRef} className="h-full w-full" />

      {/* Dynamic SVG Leader Line Overlay (60fps ref-driven) */}
      <svg
        ref={leaderSvgRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full transition-opacity duration-150"
        style={{ opacity: 0 }}
        aria-hidden="true"
      >
        <path
          ref={leaderGlowPathRef}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.22"
        />
        <path
          ref={leaderPathRef}
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <circle
          ref={leaderDotOuterRef}
          r="9"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          opacity="0.45"
        />
        <circle ref={leaderDotInnerRef} r="4.2" fill="#38bdf8" />
      </svg>

      {/* Top Overlay Bar: Pitch HUD + Mobile Legend Trigger (left) + View & Camera Controls (right) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex flex-col items-start gap-1.5">
          <div className="rounded-xl border border-white/10 bg-[#0B0F17]/84 px-3 py-2 backdrop-blur-md">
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

          <AnatomicalLegendMobile
            organs={ANATOMICAL_ORGANS}
            hoveredOrgan={hoveredOrgan}
            pinnedOrgan={pinnedOrgan}
            onTogglePinOrgan={(id) => setPinnedOrgan((prev) => (prev === id ? null : id))}
          />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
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
          </div>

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

      {/* Left-Side Anatomical Legend Panel (positioned neatly above PiP widget) */}
      <AnatomicalLegend
        organs={ANATOMICAL_ORGANS}
        hoveredOrgan={hoveredOrgan}
        pinnedOrgan={pinnedOrgan}
        onHoverOrgan={setHoveredOrgan}
        onTogglePinOrgan={(id) => setPinnedOrgan((prev) => (prev === id ? null : id))}
        onClearSelection={() => setPinnedOrgan(null)}
        registerItemRef={registerItemRef}
      />
    </div>
  );
}
