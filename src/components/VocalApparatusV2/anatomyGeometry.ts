import * as THREE from 'three';

/**
 * Translucent upper-torso silhouette connecting smoothly from shoulders
 * down around the lungs and muscular diaphragm.
 */
export function createThoraxEnvelopeGeometry(): THREE.BufferGeometry {
  const slices = [
    { y: -0.52, rx: 0.96, zf: 0.39, zb: 0.36 },
    { y: -0.74, rx: 1.12, zf: 0.49, zb: 0.43 },
    { y: -1.04, rx: 1.08, zf: 0.52, zb: 0.44 },
    { y: -1.38, rx: 1.02, zf: 0.5, zb: 0.41 },
    { y: -1.68, rx: 0.95, zf: 0.46, zb: 0.39 },
    { y: -1.92, rx: 0.88, zf: 0.42, zb: 0.37 },
  ];

  const radialSegs = 64;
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
      indices.push(a, d, b, b, d, e);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Dome-shaped muscular diaphragm spanning the base of the lungs
 * with realistic right/left cupolas and costal margin sweep.
 */
export function createDiaphragmGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(0.84, 0.92, 0.22, 52, 14, false);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i) * 0.46;

    const isTop = y > 0;
    const normX = x / 0.92;
    const normZ = z / 0.43;
    const radialSq = Math.min(1.4, normX * normX + normZ * normZ);

    const rightCupola = Math.exp(-Math.pow((normX + 0.44) * 2.25, 2)) * 0.16;
    const leftCupola = Math.exp(-Math.pow((normX - 0.44) * 2.25, 2)) * 0.12;
    const centralSaddle = Math.exp(-Math.pow(normX * 3.4, 2)) * 0.04;
    const domeHeight =
      (rightCupola + leftCupola + centralSaddle) * Math.max(0, 1 - normZ * normZ * 0.72);

    const rimDrop = Math.pow(radialSq, 1.35) * 0.18 + (z < 0 ? Math.abs(normZ) * 0.08 : 0);
    const angle = Math.atan2(normZ, normX);
    const fiberRipple = Math.sin(angle * 18) * 0.007 * Math.sqrt(radialSq);

    const surfaceY = domeHeight - rimDrop + fiberRipple;
    y = isTop ? surfaceY + 0.028 : surfaceY - 0.028;

    if (radialSq > 0.85) {
      x *= 0.95;
      z *= 0.95;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Anatomically sculpted nasal cavity chamber connected cleanly into the choanae.
 */
export function createNasalChamberGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.13, 26, 20);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const zNorm = z / 0.13;
    const yNorm = y / 0.13;

    x *= 0.62 - Math.max(0, zNorm) * 0.34;
    y *= 0.9 - Math.max(0, zNorm) * 0.28;
    z *= 1.48;

    if (yNorm > 0) {
      y -= Math.max(0, zNorm) * 0.032;
    }
    if (y < -0.045) {
      y = -0.045 + (y + 0.045) * 0.24;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Concave palatal vault (hard palate mucosal arch inside the skull maxilla).
 */
export function createHardPalateGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.115, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
  geom.scale(0.78, 0.42, 1.32);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Sculpted movable 3D tongue mesh with median dorsal sulcus and curved tongue root.
 */
export function createTongueGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.112, 32, 24);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const zNorm = z / 0.112;
    const tipTaper = 1 - Math.max(0, zNorm) * 0.44;
    x *= 0.72 * tipTaper;
    y *= 0.54 * (1 - Math.max(0, zNorm) * 0.36);
    z *= 1.44;

    if (y > 0) {
      const sulcus = Math.exp(-Math.pow(x / 0.038, 2)) * 0.011;
      y -= sulcus;
    }
    if (zNorm < -0.28) {
      y -= Math.pow((-zNorm - 0.28) / 0.72, 1.45) * 0.06;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}
