import * as THREE from 'three';

/**
 * Translucent upper-torso ribcage envelope spanning from clavicles (-0.54)
 * down to the diaphragmatic aperture (-1.82).
 */
export function createThoraxEnvelopeGeometry(): THREE.BufferGeometry {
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
 * Full-sized anatomical lung geometry filling the thoracic cavity up to the clavicles:
 * - Right lung (viewer -X) is wider and slightly shorter;
 * - Left lung (viewer +X) is taller with an anterior-medial cardiac notch.
 */
export function createLungGeometry(lungSide: 'left' | 'right'): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 34, 28);
  const pos = geom.attributes.position;
  const isLeft = lungSide === 'left';

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    const verticalNorm = (vy + 1) * 0.5;
    const apexTaperX = 0.42 + (1 - verticalNorm) * 0.68;
    const apexTaperZ = 0.52 + (1 - verticalNorm) * 0.56;

    const widthScale = isLeft ? 0.34 : 0.385;
    const heightScale = isLeft ? 0.495 : 0.465;

    let x = vx * widthScale * apexTaperX;
    let y = vy * heightScale;
    let z = vz * 0.28 * apexTaperZ;

    const medialSign = isLeft ? -1 : 1;
    if (vx * medialSign > 0) {
      x *= 0.54;
    }

    // Carved Cardiac Notch on lower anterior-medial left lung
    if (isLeft && vx < 0.15 && vz > -0.1 && vy < 0.05) {
      const notchFactor =
        Math.max(0, 1 - (vx + 0.15) * 1.1) *
        Math.max(0, vz + 0.1) *
        Math.max(0, (-vy + 0.05) / 1.05);
      const carve = Math.pow(notchFactor, 1.15);
      x += carve * 0.19;
      z -= carve * 0.06;
    }

    // Concave diaphragmatic base
    if (vy < -0.58) {
      const baseBlend = Math.pow((-vy - 0.58) / 0.42, 1.35);
      const radialDome = Math.max(0, 1 - (vx * vx * 0.65 + vz * vz * 0.65));
      y += baseBlend * (0.11 + radialDome * 0.08);
    }

    // Oblique interlobar fissure groove
    const fissurePlane = vy + vz * 0.42 - 0.04;
    const fissureGroove = Math.exp(-Math.pow(fissurePlane * 14.0, 2));
    x *= 1 - fissureGroove * 0.055;
    z *= 1 - fissureGroove * 0.055;

    if (!isLeft && vz > 0) {
      const horizFissure = Math.exp(-Math.pow((vy - 0.12) * 18.0, 2));
      z *= 1 - horizFissure * 0.05;
    }

    z -= verticalNorm * 0.04;
    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Dome-shaped muscular diaphragm spanning the inferior thoracic aperture
 * with higher right cupola, central tendinous saddle, and costal margin sweep.
 */
export function createDiaphragmGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(0.95, 1.02, 0.24, 48, 12, false);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i) * 0.44;

    const isTop = y > 0;
    const normX = x / 1.02;
    const normZ = z / 0.45;
    const radialSq = Math.min(1.4, normX * normX + normZ * normZ);

    const rightCupola = Math.exp(-Math.pow((normX + 0.46) * 2.2, 2)) * 0.15;
    const leftCupola = Math.exp(-Math.pow((normX - 0.46) * 2.2, 2)) * 0.11;
    const centralSaddle = Math.exp(-Math.pow(normX * 3.5, 2)) * 0.04;
    const domeHeight =
      (rightCupola + leftCupola + centralSaddle) * Math.max(0, 1 - normZ * normZ * 0.72);

    const rimDrop = Math.pow(radialSq, 1.35) * 0.18 + (z < 0 ? Math.abs(normZ) * 0.08 : 0);
    const angle = Math.atan2(normZ, normX);
    const fiberRipple = Math.sin(angle * 16) * 0.008 * Math.sqrt(radialSq);

    const surfaceY = domeHeight - rimDrop + fiberRipple;
    y = isTop ? surfaceY + 0.032 : surfaceY - 0.032;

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
 * Sculpted V-notched Thyroid Cartilage shield with anterior laryngeal prominence.
 */
export function createThyroidShieldGeometry(): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(
    0.132,
    0.122,
    0.148,
    28,
    10,
    true,
    -Math.PI * 0.65,
    Math.PI * 1.3
  );
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const angle = Math.atan2(x, z);
    const absAngle = Math.abs(angle);

    // Anterior Adam's apple V-protrusion along midline
    const anteriorPinch = Math.max(0, 1 - absAngle / 0.95);
    z += anteriorPinch * 0.042;
    x *= 1 - anteriorPinch * 0.14;

    // Superior thyroid notch
    if (y > 0.025) {
      const notchDepth = Math.exp(-Math.pow(angle * 3.6, 2)) * 0.034;
      y -= notchDepth;
    }

    // Superior horns posteriorly
    if (absAngle > 1.45 && y > 0.03) {
      y += ((absAngle - 1.45) / 0.6) * 0.036;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Anatomically sculpted Nasal Cavity chamber tapering cleanly toward the nasal bridge
 * anteriorly and connecting into the choanae / nasopharynx posteriorly.
 */
export function createNasalChamberGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.14, 24, 18);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const zNorm = z / 0.14; // -1 posterior .. +1 anterior
    const yNorm = y / 0.14;

    x *= 0.66 - Math.max(0, zNorm) * 0.34;
    y *= 0.94 - Math.max(0, zNorm) * 0.28;
    z *= 1.42;

    if (yNorm > 0) {
      y -= Math.max(0, zNorm) * 0.035;
    }
    if (y < -0.05) {
      y = -0.05 + (y + 0.05) * 0.25;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a smooth sculpted 3D Tongue mesh whose base vertices can be deformed
 * cleanly via scale & offset, keeping apex, dorsum ridge, and root distinct.
 */
export function createTongueGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(0.115, 28, 20);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const zNorm = z / 0.115; // -1 root .. +1 tip
    // Narrow toward anterior tip, broader at body/root
    const tipTaper = 1 - Math.max(0, zNorm) * 0.42;
    x *= 0.72 * tipTaper;
    y *= 0.56 * (1 - Math.max(0, zNorm) * 0.35);
    z *= 1.42;

    // Gentle median sulcus groove along superior dorsum
    if (y > 0) {
      const sulcus = Math.exp(-Math.pow((x / 0.04), 2)) * 0.012;
      y -= sulcus;
    }
    // Slight curve downward toward posterior tongue root
    if (zNorm < -0.3) {
      y -= Math.pow((-zNorm - 0.3) / 0.7, 1.4) * 0.055;
    }

    pos.setXYZ(i, x, y, z);
  }

  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a U-shaped dental arch (upper or lower jaw bone + teeth capsules).
 */
export function createDentalArchCurve(isUpper: boolean): THREE.CatmullRomCurve3 {
  const yBase = isUpper ? 0.205 : 0.135;
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.088, yBase, 0.23),
    new THREE.Vector3(-0.076, yBase, 0.34),
    new THREE.Vector3(-0.044, yBase, 0.43),
    new THREE.Vector3(0, yBase, 0.46),
    new THREE.Vector3(0.044, yBase, 0.43),
    new THREE.Vector3(0.076, yBase, 0.34),
    new THREE.Vector3(0.088, yBase, 0.23),
  ]);
}
