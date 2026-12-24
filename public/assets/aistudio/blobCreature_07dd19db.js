import * as THREE from 'three';
import { MOCHI_DEFORM_GLSL } from './furShaders.js';

/**
 * Evaluates the anatomical follicle growth mask at a local position on the blob surface.
 * Returns a float in [0.0, 1.0]:
 * - 0.0 inside eye sockets and mouth recess (prevents hair from poking through eyes/mouth)
 * - Smoothly tapers (0.2 -> 1.0) around the eye rims, nose bridge, and paw pads
 * - Slightly longer/fluffier (1.15) on the cheek tufts, chest fluff, and ear tips
 */
export function evaluateFollicleMask(x, y, z) {
  // Left and right eye centers in local sculpted head space
  const lx = x + 0.24;
  const rx = x - 0.24;
  const ey = y - 0.48;
  const ez = z - 0.55;

  const distLeftEye = Math.sqrt(lx * lx + ey * ey * 1.12 + ez * ez);
  const distRightEye = Math.sqrt(rx * rx + ey * ey * 1.12 + ez * ez);
  const minEyeDist = Math.min(distLeftEye, distRightEye);

  // Tightly match the cornea radius so fur frames the eyes cleanly with zero bald gaps
  if (minEyeDist < 0.112) {
    return 0.0;
  }
  const eyeMask = 0.26 + 0.74 * smoothstep(0.112, 0.195, minEyeDist);

  // Small muzzle clearance around nose button & mouth
  const mx = x / 1.25;
  const my = (y - 0.355) * 1.4;
  const mz = z - 0.635;
  const distMouth = Math.sqrt(mx * mx + my * my + mz * mz);
  const mouthMask = 0.22 + 0.78 * smoothstep(0.055, 0.135, distMouth);

  // Bottom seated pad taper
  const bottomMask = smoothstep(-0.98, -0.68, y);

  // Extra fluff boost on cheeks, chest tuft, and curved fluffy tail
  const cheekDist = Math.min(
    Math.hypot(x + 0.44, y - 0.38, z - 0.42),
    Math.hypot(x - 0.44, y - 0.38, z - 0.42)
  );
  const cheekFluff = 1.0 + 0.22 * (1.0 - smoothstep(0.0, 0.36, cheekDist));
  const tailFluff = z < -0.52 ? 1.0 + 0.24 * smoothstep(-0.52, -0.95, z) : 1.0;

  return Math.max(0.0, Math.min(1.28, eyeMask * mouthMask * bottomMask * cheekFluff * tailFluff));
}

/**
 * Computes the biological grooming flow tangent vector on the sculpted full body & tail.
 */
export function evaluateGroomFlow(x, y, z, nx, ny, nz) {
  let fx = x * 0.22;
  let fy = -0.86;
  let fz = (z - 0.08) * 0.22;

  // Tail fur sweeps smoothly upward and backward along the curved tail plume
  if (z < -0.54) {
    const tailBlend = smoothstep(-0.54, -0.78, z);
    fx = THREE.MathUtils.lerp(fx, 0.14, tailBlend);
    fy = THREE.MathUtils.lerp(fy, 0.78, tailBlend);
    fz = THREE.MathUtils.lerp(fz, -0.45, tailBlend);
  } else {
    // Sweep tangentially around left/right eyes like real facial fur
    const eyeCenters = [
      [-0.24, 0.48, 0.55],
      [0.24, 0.48, 0.55]
    ];
    for (let i = 0; i < 2; i++) {
      const [ex, ey, ez] = eyeCenters[i];
      const dx = x - ex;
      const dy = y - ey;
      const dz = z - ez;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-5;
      if (d < 0.38) {
        const influence = (1.0 - d / 0.38) * 0.85;
        fx += (dx / d) * influence;
        fy += (dy / d) * influence * 0.6;
        fz += (dz / d) * influence * 0.3;
      }
    }
  }

  // Project onto the tangent plane orthogonal to surface normal N
  const dotFN = fx * nx + fy * ny + fz * nz;
  let tx = fx - dotFN * nx;
  let ty = fy - dotFN * ny;
  let tz = fz - dotFN * nz;
  const len = Math.sqrt(tx * tx + ty * ty + tz * tz);
  if (len > 1e-5) {
    tx /= len;
    ty /= len;
    tz /= len;
  } else {
    tx = 1.0;
    ty = 0.0;
    tz = 0.0;
  }
  return [tx, ty, tz];
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0.0, Math.min(1.0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3.0 - 2.0 * t);
}

/**
 * Sculpt a unit sphere vertex into a full chubby seated creature:
 * - Distinct round upper head, cheeks, perky ears & gentle neck tuck
 * - Plush chubby belly, seated front haunches/thighs & stubby side arms
 * - Flat cozy sitting base compatible with ground/seat anchors
 */
function sculptBlobPosition(u, v, w) {
  const headW = smoothstep(-0.08, 0.38, v);
  const torsoW = 1.0 - headW;

  const baseWidth = 0.68 + 0.22 * torsoW * Math.exp(-Math.pow((v + 0.38) / 0.48, 2.0));
  const baseDepth = 0.64 + 0.18 * torsoW * Math.exp(-Math.pow((v + 0.36) / 0.50, 2.0));
  const cheekPuff = 1.0 + 0.14 * Math.exp(-Math.pow((v - 0.32) / 0.26, 2.0)) * Math.max(0, w);
  const neckTuck = 1.0 - 0.15 * Math.exp(-Math.pow((v - 0.06) / 0.16, 2.0));

  let x = u * baseWidth * cheekPuff * neckTuck;
  let z = w * baseDepth * neckTuck + 0.04 * headW;
  let y = v * 0.96;

  // Cozily flattened seated bottom base
  if (v < -0.55) {
    const t = (-0.55 - v) / 0.45;
    y = -0.528 - Math.tanh(t * 1.2) * 0.30;
  }

  // 2. Perky rounded ears on upper-left and upper-right head
  const leftEarDir = normalize3(-0.48, 0.85, 0.08);
  const rightEarDir = normalize3(0.48, 0.85, 0.08);
  const dotLEar = Math.max(0.0, u * leftEarDir[0] + v * leftEarDir[1] + w * leftEarDir[2]);
  const dotREar = Math.max(0.0, u * rightEarDir[0] + v * rightEarDir[1] + w * rightEarDir[2]);
  const earProfile = Math.pow(Math.max(dotLEar, dotREar), 14.0) * 0.36;
  x += u * earProfile * 0.82;
  y += v * earProfile * 0.95;
  z += w * earProfile * 0.45;

  // 3. Cute chubby torso arm nubbins
  const leftArmDir = normalize3(-0.92, -0.22, 0.32);
  const rightArmDir = normalize3(0.92, -0.22, 0.32);
  const dotLArm = Math.max(0.0, u * leftArmDir[0] + v * leftArmDir[1] + w * leftArmDir[2]);
  const dotRArm = Math.max(0.0, u * rightArmDir[0] + v * rightArmDir[1] + w * rightArmDir[2]);
  const armProfile = Math.pow(Math.max(dotLArm, dotRArm), 16.0) * 0.22;
  x += u * armProfile * 1.05;
  y += v * armProfile * 0.55;
  z += w * armProfile * 0.85;

  // 4. Cute seated front thighs / haunches behind the feet
  const leftThighDir = normalize3(-0.46, -0.78, 0.42);
  const rightThighDir = normalize3(0.46, -0.78, 0.42);
  const dotLThigh = Math.max(0.0, u * leftThighDir[0] + v * leftThighDir[1] + w * leftThighDir[2]);
  const dotRThigh = Math.max(0.0, u * rightThighDir[0] + v * rightThighDir[1] + w * rightThighDir[2]);
  const thighProfile = Math.pow(Math.max(dotLThigh, dotRThigh), 12.0) * 0.25;
  x += u * thighProfile * 0.65;
  y += v * thighProfile * 0.20;
  z += w * thighProfile * 1.32;

  // 5. Subtle eye socket indentation so glossy eyes nest smoothly inside fur
  const lx = x + 0.24;
  const rx = x - 0.24;
  const ey = y - 0.48;
  const ez = z - 0.55;
  const dEye = Math.min(
    Math.sqrt(lx * lx + ey * ey + ez * ez),
    Math.sqrt(rx * rx + ey * ey + ez * ez)
  );
  if (dEye < 0.24) {
    const indent = (1.0 - smoothstep(0.0, 0.24, dEye)) * 0.05;
    z -= indent;
  }

  return [x, y, z];
}

function normalize3(x, y, z) {
  const l = Math.sqrt(x * x + y * y + z * z) || 1.0;
  return [x / l, y / l, z / l];
}

/**
 * Builds an independent rounded fluffy curved tail geometry curving up from lower back.
 */
function createFluffyTailGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, -0.56, -0.44),
    new THREE.Vector3(0.05, -0.45, -0.76),
    new THREE.Vector3(0.13, -0.10, -0.96),
    new THREE.Vector3(0.19, 0.28, -0.88)
  ]);
  const tubularSegs = 26;
  const radialSegs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  const up = new THREE.Vector3(0, 1, 0);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const norm = new THREE.Vector3();
  const binorm = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tan).normalize();

    norm.crossVectors(tan, up);
    if (norm.lengthSq() < 1e-5) norm.set(1, 0, 0);
    else norm.normalize();
    binorm.crossVectors(tan, norm).normalize();

    // Smooth closed dome taper at tip (t->1) and lush middle plume
    let radius = 0.18 + 0.13 * Math.sin(t * Math.PI * 0.88);
    if (t > 0.88) {
      const cap = (1.0 - t) / 0.12;
      radius *= Math.sin(cap * Math.PI * 0.5);
    }
    if (t < 0.06) {
      radius *= Math.sin((t / 0.06) * Math.PI * 0.5);
    }

    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2.0;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const vx = pt.x + radius * (c * norm.x + s * binorm.x);
      const vy = pt.y + radius * (c * norm.y + s * binorm.y);
      const vz = pt.z + radius * (c * norm.z + s * binorm.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tailGeo.setIndex(indices);
  tailGeo.computeVertexNormals();
  return tailGeo;
}

function populateFurAttributes(geom) {
  const posAttr = geom.attributes.position;
  const normAttr = geom.attributes.normal;
  const count = posAttr.count;
  const follicleMaskArray = new Float32Array(count);
  const groomTangentArray = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);

    follicleMaskArray[i] = evaluateFollicleMask(x, y, z);
    const [tx, ty, tz] = evaluateGroomFlow(x, y, z, nx, ny, nz);
    groomTangentArray[i * 3] = tx;
    groomTangentArray[i * 3 + 1] = ty;
    groomTangentArray[i * 3 + 2] = tz;
  }

  geom.setAttribute('aFollicleMask', new THREE.BufferAttribute(follicleMaskArray, 1));
  geom.setAttribute('aGroomTangent', new THREE.BufferAttribute(groomTangentArray, 3));
}

function mergeIndexedFurGeometries(geoA, geoB) {
  const countA = geoA.attributes.position.count;
  const countB = geoB.attributes.position.count;
  const totalVerts = countA + countB;

  const mergeFloatAttr = (name, itemSize) => {
    const arr = new Float32Array(totalVerts * itemSize);
    arr.set(geoA.attributes[name].array, 0);
    arr.set(geoB.attributes[name].array, countA * itemSize);
    return new THREE.BufferAttribute(arr, itemSize);
  };

  const idxA = geoA.index.array;
  const idxB = geoB.index.array;
  const mergedIdx = new Uint32Array(idxA.length + idxB.length);
  mergedIdx.set(idxA, 0);
  for (let i = 0; i < idxB.length; i++) {
    mergedIdx[idxA.length + i] = idxB[i] + countA;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', mergeFloatAttr('position', 3));
  merged.setAttribute('normal', mergeFloatAttr('normal', 3));
  merged.setAttribute('uv', mergeFloatAttr('uv', 2));
  merged.setAttribute('aFollicleMask', mergeFloatAttr('aFollicleMask', 1));
  merged.setAttribute('aGroomTangent', mergeFloatAttr('aGroomTangent', 3));
  merged.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  return merged;
}

/**
 * Builds the continuous full-body + fluffy tail geometry with baked fur attributes.
 */
export function createOrganicBlobGeometry(widthSegments = 96, heightSegments = 72) {
  const torsoGeom = new THREE.SphereGeometry(1.0, widthSegments, heightSegments);
  const posAttr = torsoGeom.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const [sx, sy, sz] = sculptBlobPosition(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
    posAttr.setXYZ(i, sx, sy, sz);
  }
  torsoGeom.computeVertexNormals();
  populateFurAttributes(torsoGeom);

  const tailGeom = createFluffyTailGeometry();
  populateFurAttributes(tailGeom);

  const combined = mergeIndexedFurGeometries(torsoGeom, tailGeom);
  torsoGeom.dispose();
  tailGeom.dispose();
  return combined;
}

/**
 * Creates the complete Stylized Full-Body Creature group ("Mochi-Puff")
 */
export function createBlobCreature() {
  const root = new THREE.Group();
  root.name = 'MochiPuffCreature';

  const bodyGeometry = createOrganicBlobGeometry(96, 72);

  const skinUniforms = {
    uSqueezeAmount: { value: 0.0 },
    uDanceWeight: { value: 0.0 },
    uDancePhase: { value: 0.0 },
    uSleepWeight: { value: 0.0 },
    uScaredPuff: { value: 0.0 },
    uTailWagPhase: { value: 0.0 },
    uTailWagAmp: { value: 0.08 }
  };

  // Under-skin velvety material (visible at roots and around eyes/mouth)
  const skinMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4a3248'),
    roughness: 0.78,
    metalness: 0.02
  });

  skinMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uSqueezeAmount = skinUniforms.uSqueezeAmount;
    shader.uniforms.uDanceWeight = skinUniforms.uDanceWeight;
    shader.uniforms.uDancePhase = skinUniforms.uDancePhase;
    shader.uniforms.uSleepWeight = skinUniforms.uSleepWeight;
    shader.uniforms.uScaredPuff = skinUniforms.uScaredPuff;
    shader.uniforms.uTailWagPhase = skinUniforms.uTailWagPhase;
    shader.uniforms.uTailWagAmp = skinUniforms.uTailWagAmp;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${MOCHI_DEFORM_GLSL}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed = applyMochiDeform(transformed, uSqueezeAmount, uDanceWeight, uDancePhase, uSleepWeight, uScaredPuff);`
      );
  };

  const bodyMesh = new THREE.Mesh(bodyGeometry, skinMaterial);
  bodyMesh.name = 'BlobBodyMesh';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Facial features container aligned cleanly to upper sculpted head
  const faceGroup = new THREE.Group();
  faceGroup.name = 'FacialFeatures';
  root.add(faceGroup);

  const eyeMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#120d1a'),
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0
  });

  const irisMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#3d285c')
  });

  const highlightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffffff')
  });

  const warmHighlightMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffe4f2')
  });

  const scleraMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffffff')
  });

  const eyes = [];
  const eyeSides = [-1, 1];

  for (const side of eyeSides) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.24, 0.48, 0.59);
    eyePivot.rotation.y = side * 0.24;
    eyePivot.rotation.x = -0.05;
    eyePivot.scale.setScalar(0.80);

    // White startled sclera halo (revealed during scared O_O reaction)
    const scleraGeo = new THREE.SphereGeometry(0.185, 24, 18);
    scleraGeo.scale(1.02, 1.12, 0.52);
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.position.z = -0.015;
    sclera.visible = false;
    eyePivot.add(sclera);

    // Dark glossy cornea
    const eyeballGeo = new THREE.SphereGeometry(0.17, 32, 24);
    eyeballGeo.scale(0.96, 1.08, 0.68);
    const eyeball = new THREE.Mesh(eyeballGeo, eyeMaterial);
    eyePivot.add(eyeball);

    // Warm violet-amber lower iris crescent
    const irisGeo = new THREE.SphereGeometry(0.12, 24, 16);
    irisGeo.scale(0.92, 0.95, 0.38);
    const iris = new THREE.Mesh(irisGeo, irisMaterial);
    iris.position.set(0, -0.02, 0.086);
    eyePivot.add(iris);

    // Primary large anime catchlight (top-inner)
    const catchlightMainGeo = new THREE.SphereGeometry(0.045, 16, 12);
    catchlightMainGeo.scale(1.0, 1.18, 0.32);
    const catchlightMain = new THREE.Mesh(catchlightMainGeo, highlightMat);
    catchlightMain.position.set(-side * 0.042, 0.052, 0.112);
    eyePivot.add(catchlightMain);

    // Secondary lower rim catchlight
    const catchlightSubGeo = new THREE.SphereGeometry(0.023, 14, 10);
    catchlightSubGeo.scale(1.0, 1.0, 0.32);
    const catchlightSub = new THREE.Mesh(catchlightSubGeo, warmHighlightMat);
    catchlightSub.position.set(side * 0.048, -0.052, 0.11);
    eyePivot.add(catchlightSub);

    // Cute curved sleeping eyelash arc (visible when small sleeping eyes close)
    const sleepArcGeo = new THREE.TorusGeometry(0.105, 0.018, 8, 18, Math.PI * 0.85);
    const sleepArc = new THREE.Mesh(sleepArcGeo, new THREE.MeshBasicMaterial({ color: '#2b1429' }));
    sleepArc.position.set(0, 0.02, 0.12);
    sleepArc.rotation.z = Math.PI * 1.075;
    sleepArc.visible = false;
    eyePivot.add(sleepArc);

    faceGroup.add(eyePivot);
    eyes.push({
      pivot: eyePivot,
      basePos: eyePivot.position.clone(),
      sclera,
      eyeball,
      iris,
      catchlightMain,
      catchlightSub,
      sleepArc,
      side
    });
  }

  // Rosy glowing blush ovals nestled right below the eyes on the plush cheeks
  const blushMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff5c93'),
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });

  const blushes = [];
  for (const side of eyeSides) {
    const blushGeo = new THREE.SphereGeometry(0.095, 20, 16);
    blushGeo.scale(1.38, 0.75, 0.35);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.37, 0.34, 0.575);
    blush.rotation.y = side * 0.36;
    blush.rotation.z = -side * 0.1;
    faceGroup.add(blush);
    blushes.push({ mesh: blush, basePos: blush.position.clone(), side });
  }

  // Cute bright pink nose button + W-shaped cat smile positioned proudly on the muzzle surface
  const noseMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff94b8')
  });
  const noseGeo = new THREE.SphereGeometry(0.040, 18, 14);
  noseGeo.scale(1.3, 0.88, 0.75);
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.395, 0.655);
  faceGroup.add(nose);

  // Cute W-mouth made from two torus arcs
  const mouthMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3a102e') });
  const smileGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const arcGeo = new THREE.TorusGeometry(0.038, 0.011, 10, 20, Math.PI * 0.92);
    const arc = new THREE.Mesh(arcGeo, mouthMat);
    arc.position.set(side * 0.036, 0.358, 0.648);
    arc.rotation.x = Math.PI + 0.15;
    arc.rotation.y = side * 0.14;
    smileGroup.add(arc);
  }
  faceGroup.add(smileGroup);

  // Cute shocked "o" mouth for startled scared state
  const shockMouthGeo = new THREE.TorusGeometry(0.036, 0.013, 10, 20);
  const shockMouth = new THREE.Mesh(shockMouthGeo, mouthMat);
  shockMouth.position.set(0, 0.34, 0.650);
  shockMouth.visible = false;
  faceGroup.add(shockMouth);

  // Cute animated speaking mouth (outer plum cavity + bright pink tongue) that shakes while talking
  const speakMouthGroup = new THREE.Group();
  speakMouthGroup.position.set(0, 0.344, 0.648);
  const speakCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 18, 14),
    mouthMat
  );
  speakCavity.scale.set(1.18, 0.92, 0.42);
  speakMouthGroup.add(speakCavity);

  const speakTongueMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6b9d') });
  const speakTongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.033, 16, 12),
    speakTongueMat
  );
  speakTongue.scale.set(1.1, 0.72, 0.48);
  speakTongue.position.set(0, -0.014, 0.014);
  speakMouthGroup.add(speakTongue);
  speakMouthGroup.visible = false;
  faceGroup.add(speakMouthGroup);

  // Cute pink tongue blep (shown on Tongue Blep gesture)
  const blepTongue = new THREE.Mesh(new THREE.SphereGeometry(0.031, 14, 10), speakTongueMat);
  blepTongue.scale.set(0.95, 0.55, 1.35);
  blepTongue.position.set(0, 0.332, 0.665);
  blepTongue.visible = false;
  faceGroup.add(blepTongue);

  // Optional Golden Wire Reading Glasses (toggled OFF by default via 3D Props)
  const glassesGroup = new THREE.Group();
  glassesGroup.name = 'ReadingGlasses';
  glassesGroup.visible = false;
  const goldGlassMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.25, metalness: 0.85 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.26, roughness: 0.05 });
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.011, 10, 24), goldGlassMat);
    rim.position.set(side * 0.24, 0.48, 0.70);
    rim.rotation.y = side * 0.20;
    glassesGroup.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.128, 22), lensMat);
    lens.position.set(side * 0.24, 0.48, 0.695);
    lens.rotation.y = side * 0.20;
    glassesGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.21, 8), goldGlassMat);
  bridge.rotation.z = Math.PI * 0.5;
  bridge.position.set(0, 0.49, 0.715);
  glassesGroup.add(bridge);
  faceGroup.add(glassesGroup);

  // Optional Striped Sleeping Night Cap (toggled OFF by default)
  const nightCapGroup = new THREE.Group();
  nightCapGroup.name = 'SleepingNightCap';
  nightCapGroup.visible = false;
  const capMat = new THREE.MeshStandardMaterial({ color: '#818cf8', roughness: 0.72 });
  const pomMat = new THREE.MeshStandardMaterial({ color: '#fff1f2', roughness: 0.85 });
  const capCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 18), capMat);
  capCone.position.set(0.06, 0.26, -0.03);
  capCone.rotation.z = -0.35;
  capCone.rotation.x = -0.18;
  nightCapGroup.add(capCone);
  const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 10, 22), pomMat);
  capBand.rotation.x = Math.PI * 0.5;
  nightCapGroup.add(capBand);
  const capPom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), pomMat);
  capPom.position.set(0.22, 0.48, -0.12);
  nightCapGroup.add(capPom);
  nightCapGroup.position.set(0, 0.96, 0.04);
  root.add(nightCapGroup);

  // Optional Tiny Graduation Cap (toggled OFF by default)
  const gradCapGroup = new THREE.Group();
  gradCapGroup.name = 'GraduationCap';
  gradCapGroup.visible = false;
  const gradMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.5 });
  const gradBoard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.54), gradMat);
  gradBoard.position.y = 0.11;
  gradCapGroup.add(gradBoard);
  const gradCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.12, 18), gradMat);
  gradCrown.position.y = 0.04;
  gradCapGroup.add(gradCrown);
  const gradTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.022, 0.20, 8), goldGlassMat);
  gradTassel.position.set(0.24, 0.02, 0.10);
  gradTassel.rotation.z = -0.25;
  gradCapGroup.add(gradTassel);
  gradCapGroup.position.set(0, 0.97, 0.05);
  gradCapGroup.rotation.x = -0.08;
  root.add(gradCapGroup);

  // Composite Cute Seated Furry Feet with Pink Sole & 3 Pink Toe Beans
  const footFurMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a3d5a'),
    roughness: 0.78,
    metalness: 0.02
  });
  const pawMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffbfd6'),
    roughness: 0.58,
    metalness: 0.02
  });
  const paws = [];
  for (const side of [-1, 1]) {
    const footGroup = new THREE.Group();
    const footBase = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), footFurMat);
    footBase.scale.set(1.02, 0.78, 1.15);
    footBase.castShadow = true;
    footGroup.add(footBase);

    const solePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 10), pawMat);
    solePad.scale.set(1.05, 0.92, 0.42);
    solePad.position.set(0, -0.015, 0.115);
    footGroup.add(solePad);

    for (let tIdx = -1; tIdx <= 1; tIdx++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), pawMat);
      toe.scale.set(0.95, 1.15, 0.45);
      toe.position.set(tIdx * 0.044, tIdx === 0 ? 0.062 : 0.048, 0.125);
      footGroup.add(toe);
    }

    footGroup.position.set(side * 0.35, -0.76, 0.58);
    footGroup.rotation.y = side * 0.24;
    footGroup.rotation.x = -0.22;
    root.add(footGroup);
    paws.push({ mesh: footGroup, basePos: footGroup.position.clone(), side });
  }

  // Flexible bendable 3D wire arms + 3 articulated fingers — ONLY shown when reading!
  const blackHandMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#16131d'),
    roughness: 0.44,
    metalness: 0.14
  });
  const blackJointMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252032'),
    roughness: 0.36,
    metalness: 0.18
  });
  const blackHandsGroup = new THREE.Group();
  blackHandsGroup.name = 'TinyBlackReadingHands';
  blackHandsGroup.visible = false;
  root.add(blackHandsGroup);

  const WIRE_TUBE_SEGS = 18;
  const WIRE_RADIAL_SEGS = 10;

  function createWireArmGeometry() {
    const vertCount = (WIRE_TUBE_SEGS + 1) * (WIRE_RADIAL_SEGS + 1);
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < WIRE_TUBE_SEGS; i++) {
      for (let j = 0; j < WIRE_RADIAL_SEGS; j++) {
        const a = i * (WIRE_RADIAL_SEGS + 1) + j;
        const b = (i + 1) * (WIRE_RADIAL_SEGS + 1) + j;
        const c = (i + 1) * (WIRE_RADIAL_SEGS + 1) + (j + 1);
        const d = i * (WIRE_RADIAL_SEGS + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geom.setIndex(indices);
    return geom;
  }

  // Pre-allocated zero-GC cubic Bezier + parallel-transport frame helpers
  const _wPt = new THREE.Vector3();
  const _wTan = new THREE.Vector3();
  const _wPrevTan = new THREE.Vector3();
  const _wNorm = new THREE.Vector3();
  const _wBinorm = new THREE.Vector3();
  const _wAxis = new THREE.Vector3();
  const _wRotQ = new THREE.Quaternion();
  const _wUpHint = new THREE.Vector3(0, 1, 0);

  function evalCubicBezier(t, p0, p1, p2, p3, outPt, outTan) {
    const mt = 1.0 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    const w0 = mt2 * mt;
    const w1 = 3.0 * mt2 * t;
    const w2 = 3.0 * mt * t2;
    const w3 = t2 * t;
    outPt.set(
      w0 * p0.x + w1 * p1.x + w2 * p2.x + w3 * p3.x,
      w0 * p0.y + w1 * p1.y + w2 * p2.y + w3 * p3.y,
      w0 * p0.z + w1 * p1.z + w2 * p2.z + w3 * p3.z
    );
    const dw0 = -3.0 * mt2;
    const dw1 = 3.0 * mt2 - 6.0 * mt * t;
    const dw2 = 6.0 * mt * t - 3.0 * t2;
    const dw3 = 3.0 * t2;
    outTan.set(
      dw0 * p0.x + dw1 * p1.x + dw2 * p2.x + dw3 * p3.x,
      dw0 * p0.y + dw1 * p1.y + dw2 * p2.y + dw3 * p3.y,
      dw0 * p0.z + dw1 * p1.z + dw2 * p2.z + dw3 * p3.z
    );
    if (outTan.lengthSq() > 1e-8) {
      outTan.normalize();
    } else {
      outTan.set(0, 0, 1);
    }
  }

  function updateWireArmGeometry(geom, p0, p1, p2, p3, radius, outTipPos, outTipTan) {
    const posAttr = geom.attributes.position;
    const normAttr = geom.attributes.normal;
    const posArr = posAttr.array;
    const normArr = normAttr.array;

    for (let i = 0; i <= WIRE_TUBE_SEGS; i++) {
      const t = i / WIRE_TUBE_SEGS;
      evalCubicBezier(t, p0, p1, p2, p3, _wPt, _wTan);

      if (i === 0) {
        _wNorm.crossVectors(_wTan, _wUpHint);
        if (_wNorm.lengthSq() < 1e-5) {
          _wNorm.set(1, 0, 0);
        } else {
          _wNorm.normalize();
        }
        _wPrevTan.copy(_wTan);
      } else {
        _wAxis.crossVectors(_wPrevTan, _wTan);
        const sinA = _wAxis.length();
        if (sinA > 1e-5) {
          _wAxis.divideScalar(sinA);
          const cosA = THREE.MathUtils.clamp(_wPrevTan.dot(_wTan), -1.0, 1.0);
          const ang = Math.atan2(sinA, cosA);
          _wRotQ.setFromAxisAngle(_wAxis, ang);
          _wNorm.applyQuaternion(_wRotQ).normalize();
        }
        _wPrevTan.copy(_wTan);
      }
      _wBinorm.crossVectors(_wTan, _wNorm).normalize();

      // Slight graceful wire taper near wrist
      const rRing = radius * (1.08 - 0.16 * t);
      const rowOffset = i * (WIRE_RADIAL_SEGS + 1);
      for (let j = 0; j <= WIRE_RADIAL_SEGS; j++) {
        const theta = (j / WIRE_RADIAL_SEGS) * Math.PI * 2.0;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const nx = cosT * _wNorm.x + sinT * _wBinorm.x;
        const ny = cosT * _wNorm.y + sinT * _wBinorm.y;
        const nz = cosT * _wNorm.z + sinT * _wBinorm.z;
        const vIdx = (rowOffset + j) * 3;
        normArr[vIdx] = nx;
        normArr[vIdx + 1] = ny;
        normArr[vIdx + 2] = nz;
        posArr[vIdx] = _wPt.x + rRing * nx;
        posArr[vIdx + 1] = _wPt.y + rRing * ny;
        posArr[vIdx + 2] = _wPt.z + rRing * nz;
      }

      if (i === WIRE_TUBE_SEGS) {
        if (outTipPos) outTipPos.copy(_wPt);
        if (outTipTan) outTipTan.copy(_wTan);
      }
    }

    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;
  }

  const _wireTipPos = new THREE.Vector3();
  const _wireTipTan = new THREE.Vector3();
  const _wireForwardAxis = new THREE.Vector3(0, 0, 1);

  const blackHands = [];
  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 10), blackJointMat);
    shoulderBall.position.set(side * 0.62, -0.06, 0.22);
    shoulderBall.castShadow = true;
    armGroup.add(shoulderBall);

    const wireGeo = createWireArmGeometry();
    const wireMesh = new THREE.Mesh(wireGeo, blackHandMat);
    wireMesh.castShadow = true;
    wireMesh.frustumCulled = false;
    armGroup.add(wireMesh);

    // 3-Fingered Hand mounted cleanly at the tip of the bendable wire arm
    const handGroup = new THREE.Group();

    const wristCuff = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), blackJointMat);
    wristCuff.scale.set(1.0, 0.85, 1.0);
    handGroup.add(wristCuff);

    const palmMesh = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), blackHandMat);
    palmMesh.scale.set(1.05, 0.62, 1.15);
    palmMesh.position.set(0, 0, 0.036);
    palmMesh.castShadow = true;
    handGroup.add(palmMesh);

    // 3 clearly articulated wire fingers fanning over and around the 3D book edge
    const fingerSpecs = [
      { x: -side * 0.026, y: 0.018, z: 0.068, yaw: -side * 0.36, pitch: 0.26 },
      { x: -side * 0.008, y: 0.004, z: 0.078, yaw: -side * 0.14, pitch: 0.42 },
      { x: side * 0.018, y: -0.016, z: 0.072, yaw: side * 0.24, pitch: 0.56 }
    ];
    for (const fs of fingerSpecs) {
      const fPivot = new THREE.Group();
      fPivot.position.set(fs.x, fs.y, fs.z);
      fPivot.rotation.y = fs.yaw;
      fPivot.rotation.x = fs.pitch;

      const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.042, 6, 10), blackHandMat);
      prox.rotation.x = Math.PI * 0.5;
      prox.position.z = 0.024;
      prox.castShadow = true;
      fPivot.add(prox);

      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), blackJointMat);
      knuckle.position.z = 0.048;
      fPivot.add(knuckle);

      const dist = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.034, 6, 10), blackHandMat);
      dist.rotation.x = Math.PI * 0.5 + 0.48;
      dist.position.set(0, -0.012, 0.068);
      dist.castShadow = true;
      fPivot.add(dist);

      handGroup.add(fPivot);
    }

    let penGroup = null;
    if (side > 0) {
      penGroup = new THREE.Group();
      penGroup.name = 'MochiWritingPen';
      penGroup.visible = false;

      const penBarrelMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.32, metalness: 0.12 });
      const penGripMat = new THREE.MeshStandardMaterial({ color: '#fbcfe8', roughness: 0.55 });
      const penTipMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.25 });
      const penGoldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.28, metalness: 0.68 });

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.24, 12), penBarrelMat);
      barrel.castShadow = true;
      penGroup.add(barrel);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.065, 12), penGripMat);
      grip.position.y = -0.055;
      penGroup.add(grip);

      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.003, 6, 14), penGoldMat);
      goldRing.rotation.x = Math.PI * 0.5;
      goldRing.position.y = -0.02;
      penGroup.add(goldRing);

      const nibCone = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.05, 12), penTipMat);
      nibCone.rotation.x = Math.PI;
      nibCone.position.y = -0.145;
      penGroup.add(nibCone);

      const topGem = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), penGoldMat);
      topGem.position.y = 0.125;
      penGroup.add(topGem);

      penGroup.position.set(-0.01, -0.005, 0.062);
      penGroup.rotation.set(0.45, 0.0, 0.24);
      handGroup.add(penGroup);
    }

    armGroup.add(handGroup);
    blackHandsGroup.add(armGroup);

    const p0 = new THREE.Vector3(side * 0.62, -0.06, 0.22);
    const p1 = new THREE.Vector3(side * 0.76, -0.22, 0.50);
    const p2 = new THREE.Vector3(side * 0.56, -0.24, 0.90);
    const p3 = new THREE.Vector3(side * 0.315, -0.135, 1.14);
    updateWireArmGeometry(wireGeo, p0, p1, p2, p3, 0.025, _wireTipPos, _wireTipTan);
    handGroup.position.copy(_wireTipPos);

    blackHands.push({
      armGroup,
      shoulderBall,
      wireGeo,
      wireMesh,
      handGroup,
      penGroup,
      p0,
      p1,
      p2,
      p3,
      side
    });
  }

  // High-res procedural 3D study book textures (printed pages + striated paper stack edges)
  function createStudyBookTexture(isLeftPage) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(0, 0, 512, 384);

    // Subtle page shading near gutter
    const grad = ctx.createLinearGradient(isLeftPage ? 440 : 0, 0, isLeftPage ? 512 : 72, 0);
    grad.addColorStop(0, isLeftPage ? 'rgba(120, 95, 70, 0.0)' : 'rgba(110, 82, 58, 0.24)');
    grad.addColorStop(1, isLeftPage ? 'rgba(110, 82, 58, 0.24)' : 'rgba(120, 95, 70, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(isLeftPage ? 440 : 0, 0, 72, 384);

    // Header rule
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(36, 32, 440, 3);

    if (isLeftPage) {
      // Study diagram + notes on left page
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 58, 180, 118);
      ctx.beginPath();
      ctx.arc(138, 117, 38, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fde68a';
      ctx.fillRect(248, 64, 210, 22);
      ctx.fillStyle = '#334155';
      for (let y = 104; y < 340; y += 26) {
        const w = (y % 52 === 0) ? 310 : 400;
        ctx.fillRect(48, y, w, 7);
      }
    } else {
      // Highlighted study paragraphs + cute margin star on right page
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(48, 66, 330, 24);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(48, 212, 270, 22);

      ctx.fillStyle = '#334155';
      for (let y = 52; y < 340; y += 26) {
        const w = (y % 78 === 0) ? 280 : 395;
        ctx.fillRect(48, y, w, 7);
      }
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(412, 294, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPageEdgeTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe5cf';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(120, 96, 72, 0.24)' : 'rgba(255, 252, 245, 0.45)';
      ctx.fillRect(0, y, 128, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const leftPageTex = createStudyBookTexture(true);
  const rightPageTex = createStudyBookTexture(false);
  const pageEdgeTex = createPageEdgeTexture();

  const coverMat = new THREE.MeshStandardMaterial({ color: '#274073', roughness: 0.72, metalness: 0.05 });
  const spineMat = new THREE.MeshStandardMaterial({ color: '#1e325c', roughness: 0.56, metalness: 0.08 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.28, metalness: 0.68 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45, metalness: 0.04 });
  const leftPageMat = new THREE.MeshStandardMaterial({ map: leftPageTex, roughness: 0.88, metalness: 0.0 });
  const rightPageMat = new THREE.MeshStandardMaterial({ map: rightPageTex, roughness: 0.88, metalness: 0.0 });
  const pageEdgeMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex, roughness: 0.9, metalness: 0.0 });

  // Sculpted 3D rounded hardcover board geometry (ExtrudeGeometry with bevels)
  const coverShape = new THREE.Shape();
  const cw = 0.31;
  const ch = 0.43;
  const cr = 0.018;
  coverShape.moveTo(0, -ch * 0.5);
  coverShape.lineTo(cw - cr, -ch * 0.5);
  coverShape.quadraticCurveTo(cw, -ch * 0.5, cw, -ch * 0.5 + cr);
  coverShape.lineTo(cw, ch * 0.5 - cr);
  coverShape.quadraticCurveTo(cw, ch * 0.5, cw - cr, ch * 0.5);
  coverShape.lineTo(0, ch * 0.5);
  coverShape.closePath();

  const coverBoardGeo = new THREE.ExtrudeGeometry(coverShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  coverBoardGeo.rotateX(Math.PI / 2);

  // Custom 3D curved open-book page block with S-arch curvature & striated edge group
  function createArchedPageBlockGeometry(width, thickness, length, sideSign) {
    const segU = 16;
    const segV = 8;
    const positions = [];
    const uvs = [];
    const topIndices = [];
    const edgeIndices = [];

    const archAt = (u) => {
      // S-curve rising cleanly out of the spine gutter and sloping gently at the fore-edge
      return Math.sin(u * Math.PI * 0.92) * 0.042 + (1.0 - Math.exp(-u * 6.5)) * 0.016 - u * 0.014;
    };

    const addQuad = (arr, a, b, c, d) => {
      arr.push(a, b, c, a, c, d);
    };

    // Grid 0: Top printed curved surface
    const topStart = 0;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const z = (0.5 - v) * length;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const x = sideSign * (0.012 + u * width);
        const y = thickness + archAt(u);
        positions.push(x, y, z);
        uvs.push(sideSign > 0 ? u : 1.0 - u, v);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = topStart + iv * stride + iu;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        if (sideSign > 0) {
          addQuad(topIndices, a, b, c, d);
        } else {
          addQuad(topIndices, a, d, c, b);
        }
      }
    }

    // Perimeter wall strips (outer fore-edge, top edge, bottom edge)
    const addWallStrip = (pointsFn, reverseWinding = false) => {
      const base = positions.length / 3;
      const steps = pointsFn.steps;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const pTop = pointsFn.top(t);
        const pBot = pointsFn.bot(t);
        positions.push(pTop[0], pTop[1], pTop[2]);
        uvs.push(t, 1);
        positions.push(pBot[0], pBot[1], pBot[2]);
        uvs.push(t, 0);
      }
      for (let i = 0; i < steps; i++) {
        const a = base + i * 2;
        const b = a + 1;
        const c = a + 3;
        const d = a + 2;
        if (reverseWinding) {
          addQuad(edgeIndices, a, d, c, b);
        } else {
          addQuad(edgeIndices, a, b, c, d);
        }
      }
    };

    // Fore-edge (u = 1)
    addWallStrip({
      steps: segV,
      top: (t) => [sideSign * (0.012 + width), thickness + archAt(1), (0.5 - t) * length],
      bot: (t) => [sideSign * (0.012 + width), archAt(1) * 0.25, (0.5 - t) * length]
    }, sideSign < 0);
    // Top-edge (v = 1 -> z = -length/2)
    addWallStrip({
      steps: segU,
      top: (t) => {
        const u = sideSign > 0 ? 1 - t : t;
        return [sideSign * (0.012 + u * width), thickness + archAt(u), -length * 0.5];
      },
      bot: (t) => {
        const u = sideSign > 0 ? 1 - t : t;
        return [sideSign * (0.012 + u * width), archAt(u) * 0.25, -length * 0.5];
      }
    });
    // Bottom-edge (v = 0 -> z = +length/2)
    addWallStrip({
      steps: segU,
      top: (t) => {
        const u = sideSign > 0 ? t : 1 - t;
        return [sideSign * (0.012 + u * width), thickness + archAt(u), length * 0.5];
      },
      bot: (t) => {
        const u = sideSign > 0 ? t : 1 - t;
        return [sideSign * (0.012 + u * width), archAt(u) * 0.25, length * 0.5];
      }
    });

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const allIndices = [...topIndices, ...edgeIndices];
    geom.setIndex(allIndices);
    geom.addGroup(0, topIndices.length, 0);
    geom.addGroup(topIndices.length, edgeIndices.length, 1);
    geom.computeVertexNormals();
    return geom;
  }

  const leftPageBlockGeo = createArchedPageBlockGeometry(0.282, 0.072, 0.39, -1);
  const rightPageBlockGeo = createArchedPageBlockGeometry(0.282, 0.072, 0.39, 1);
  const spineGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.436, 20, 1, false, Math.PI * 0.52, Math.PI * 0.96);
  spineGeo.rotateX(Math.PI / 2);
  const spineRibGeo = new THREE.TorusGeometry(0.058, 0.008, 8, 18, Math.PI * 0.92);
  const cornerGeo = new THREE.BoxGeometry(0.042, 0.026, 0.042);

  // Spring-Physics Deformable Single Page Leaf Mesh (creases, arches, curls and folds smoothly right-to-left)
  function createDeformableTurnLeaf() {
    const segU = 16;
    const segV = 6;
    const width = 0.275;
    const length = 0.382;
    const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
    const normals = new Float32Array((segU + 1) * (segV + 1) * 3);
    const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
    const uParam = new Float32Array((segU + 1) * (segV + 1));
    const vParam = new Float32Array((segU + 1) * (segV + 1));
    const indices = [];

    let ptr = 0;
    let uvPtr = 0;
    let k = 0;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      const z = (0.5 - v) * length;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        positions[ptr] = 0.012 + u * width;
        positions[ptr + 1] = 0.075;
        positions[ptr + 2] = z;
        normals[ptr + 1] = 1.0;
        uvs[uvPtr] = u;
        uvs[uvPtr + 1] = v;
        uParam[k] = u;
        vParam[k] = v;
        ptr += 3;
        uvPtr += 2;
        k++;
      }
    }

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.userData = { segU, segV, width, length, uParam, vParam };

    const mat = rightPageMat.clone();
    mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }

  function updateTurnLeafPhysicsMesh(mesh, foldProgress, foldVelocity, timeSec, windStrength = 1.0) {
    if (!mesh || !mesh.geometry) return;
    const posAttr = mesh.geometry.attributes.position;
    const { width, length, uParam, vParam } = mesh.geometry.userData;
    const posArr = posAttr.array;

    const p = THREE.MathUtils.clamp(foldProgress, 0.0, 1.0);
    const liftEnv = Math.sin(p * Math.PI);
    const flutter = Math.sin(timeSec * 5.8) * 0.055 * (0.35 + windStrength * 0.45) * (0.18 + liftEnv);
    const foldAngle = p * Math.PI;
    const cornerPeel = Math.sin(p * Math.PI * 0.85) * 0.24;

    for (let k = 0; k < uParam.length; k++) {
      const u = uParam[k];
      const v = vParam[k];
      const zBase = (0.5 - v) * length;

      // Inertia drag makes the outer free edge trail behind the spine hinge
      const lag = THREE.MathUtils.clamp(foldVelocity * 0.19 * Math.sin(u * Math.PI * 0.88), -0.55, 0.55);
      const twist = cornerPeel * (1.0 - v) * u;
      const theta = THREE.MathUtils.clamp(foldAngle - lag + twist + flutter * u * u, 0.04, Math.PI - 0.04);

      const radial = 0.012 + u * width;
      const archLift = Math.sin(u * Math.PI * 0.92) * 0.036 + liftEnv * Math.sin(u * Math.PI) * 0.042;
      const spineDip = 0.23 * Math.abs(Math.cos(theta));

      const x = Math.cos(theta) * radial;
      const y = 0.075 + Math.sin(theta) * radial + archLift - spineDip * radial * 0.9;
      const z = zBase + liftEnv * Math.sin(u * Math.PI) * (0.5 - v) * 0.015;

      const idx = k * 3;
      posArr[idx] = x;
      posArr[idx + 1] = y;
      posArr[idx + 2] = z;
    }

    posAttr.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  // 3D draped silk ribbon bookmark
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0.02),
    new THREE.Vector3(0.01, 0.01, 0.20),
    new THREE.Vector3(0.03, -0.05, 0.26),
    new THREE.Vector3(0.05, -0.14, 0.29)
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 16, 0.012, 6, false);

  function buildMiniOpenBook() {
    const book = new THREE.Group();

    // 1. 3D Rounded Leather Spine + Raised Gold Spine Bands
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.position.set(0, 0.022, 0);
    spineMesh.scale.set(1.15, 0.72, 1.0);
    spineMesh.castShadow = true;
    book.add(spineMesh);

    for (const zBand of [-0.145, -0.05, 0.05, 0.145]) {
      const rib = new THREE.Mesh(spineRibGeo, goldTrimMat);
      rib.position.set(0, 0.022, zBand);
      rib.rotation.z = Math.PI * 1.04;
      rib.scale.set(1.15, 0.72, 1.0);
      book.add(rib);
    }

    // 2. Left & Right Hinged Hardcovers + Thick Arched 3D Page Blocks + Brass Corners
    for (const side of [-1, 1]) {
      const leafGroup = new THREE.Group();
      leafGroup.rotation.z = side * 0.23;

      const cover = new THREE.Mesh(coverBoardGeo, coverMat);
      if (side < 0) {
        cover.rotation.y = Math.PI;
      }
      cover.position.set(0, -0.002, 0);
      cover.castShadow = true;
      cover.receiveShadow = true;
      leafGroup.add(cover);

      // Gold/brass outer corner protectors
      for (const cz of [-0.20, 0.20]) {
        const corner = new THREE.Mesh(cornerGeo, goldTrimMat);
        corner.position.set(side * 0.298, -0.010, cz);
        leafGroup.add(corner);
      }

      // Thick 3D sculpted curved page stack
      const pageBlockGeo = side < 0 ? leftPageBlockGeo : rightPageBlockGeo;
      const pageMaterials = [side < 0 ? leftPageMat : rightPageMat, pageEdgeMat];
      const pageBlock = new THREE.Mesh(pageBlockGeo, pageMaterials);
      pageBlock.castShadow = true;
      pageBlock.receiveShadow = true;
      leafGroup.add(pageBlock);

      book.add(leafGroup);
    }

    // Deformable C-arch spring page-folding sheet anchored at spine
    const turnLeafMesh = createDeformableTurnLeaf();
    book.add(turnLeafMesh);
    updateTurnLeafPhysicsMesh(turnLeafMesh, 0.04, 0.0, 0.0, 1.0);

    // 3. Silk Ribbon Bookmark hanging out bottom of spine
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.castShadow = true;
    book.add(ribbonMesh);

    book.userData.turnLeafMesh = turnLeafMesh;
    return book;
  }

  // Open 3D book held by Mochi's flexible wire arms with pages facing Mochi's face
  const readingBookGroup = buildMiniOpenBook();
  readingBookGroup.name = 'MochiReadingBook';
  readingBookGroup.position.set(0, -0.10, 1.12);
  readingBookGroup.rotation.x = -0.82;
  readingBookGroup.visible = false;
  root.add(readingBookGroup);

  // World-anchored prop group (small rounded seat + dropped 3D book when Mochi tumbles off!)
  const propGroup = new THREE.Group();
  propGroup.name = 'MochiStudyProps';

  const roundedSeat = new THREE.Group();
  roundedSeat.name = 'SmallRoundedSeat';
  roundedSeat.visible = false;

  const woodBaseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8c5a3c'),
    roughness: 0.62,
    metalness: 0.04
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fbcfe8'),
    roughness: 0.82,
    metalness: 0.02
  });
  const pipingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f472b6'),
    roughness: 0.72,
    metalness: 0.04
  });

  // Wooden rounded stool base ring
  const woodBase = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.80, 0.09, 36), woodBaseMat);
  woodBase.position.y = 0.045;
  woodBase.castShadow = true;
  woodBase.receiveShadow = true;
  roundedSeat.add(woodBase);

  // Soft rounded plush pouf body + domed top cushion
  const cushionBody = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.90, 0.25, 36), cushionMat);
  cushionBody.position.y = 0.21;
  cushionBody.castShadow = true;
  cushionBody.receiveShadow = true;
  roundedSeat.add(cushionBody);

  const cushionTopGeo = new THREE.SphereGeometry(0.89, 32, 16);
  cushionTopGeo.scale(1.0, 0.20, 1.0);
  const cushionTop = new THREE.Mesh(cushionTopGeo, cushionMat);
  cushionTop.position.y = 0.335;
  cushionTop.receiveShadow = true;
  roundedSeat.add(cushionTop);

  const pipingGeo = new THREE.TorusGeometry(0.875, 0.038, 12, 36);
  pipingGeo.rotateX(Math.PI / 2);
  const pipingMesh = new THREE.Mesh(pipingGeo, pipingMat);
  pipingMesh.position.y = 0.325;
  roundedSeat.add(pipingMesh);

  // Cute center tuft button on top of rounded seat
  const buttonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), pipingMat);
  buttonMesh.scale.set(1.2, 0.45, 1.2);
  buttonMesh.position.y = 0.48;
  roundedSeat.add(buttonMesh);

  propGroup.add(roundedSeat);

  // Dropped 3D book beside the seat when Mochi falls off asleep
  const droppedBookGroup = buildMiniOpenBook();
  droppedBookGroup.name = 'DroppedStudyBook';
  droppedBookGroup.position.set(0.32, 0.05, 1.16);
  droppedBookGroup.rotation.set(0.08, -0.45, 0.14);
  droppedBookGroup.visible = false;
  propGroup.add(droppedBookGroup);

  // Optional 3D desk accessories on propGroup (all start hidden until user enables them)
  const mugGroup = new THREE.Group();
  mugGroup.visible = false;
  const mugMat = new THREE.MeshStandardMaterial({ color: '#fdf2f8', roughness: 0.3 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: '#5c3317', roughness: 0.25 });
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.28, 18), mugMat);
  mugBody.position.y = 0.14;
  mugBody.castShadow = true;
  mugGroup.add(mugBody);
  const mugCoffee = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), coffeeMat);
  mugCoffee.rotation.x = -Math.PI * 0.5;
  mugCoffee.position.y = 0.27;
  mugGroup.add(mugCoffee);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 16, Math.PI), mugMat);
  mugHandle.rotation.z = -Math.PI * 0.5;
  mugHandle.position.set(0.15, 0.14, 0);
  mugGroup.add(mugHandle);
  mugGroup.position.set(-1.18, 0.0, 0.65);
  propGroup.add(mugGroup);

  const deskLampGroup = new THREE.Group();
  deskLampGroup.visible = false;
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.3, metalness: 0.75 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.35, side: THREE.DoubleSide });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.06, 20), brassMat);
  lampBase.position.y = 0.03;
  deskLampGroup.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.95, 12), brassMat);
  lampStem.position.y = 0.50;
  deskLampGroup.add(lampStem);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 20, 1, true), shadeMat);
  lampShade.position.set(0.12, 0.96, 0);
  lampShade.rotation.z = -0.45;
  deskLampGroup.add(lampShade);
  deskLampGroup.position.set(-1.35, 0.0, -0.35);
  propGroup.add(deskLampGroup);

  const plantGroup = new THREE.Group();
  plantGroup.visible = false;
  const potMat = new THREE.MeshStandardMaterial({ color: '#d97757', roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.55 });
  const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.22, 16), potMat);
  potMesh.position.y = 0.11;
  plantGroup.add(potMesh);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), leafMat);
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.06, 0.26, Math.sin(a) * 0.06);
    leaf.rotation.z = -Math.cos(a) * 0.45;
    leaf.rotation.x = Math.sin(a) * 0.45;
    plantGroup.add(leaf);
  }
  plantGroup.position.set(1.22, 0.0, -0.22);
  propGroup.add(plantGroup);

  const pillowMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 22, 14),
    new THREE.MeshStandardMaterial({ color: '#e0e7ff', roughness: 0.85 })
  );
  pillowMesh.scale.set(1.35, 0.34, 0.95);
  pillowMesh.position.set(1.05, 0.14, 0.45);
  pillowMesh.receiveShadow = true;
  pillowMesh.visible = false;
  propGroup.add(pillowMesh);

  const trophyGroup = new THREE.Group();
  trophyGroup.visible = false;
  const trophyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.22, 16), brassMat);
  trophyCup.position.y = 0.22;
  trophyGroup.add(trophyCup);
  const trophyStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.18), woodBaseMat);
  trophyStand.position.y = 0.05;
  trophyGroup.add(trophyStand);
  trophyGroup.position.set(1.18, 0.0, 0.72);
  propGroup.add(trophyGroup);

  // Pre-allocated 3D Quaternion helpers (Zero GC per frame)
  const _qYaw = new THREE.Quaternion();
  const _qPitch = new THREE.Quaternion();
  const _qRoll = new THREE.Quaternion();
  const _qFall = new THREE.Quaternion();
  const _qTotal = new THREE.Quaternion();
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);

  // Animation & physics state for creature motion (coupled to GPGPU fur inertia)
  const animState = {
    time: 0,
    baseScale: 1.0,
    baseX: 0.0,
    baseY: 0.0,
    baseZ: 0.0,
    blinkTimer: 0,
    nextBlink: 2.8,
    boopImpulse: 0,
    boopPhase: 0,
    prevPosition: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    angularVelocity: new THREE.Vector3(),
    targetLook: new THREE.Vector2(0, 0),
    currentLook: new THREE.Vector2(0, 0),
    // Interactive expressive states
    isDancing: false,
    danceWeight: 0.0,
    dancePhase: 0.0,
    isSleeping: false,
    sleepTimer: 0.0,
    sleepWeight: 0.0,
    isStudying: false,
    studyTimer: 0.0,
    studyStage: 'idle', // 'idle' | 'reading' | 'drowsy' | 'falling' | 'asleep_off_seat'
    seatWeight: 0.0,
    studyFallX: 0.0,
    studyFallZ: 0.0,
    studySeatLiftY: 0.0,
    scaredTimer: 0.0,
    scaredPuff: 0.0,
    isSqueezing: false,
    targetSqueeze: 0.0,
    squeezeAmount: 0.0,
    squeezeVelocity: 0.0,
    handSize: 1.0,
    handLength: 1.0,
    bookZ: 1.12,
    isWriting: false,
    writingReactTimer: 0.0,
    isHandshaking: false,
    handshakeTimer: 0.0,
    handshakeWeight: 0.0,
    handshakeTargetX: 0.36,
    handshakeTargetY: 0.08,
    handshakeTargetZ: 1.26,
    pageFoldPos: 0.04,
    pageFoldVel: 0.0,
    pageFoldTarget: 0.04,
    pageFlipActive: false,
    pageAutoTimer: 0.0,
    speakTimer: 0.0,
    speakDuration: 1.2,
    speakMood: 'happy',
    isUserSpeaking: false,
    // Driven configs from 20 Sleep Positions, 12 Study/Reading/Writing styles, Gestures & 270 Options
    sleepPose: null,
    studyStyle: null,
    readingPos: null,
    writingPos: null,
    externalStudyControlled: false,
    externalStudyStage: 'reading', // 'reading' | 'drowsy' | 'falling' | 'asleep_off_seat'
    externalFallElapsed: 0.0,
    gestureTimer: 0.0,
    gestureDuration: 2.0,
    gestureType: null,
    moodOverrides: {
      wink: false,
      extraBlush: 0.0,
      earPerky: 0.0,
      floatUp: 0.0,
      meltAmount: 0.0,
      gentleSway: false,
      bouncy: false,
      curiousSniff: false,
      eyeSquint: 0.0,
      eyeWide: 0.0,
      headTiltZ: 0.0,
      headPitch: 0.0,
      sleepyEyes: 0.0,
      dizzySway: false,
      frozenStun: false,
      randomLook: false,
      cursorFollow: true,
      partyGroove: false
    },
    propVisibility: {
      forceSeat: false,
      forceBook: false,
      glasses: false,
      nightCap: false,
      gradCap: false,
      mug: false,
      lamp: false,
      plant: false,
      pillow: false,
      trophy: false
    },
    audioReact: {
      bassBounce: 0.0,
      cheekPlosive: 0.0,
      earTreble: 0.0,
      earAltBeat: 0.0,
      pitchTilt: 0.0,
      squashStretch: 0.0,
      tongueFlap: true
    }
  };

  let externalSpeakingAperture = 0.0;
  let externalSpeakingShake = 0.0;

  function setExternalSpeaking(aperture = 0.0, shake = 0.0) {
    externalSpeakingAperture = Math.max(0.0, Math.min(1.0, aperture));
    externalSpeakingShake = shake;
  }

  function startSpeaking(duration = 1.35, mood = 'happy') {
    animState.speakDuration = Math.max(0.45, duration);
    animState.speakTimer = animState.speakDuration;
    animState.speakMood = mood || 'happy';
  }

  function setListening(active) {
    animState.isUserSpeaking = Boolean(active);
  }

  function setHandAppearance({ handSize, handLength, handColor } = {}) {
    if (handSize !== undefined && Number.isFinite(Number(handSize))) {
      animState.handSize = THREE.MathUtils.clamp(Number(handSize), 0.45, 2.2);
    }
    if (handLength !== undefined && Number.isFinite(Number(handLength))) {
      animState.handLength = THREE.MathUtils.clamp(Number(handLength), 0.55, 1.9);
    }
    if (typeof handColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(handColor.trim())) {
      const hex = handColor.trim();
      blackHandMat.color.set(hex);
      blackJointMat.color.set(hex).offsetHSL(0, 0, 0.08);
    }

    const sHand = animState.handSize;
    const lArm = animState.handLength;
    animState.bookZ = 0.22 + 0.90 * lArm;
    const jointScale = 0.65 + 0.35 * sHand;
    for (const bh of blackHands) {
      bh.shoulderBall.scale.setScalar(jointScale);
      bh.handGroup.scale.setScalar(sHand);
    }
  }

  function notifyUserWriting() {
    animState.writingReactTimer = 1.65;
  }

  function setWriting(val) {
    const next = Boolean(val);
    animState.isWriting = next;
    if (next) {
      animState.isHandshaking = false;
      animState.handshakeTimer = 0.0;
      if (!animState.isStudying) {
        setStudying(true);
      }
      animState.isWriting = true;
    }
  }

  function setHandshake(active, duration = 4.2) {
    const next = Boolean(active);
    animState.isHandshaking = next;
    if (next) {
      animState.isSleeping = false;
      animState.sleepTimer = 0.0;
      animState.isStudying = false;
      animState.isWriting = false;
      animState.studyStage = 'idle';
      animState.scaredTimer = 0.0;
      animState.handshakeTimer = duration > 0 ? duration : 9999;
      triggerBoop();
    } else {
      animState.handshakeTimer = 0.0;
    }
  }

  function setHandshakeTarget(x = 0.36, y = 0.08, z = 1.26) {
    animState.handshakeTargetX = THREE.MathUtils.clamp(x, -0.5, 0.75);
    animState.handshakeTargetY = THREE.MathUtils.clamp(y, -0.35, 0.45);
    animState.handshakeTargetZ = THREE.MathUtils.clamp(z, 0.85, 1.55);
  }

  function triggerPageFlip() {
    if (!animState.isStudying && !animState.propVisibility.forceBook) {
      animState.propVisibility.forceBook = true;
    }
    animState.pageFoldPos = 0.03;
    animState.pageFoldVel = 2.6;
    animState.pageFoldTarget = 0.98;
    animState.pageFlipActive = true;
  }

  function setSleepPoseConfig(pos) {
    animState.sleepPose = pos || null;
  }

  function setStudyPoseConfig({ studyStyle, readingPos, writingPos } = {}) {
    if (studyStyle !== undefined) animState.studyStyle = studyStyle;
    if (readingPos !== undefined) animState.readingPos = readingPos;
    if (writingPos !== undefined) animState.writingPos = writingPos;
  }

  function setExternalStudyStage(stage) {
    animState.externalStudyControlled = true;
    if (stage !== animState.externalStudyStage) {
      animState.externalStudyStage = stage;
      if (stage === 'falling') {
        animState.externalFallElapsed = 0.0;
      }
    }
  }

  function triggerGesture(type, duration = 2.0) {
    if (type === 'reset') {
      animState.gestureType = null;
      animState.gestureTimer = 0.0;
      animState.gestureDuration = 2.0;
      animState.isSqueezing = false;
      animState.targetSqueeze = 0.0;
      return;
    }
    animState.gestureType = type;
    animState.gestureDuration = Math.max(0.4, duration);
    animState.gestureTimer = animState.gestureDuration;
    if (type === 'boop' || type === 'sneeze' || type === 'victory_hop' || type === 'perk_up') {
      triggerBoop();
    } else if (type === 'startle' || type === 'gasp_lean') {
      animState.scaredTimer = type === 'startle' ? 2.0 : 1.1;
      animState.scaredPuff = type === 'startle' ? 1.0 : 0.6;
      animState.boopImpulse = 1.25;
      animState.boopPhase = 0.0;
    } else if (type === 'squish' || type === 'head_pat') {
      animState.isSqueezing = true;
      animState.targetSqueeze = type === 'head_pat' ? 0.55 : 0.9;
      setTimeout(() => {
        animState.isSqueezing = false;
        animState.targetSqueeze = 0.0;
      }, 650);
    }
  }

  function setMoodOverrides(overrides = {}) {
    Object.assign(animState.moodOverrides, overrides);
  }

  function setPropVisibility(props = {}) {
    Object.assign(animState.propVisibility, props);
    glassesGroup.visible = Boolean(animState.propVisibility.glasses);
    nightCapGroup.visible = Boolean(animState.propVisibility.nightCap);
    gradCapGroup.visible = Boolean(animState.propVisibility.gradCap);
    mugGroup.visible = Boolean(animState.propVisibility.mug);
    deskLampGroup.visible = Boolean(animState.propVisibility.lamp);
    plantGroup.visible = Boolean(animState.propVisibility.plant);
    pillowMesh.visible = Boolean(animState.propVisibility.pillow);
    trophyGroup.visible = Boolean(animState.propVisibility.trophy);
  }

  function setAudioReactiveBoost({
    bassBounce,
    cheekPlosive,
    earTreble,
    earAltBeat,
    pitchTilt,
    squashStretch,
    tongueFlap
  } = {}) {
    if (bassBounce !== undefined) animState.audioReact.bassBounce = bassBounce;
    if (cheekPlosive !== undefined) animState.audioReact.cheekPlosive = cheekPlosive;
    if (earTreble !== undefined) animState.audioReact.earTreble = earTreble;
    if (earAltBeat !== undefined) animState.audioReact.earAltBeat = earAltBeat;
    if (pitchTilt !== undefined) animState.audioReact.pitchTilt = pitchTilt;
    if (squashStretch !== undefined) animState.audioReact.squashStretch = squashStretch;
    if (tongueFlap !== undefined) animState.audioReact.tongueFlap = tongueFlap;
  }

  // Spatial anchor position & viewer-facing orientation for AR plane placement or Head Perch
  const anchorPos = new THREE.Vector3(0, 0, 0);
  const targetAnchorPos = new THREE.Vector3(0, 0, 0);
  const startAnchorPos = new THREE.Vector3(0, 0, 0);
  let isPlaced = false;
  let isPlacing = false;
  let placeProgress = 1.0;
  let placeHopHeight = 0.0;
  let facingYaw = 0.0;
  let facingPitch = 0.0;
  let targetFacingYaw = 0.0;
  let targetFacingPitch = 0.0;
  let faceViewerHoldTimer = 0.0;

  // Head Perch Mode (Video ON -> sits right on user's head!)
  let headPerchActive = false;
  const headTargetPos = new THREE.Vector3(0, 0.35, 0);
  let headTargetScale = 0.26;
  let headTargetRoll = 0.0;
  let headSmoothScale = 0.26;
  let headSmoothRoll = 0.0;

  function setHeadPerchActive(active) {
    headPerchActive = Boolean(active);
    if (headPerchActive) {
      isPlaced = false;
      isPlacing = false;
      headSmoothScale = animState.baseScale;
    }
  }

  function setHeadPerchTarget(worldPos, scale, roll = 0.0) {
    if (worldPos) {
      headTargetPos.copy(worldPos);
    }
    if (Number.isFinite(scale) && scale > 0.05) {
      headTargetScale = scale;
    }
    if (Number.isFinite(roll)) {
      headTargetRoll = THREE.MathUtils.clamp(roll, -0.55, 0.55);
    }
  }

  function setDancing(val) {
    const next = Boolean(val);
    if (next) {
      animState.isSleeping = false;
      animState.sleepTimer = 0.0;
      animState.isStudying = false;
      animState.isWriting = false;
      animState.isHandshaking = false;
      animState.studyStage = 'idle';
      animState.scaredTimer = 0.0;
    }
    animState.isDancing = next;
  }

  function setSleeping(val) {
    const next = Boolean(val);
    if (next) {
      animState.isDancing = false;
      animState.isStudying = false;
      animState.isWriting = false;
      animState.isHandshaking = false;
      animState.studyStage = 'idle';
      animState.scaredTimer = 0.0;
      animState.isSqueezing = false;
      animState.targetSqueeze = 0.0;
      animState.sleepTimer = 0.0;
    } else {
      animState.sleepTimer = 0.0;
      if (animState.studyStage === 'asleep_off_seat' || animState.studyStage === 'falling') {
        animState.isStudying = false;
        animState.isWriting = false;
        animState.studyStage = 'idle';
      }
    }
    animState.isSleeping = next;
  }

  function setStudying(val) {
    const next = Boolean(val);
    if (next) {
      animState.isDancing = false;
      animState.isSleeping = false;
      animState.sleepTimer = 0.0;
      animState.sleepWeight = 0.0;
      animState.scaredTimer = 0.0;
      animState.isSqueezing = false;
      animState.targetSqueeze = 0.0;
      animState.studyTimer = 0.0;
      animState.studyStage = 'reading';
      animState.externalStudyStage = 'reading';
      animState.studyFallX = 0.0;
      animState.studyFallZ = 0.0;
      animState.studySeatLiftY = 0.36;
    } else {
      animState.studyStage = 'idle';
      animState.externalStudyStage = 'idle';
      animState.isSleeping = false;
      animState.isWriting = false;
      animState.sleepTimer = 0.0;
    }
    animState.isStudying = next;
  }

  function setSqueezing(active, amount = 0.92) {
    if (active && (animState.isSleeping || animState.sleepWeight > 0.15)) {
      triggerTouch({ isSqueeze: true });
      return;
    }
    animState.isSqueezing = Boolean(active);
    animState.targetSqueeze = active ? THREE.MathUtils.clamp(amount, 0.0, 1.0) : 0.0;
  }

  function triggerTouch({ isSqueeze = false, isBoop = false } = {}) {
    if (animState.isSleeping || animState.sleepWeight > 0.15 || animState.studyStage === 'asleep_off_seat') {
      // Immediately wake up and become startled/scared!
      animState.isSleeping = false;
      animState.sleepTimer = 0.0;
      animState.sleepWeight = 0.0;
      animState.isDancing = false;
      if (animState.isStudying) {
        animState.isStudying = false;
        animState.studyStage = 'idle';
      }
      animState.scaredTimer = 2.1;
      animState.scaredPuff = 1.0;
      animState.boopImpulse = 1.25;
      animState.boopPhase = 0.0;
      return { wokeScared: true };
    }
    if (isBoop) {
      triggerBoop();
    }
    if (isSqueeze) {
      animState.isSqueezing = true;
      animState.targetSqueeze = 0.92;
    }
    return { wokeScared: false };
  }

  function placeAt(targetWorldPos, normal, animate = true, cameraPos = null) {
    if (!targetWorldPos) return;
    headPerchActive = false;
    isPlaced = true;
    const s = animState.baseScale;
    const targetCenterY = targetWorldPos.y + 0.94 * s;

    animState.targetLook.set(0, 0);
    animState.currentLook.set(0, 0);
    faceViewerHoldTimer = 1.4;

    if (cameraPos) {
      const dx = cameraPos.x - targetWorldPos.x;
      const dy = cameraPos.y - targetCenterY;
      const dz = cameraPos.z - targetWorldPos.z;
      const horizDist = Math.max(0.001, Math.hypot(dx, dz));
      targetFacingYaw = Math.atan2(dx, dz);
      targetFacingPitch = -Math.atan2(dy, horizDist) * 0.72;
      if (!animate) {
        facingYaw = targetFacingYaw;
        facingPitch = targetFacingPitch;
      }
    }

    if (animate) {
      startAnchorPos.copy(anchorPos);
      targetAnchorPos.set(targetWorldPos.x, targetCenterY, targetWorldPos.z);
      placeProgress = 0.0;
      isPlacing = true;
      placeHopHeight = Math.min(0.65, Math.max(0.18, startAnchorPos.distanceTo(targetAnchorPos) * 0.22));
      animState.boopImpulse = 0.85;
      animState.boopPhase = 0.0;
    } else {
      anchorPos.set(targetWorldPos.x, targetCenterY, targetWorldPos.z);
      targetAnchorPos.copy(anchorPos);
      isPlacing = false;
      placeProgress = 1.0;
    }
  }

  function resetPlacement(animate = true) {
    isPlaced = false;
    targetFacingYaw = 0.0;
    targetFacingPitch = 0.0;
    faceViewerHoldTimer = 0.0;
    animState.targetLook.set(0, 0);
    animState.currentLook.set(0, 0);
    const s = animState.baseScale;
    const ox = animState.baseX || 0.0;
    const oz = animState.baseZ || 0.0;
    const targetY = -0.94 + 0.94 * s;
    if (animate) {
      startAnchorPos.copy(anchorPos);
      targetAnchorPos.set(ox, targetY, oz);
      placeProgress = 0.0;
      isPlacing = true;
      placeHopHeight = Math.min(0.55, Math.max(0.18, startAnchorPos.distanceTo(targetAnchorPos) * 0.22));
      animState.boopImpulse = 0.85;
      animState.boopPhase = 0.0;
    } else {
      anchorPos.set(ox, targetY, oz);
      targetAnchorPos.set(ox, targetY, oz);
      startAnchorPos.set(ox, targetY, oz);
      facingYaw = 0.0;
      facingPitch = 0.0;
      isPlacing = false;
      placeProgress = 1.0;
      animState.boopImpulse = 0.0;
      animState.boopPhase = 0.0;
    }
  }

  function setEnvironmentScale(scale, offsetX = 0.0, offsetZ = 0.0) {
    const s = Number.isFinite(scale) && scale > 0 ? scale : 1.0;
    const ox = Number.isFinite(offsetX) ? offsetX : 0.0;
    const oz = Number.isFinite(offsetZ) ? offsetZ : 0.0;
    animState.baseScale = s;
    animState.baseX = ox;
    animState.baseY = -0.94 * (1.0 - s);
    animState.baseZ = oz;
    if (!isPlaced && !headPerchActive) {
      anchorPos.set(ox, -0.94 + 0.94 * s, oz);
      targetAnchorPos.copy(anchorPos);
      startAnchorPos.copy(anchorPos);
      facingYaw = 0.0;
      facingPitch = 0.0;
      targetFacingYaw = 0.0;
      targetFacingPitch = 0.0;
    }
  }

  function triggerBoop() {
    if (animState.isSleeping || animState.sleepWeight > 0.15) {
      return triggerTouch({ isBoop: true });
    }
    animState.boopImpulse = 1.0;
    animState.boopPhase = 0.0;
    return { wokeScared: false };
  }

  function update(dt, pointerNDC, cameraPos = null, isARMode = false) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    animState.time += safeDt;

    if (faceViewerHoldTimer > 0) {
      faceViewerHoldTimer = Math.max(0, faceViewerHoldTimer - safeDt);
    }

    // 1. Update Dance, Study (Read -> Drowsy -> Fall Off Seat -> Tired Sleep), Sleep, Scared & Squeeze states
    const targetDance = animState.isDancing ? 1.0 : 0.0;
    animState.danceWeight = THREE.MathUtils.damp(animState.danceWeight, targetDance, 7.5, safeDt);
    if (animState.danceWeight > 0.005) {
      animState.dancePhase += safeDt * 7.8; // lively 124 BPM bounce
    }

    let studyDrowsyNod = 0.0;
    let studyDrowsyYaw = 0.0;
    let studyDrowsyEyelid = 1.0;
    let studyFallImpactBounce = 0.0;
    let studyLookX = 0.0;
    let isActivelyReading = false;
    let bookDropP = 0.0;

    if (animState.gestureTimer > 0.0) {
      animState.gestureTimer = Math.max(0.0, animState.gestureTimer - safeDt);
      if (animState.gestureTimer <= 0.0) animState.gestureType = null;
    }

    const rPos = animState.readingPos;
    const sStyle = animState.studyStyle;
    const wPos = animState.writingPos;
    const activeSleepPose = animState.sleepPose;

    if (animState.isStudying) {
      animState.studyTimer += safeDt;
      const t = animState.studyTimer;
      const drivenStage = animState.externalStudyControlled ? animState.externalStudyStage : (
        t < 5.6 ? 'reading' : (t < 8.4 ? 'drowsy' : (t < 9.05 ? 'falling' : 'asleep_off_seat'))
      );

      if (drivenStage === 'reading' || drivenStage === 'waking') {
        animState.studyStage = 'reading';
        isActivelyReading = true;
        animState.studyFallX = THREE.MathUtils.damp(animState.studyFallX, 0.0, 14.0, safeDt);
        animState.studyFallZ = THREE.MathUtils.damp(animState.studyFallZ, 0.0, 14.0, safeDt);
        animState.studySeatLiftY = THREE.MathUtils.damp(animState.studySeatLiftY, 0.36, 14.0, safeDt);
        const speedMult = sStyle ? (sStyle.pageSpeed || 1.0) : 1.0;
        studyLookX = Math.sin(t * 2.1 * speedMult) * 0.28;
        if (rPos && rPos.drowsyAmount) {
          studyDrowsyNod = rPos.drowsyAmount * (0.5 + 0.5 * Math.sin(t * 2.4));
          studyDrowsyEyelid = 1.0 - rPos.drowsyAmount * 0.65;
        }
      } else if (drivenStage === 'drowsy') {
        animState.studyStage = 'drowsy';
        isActivelyReading = true;
        const bob1 = Math.sin(t * 2.6);
        const startleLift = Math.exp(-Math.pow(((t % 3.2) - 1.5) / 0.22, 2.0)) * 0.18;
        studyDrowsyNod = 0.24 + Math.max(0, bob1) * 0.16 - startleLift;
        studyDrowsyYaw = Math.sin(t * 1.9) * 0.14;
        studyDrowsyEyelid = THREE.MathUtils.clamp(0.45 + startleLift * 1.4 - Math.max(0, bob1) * 0.2, 0.18, 0.85);
        studyLookX = Math.sin(t * 1.1) * 0.12;
      } else if (drivenStage === 'falling') {
        animState.studyStage = 'falling';
        animState.externalFallElapsed += safeDt;
        const p = THREE.MathUtils.clamp(
          animState.externalStudyControlled ? animState.externalFallElapsed / 0.65 : (t - 8.4) / 0.65,
          0.0,
          1.0
        );
        bookDropP = p;
        const horizEase = 1.0 - Math.pow(1.0 - Math.min(1.0, p / 0.85), 2.2);
        animState.studyFallX = horizEase * 1.12;
        animState.studyFallZ = horizEase * 0.60;

        const dropP = Math.min(1.0, p / 0.68);
        const bounceP = p > 0.68 ? (p - 0.68) / 0.32 : 0.0;
        const floorBounce = p > 0.68 ? Math.abs(Math.sin(bounceP * Math.PI * 1.5)) * (1.0 - bounceP) * 0.095 : 0.0;
        animState.studySeatLiftY = 0.36 * Math.max(0.0, 1.0 - dropP * dropP) + floorBounce;
        studyFallImpactBounce = p > 0.66 ? Math.sin(bounceP * Math.PI) * (1.0 - bounceP) * 0.15 : 0.0;

        animState.isSleeping = true;
        animState.sleepTimer = 0.62 + p * 0.55;
      } else {
        animState.studyStage = 'asleep_off_seat';
        bookDropP = 1.0;
        animState.studyFallX = 1.12;
        animState.studyFallZ = 0.60;
        animState.studySeatLiftY = 0.0;
        animState.isSleeping = true;
      }
    } else if (animState.isSleeping && activeSleepPose && activeSleepPose.onSeat && animState.studyStage !== 'asleep_off_seat') {
      // Sleeping right on top of the small rounded seat cushion!
      animState.studyFallX = THREE.MathUtils.damp(animState.studyFallX, 0.0, 14.0, safeDt);
      animState.studyFallZ = THREE.MathUtils.damp(animState.studyFallZ, 0.0, 14.0, safeDt);
      animState.studySeatLiftY = THREE.MathUtils.damp(animState.studySeatLiftY, 0.36, 14.0, safeDt);
      if (activeSleepPose.withBook) {
        isActivelyReading = true;
      }
    } else {
      animState.studyFallX = THREE.MathUtils.damp(animState.studyFallX, 0.0, 14.0, safeDt);
      animState.studyFallZ = THREE.MathUtils.damp(animState.studyFallZ, 0.0, 14.0, safeDt);
      animState.studySeatLiftY = THREE.MathUtils.damp(animState.studySeatLiftY, 0.0, 16.0, safeDt);
    }

    // Also allow explicit gesture 'slip_off_seat'
    if (animState.gestureType === 'slip_off_seat') {
      const gp = THREE.MathUtils.clamp(1.0 - animState.gestureTimer / 2.0, 0, 1);
      animState.studyFallX = Math.sin(gp * Math.PI * 0.5) * 1.12;
      animState.studyFallZ = Math.sin(gp * Math.PI * 0.5) * 0.6;
      animState.studySeatLiftY = 0.0;
    }

    const sleepUsesSeat = Boolean(animState.isSleeping && activeSleepPose && activeSleepPose.onSeat);
    const showSeat = animState.isStudying || animState.studyStage === 'asleep_off_seat' || sleepUsesSeat || animState.propVisibility.forceSeat;
    animState.seatWeight = THREE.MathUtils.damp(animState.seatWeight, showSeat ? 1.0 : 0.0, 16.0, safeDt);

    if (animState.propVisibility.forceBook && !isActivelyReading && !animState.isSleeping) {
      isActivelyReading = true;
    }

    // Full 3D human-like tired collapse timing
    let tiredPreNod = 0.0;
    let tiredEyelid = 1.0;
    let fallThumpBounce = 0.0;
    if (animState.isSleeping) {
      animState.sleepTimer += safeDt;
      if (animState.studyStage === 'falling') {
        const p = THREE.MathUtils.clamp(
          animState.externalStudyControlled ? animState.externalFallElapsed / 0.65 : (animState.studyTimer - 8.4) / 0.65,
          0.0,
          1.0
        );
        animState.sleepWeight = THREE.MathUtils.clamp(0.18 + Math.pow(p, 0.72) * 0.82, 0.0, 1.0);
      } else if (animState.studyStage === 'asleep_off_seat') {
        animState.sleepWeight = 1.0;
      } else if (animState.sleepTimer < 0.44) {
        const preP = animState.sleepTimer / 0.44;
        tiredPreNod = preP * 0.28;
        tiredEyelid = 1.0 - preP * 0.78;
        animState.sleepWeight = preP * 0.14;
      } else {
        const collapseP = THREE.MathUtils.clamp((animState.sleepTimer - 0.44) / 0.38, 0.0, 1.0);
        const grav = collapseP * collapseP * (3.0 - 2.0 * collapseP);
        animState.sleepWeight = 0.14 + 0.86 * grav;
        fallThumpBounce = collapseP > 0.62 && collapseP < 1.0
          ? Math.sin(((collapseP - 0.62) / 0.38) * Math.PI) * 0.09
          : 0.0;
      }
    } else {
      animState.sleepTimer = 0.0;
      animState.sleepWeight = THREE.MathUtils.damp(animState.sleepWeight, 0.0, 28.0, safeDt);
    }

    if (animState.scaredTimer > 0.0) {
      animState.scaredTimer = Math.max(0.0, animState.scaredTimer - safeDt);
    }
    const targetScared = animState.scaredTimer > 0.0 ? Math.min(1.0, animState.scaredTimer * 1.4) : 0.0;
    animState.scaredPuff = THREE.MathUtils.damp(
      animState.scaredPuff,
      targetScared,
      targetScared > animState.scaredPuff ? 32.0 : 6.0,
      safeDt
    );

    // Second-order jiggly mochi spring for Squeeze rebound
    const sqStiffness = animState.isSqueezing ? 140.0 : 210.0;
    const sqDamping = animState.isSqueezing ? 16.0 : 10.5;
    const sqForce = -sqStiffness * (animState.squeezeAmount - animState.targetSqueeze) - sqDamping * animState.squeezeVelocity;
    animState.squeezeVelocity += sqForce * safeDt;
    animState.squeezeAmount = THREE.MathUtils.clamp(animState.squeezeAmount + animState.squeezeVelocity * safeDt, -0.22, 1.08);
    const clampedSqueeze = Math.max(0.0, animState.squeezeAmount);

    // Sync shader uniforms (shared by skinMaterial & passed out for furSystem)
    skinUniforms.uSqueezeAmount.value = clampedSqueeze;
    skinUniforms.uDanceWeight.value = animState.danceWeight;
    skinUniforms.uDancePhase.value = animState.dancePhase;
    skinUniforms.uSleepWeight.value = animState.sleepWeight;
    skinUniforms.uScaredPuff.value = animState.scaredPuff;
    const handshakeExcited = animState.isHandshaking ? 1.0 : 0.0;
    skinUniforms.uTailWagPhase.value += safeDt * (4.2 + animState.danceWeight * 4.5 + handshakeExcited * 3.8);
    skinUniforms.uTailWagAmp.value = THREE.MathUtils.lerp(
      skinUniforms.uTailWagAmp.value,
      0.075 + handshakeExcited * 0.095 + (animState.isUserSpeaking ? 0.05 : 0.0),
      Math.min(1.0, safeDt * 6.0)
    );

    if (animState.handshakeTimer > 0.0) {
      animState.handshakeTimer = Math.max(0.0, animState.handshakeTimer - safeDt);
      if (animState.handshakeTimer <= 0.0) {
        animState.isHandshaking = false;
      }
    }
    animState.handshakeWeight = THREE.MathUtils.damp(
      animState.handshakeWeight,
      animState.isHandshaking ? 1.0 : 0.0,
      9.0,
      safeDt
    );

    if (animState.writingReactTimer > 0.0) {
      animState.writingReactTimer = Math.max(0.0, animState.writingReactTimer - safeDt);
    }
    const writeW = (animState.isWriting && isActivelyReading)
      ? 1.0
      : (animState.writingReactTimer > 0.0 ? Math.min(1.0, animState.writingReactTimer * 1.6) : 0.0);

    if (animState.speakTimer > 0.0) {
      animState.speakTimer = Math.max(0.0, animState.speakTimer - safeDt);
    }
    const isSpeakingNow = animState.speakTimer > 0.01 || externalSpeakingAperture > 0.04;
    const speakSyllable = externalSpeakingAperture > 0.04
      ? externalSpeakingAperture
      : (isSpeakingNow
        ? Math.pow(0.5 + 0.5 * Math.sin(animState.time * 24.0) * Math.cos(animState.time * 9.5), 1.35)
        : 0.0);

    const moLook = animState.moodOverrides;

    // 2. Smooth eye/head tracking toward pointer, reading book, random look, or user writing
    if (isActivelyReading) {
      const writePeekY = writeW > 0.05 ? -0.45 * writeW : -0.34;
      const writePeekX = writeW > 0.05
        ? 0.14 + Math.sin(animState.time * (wPos ? wPos.scribbleSpeed : 1.0) * 3.8) * 0.12
        : studyLookX;
      animState.targetLook.set(writePeekX, writePeekY);
    } else if (animState.isSleeping) {
      animState.targetLook.set(0, -0.32);
    } else if (animState.gestureType === 'look_up' && animState.gestureTimer > 0) {
      animState.targetLook.set(Math.sin(animState.time * 1.4) * 0.12, 0.42);
    } else if (animState.gestureType === 'look_down' && animState.gestureTimer > 0) {
      animState.targetLook.set(Math.sin(animState.time * 1.4) * 0.12, -0.42);
    } else if (writeW > 0.05) {
      animState.targetLook.set(Math.sin(animState.time * 4.5) * 0.16, -0.38);
    } else if (animState.isUserSpeaking) {
      animState.targetLook.set(0.18, 0.16);
    } else if (moLook.randomLook) {
      animState.targetLook.set(
        Math.sin(animState.time * 0.95) * 0.36 + Math.cos(animState.time * 2.1) * 0.12,
        Math.sin(animState.time * 0.72) * 0.22
      );
    } else if (pointerNDC && moLook.cursorFollow !== false && faceViewerHoldTimer <= 0 && !headPerchActive) {
      animState.targetLook.set(pointerNDC.x * 0.35, pointerNDC.y * 0.25);
    } else {
      animState.targetLook.set(0, 0);
    }
    animState.currentLook.lerp(animState.targetLook, Math.min(1.0, safeDt * 9.0));

    // 3. Boop impulse decay
    if (animState.boopImpulse > 0.001) {
      animState.boopPhase += safeDt * 14.0;
      animState.boopImpulse *= Math.exp(-safeDt * 3.6);
    } else {
      animState.boopImpulse = 0.0;
    }

    // 4. Spatial Anchor (Head Perch vs AR Plane Placement vs Default)
    let hop = 0.0;
    if (headPerchActive && isARMode) {
      anchorPos.lerp(headTargetPos, Math.min(1.0, safeDt * 16.0));
      headSmoothScale = THREE.MathUtils.damp(headSmoothScale, headTargetScale, 14.0, safeDt);
      headSmoothRoll = THREE.MathUtils.damp(headSmoothRoll, headTargetRoll, 14.0, safeDt);
      animState.baseScale = headSmoothScale;
    } else if (isPlacing) {
      placeProgress += safeDt * 3.4;
      if (placeProgress >= 1.0) {
        placeProgress = 1.0;
        isPlacing = false;
        anchorPos.copy(targetAnchorPos);
        triggerBoop();
      } else {
        const p = placeProgress;
        anchorPos.lerpVectors(startAnchorPos, targetAnchorPos, p);
        hop = Math.sin(p * Math.PI) * placeHopHeight;
      }
    }

    // 5. Viewer-facing orientation in AR / Head Perch
    if ((isPlaced || isARMode) && cameraPos) {
      const dx = cameraPos.x - anchorPos.x;
      const dy = cameraPos.y - anchorPos.y;
      const dz = cameraPos.z - anchorPos.z;
      const horizDist = Math.max(0.001, Math.hypot(dx, dz));
      targetFacingYaw = Math.atan2(dx, dz);
      targetFacingPitch = headPerchActive ? -Math.atan2(dy, horizDist) * 0.35 : -Math.atan2(dy, horizDist) * 0.72;
    } else if (!isPlaced) {
      targetFacingYaw = 0.0;
      targetFacingPitch = 0.0;
    }

    const yawDiff = Math.atan2(Math.sin(targetFacingYaw - facingYaw), Math.cos(targetFacingYaw - facingYaw));
    facingYaw += yawDiff * Math.min(1.0, safeDt * 14.0);
    facingPitch += (targetFacingPitch - facingPitch) * Math.min(1.0, safeDt * 14.0);

    const s = animState.baseScale;
    const sleepW = animState.sleepWeight;
    const danceW = animState.danceWeight;
    const scaredW = animState.scaredPuff;
    const mo = animState.moodOverrides;
    const ar = animState.audioReact;

    const sleepBreathe = activeSleepPose && activeSleepPose.breatheRate ? activeSleepPose.breatheRate * 2.1 : 1.25;
    const breathRate = THREE.MathUtils.lerp(2.3, sleepBreathe, sleepW);
    const breathAmp = THREE.MathUtils.lerp(0.035, 0.052, sleepW);
    const breath = Math.sin(animState.time * breathRate) * breathAmp;

    const bodyLookScale = (isPlaced || isARMode) ? (faceViewerHoldTimer > 0 ? 0.0 : 0.08) : 1.0;
    const stunFactor = mo.frozenStun ? 0.15 : 1.0;
    const gType = animState.gestureTimer > 0 ? animState.gestureType : null;
    const gNorm = gType ? THREE.MathUtils.clamp(1.0 - animState.gestureTimer / Math.max(0.1, animState.gestureDuration), 0.0, 1.0) : 0.0;
    const gEnv = gType ? Math.sin(gNorm * Math.PI) : 0.0;

    const idleSwayX = Math.sin(animState.time * 1.35) * 0.06 * (1.0 - sleepW * 0.92) * stunFactor;
    const danceSwayX = Math.sin(animState.dancePhase) * 0.24 * danceW;
    const grooveSwayX = mo.partyGroove ? Math.sin(animState.time * 6.8) * 0.19 : 0.0;
    const scaredTrembleX = Math.sin(animState.time * 58.0) * 0.055 * scaredW;
    const moodSwayX = mo.gentleSway ? Math.sin(animState.time * 2.2) * 0.14 : (mo.dizzySway ? Math.sin(animState.time * 4.2) * 0.2 : 0.0);
    const gestureShakeX = (gType === 'shake' || gType === 'excited_flutter')
      ? Math.sin(animState.time * 38.0) * 0.14 : (gType === 'dodge' ? gEnv * 0.34 : (gType === 'sway' ? Math.sin(animState.time * 3.8) * 0.22 : 0.0));
    const swayX = (idleSwayX + danceSwayX + grooveSwayX + scaredTrembleX + moodSwayX + gestureShakeX + animState.currentLook.x * 0.15 * bodyLookScale * stunFactor) * s;

    const danceHopY = Math.abs(Math.sin(animState.dancePhase)) * 0.26 * danceW;
    const grooveHopY = mo.partyGroove ? Math.abs(Math.sin(animState.time * 6.8)) * 0.2 : 0.0;
    const moodBounceY = mo.bouncy ? Math.abs(Math.sin(animState.time * 4.8)) * 0.2 : 0.0;
    const scaredHopY = Math.abs(Math.sin(animState.time * 18.0)) * 0.14 * scaredW;
    const sleepDropY = (activeSleepPose && activeSleepPose.onSeat ? -0.08 : -0.28) * sleepW;
    const sleepForwardZ = (animState.studyStage === 'idle' && !(activeSleepPose && activeSleepPose.onSeat) ? 0.34 * sleepW : 0.0) * s;
    const gestureFloat = (gType === 'float' || gType === 'tiptoe') ? 0.34 * gEnv : 0.0;
    const gestureBounceY = (gType === 'bounce' || gType === 'victory_hop' || gType === 'cheer_pump')
      ? Math.abs(Math.sin(animState.time * 8.2)) * 0.24 * gEnv : 0.0;
    const floatLiftY = (mo.floatUp + gestureFloat) * s;
    const audioJumpY = (ar.bassBounce * 0.18 + ar.squashStretch * 0.12) * s;

    const jumpY =
      (Math.sin(animState.time * breathRate) * 0.045 * (1.0 - sleepW) * (isActivelyReading ? 0.25 : 1.0) * stunFactor +
        Math.abs(Math.sin(animState.boopPhase)) * animState.boopImpulse * 0.32 +
        danceHopY +
        grooveHopY +
        moodBounceY +
        gestureBounceY +
        scaredHopY +
        sleepDropY +
        animState.studySeatLiftY +
        fallThumpBounce +
        studyFallImpactBounce) *
        s + floatLiftY + audioJumpY;

    const danceSquash = Math.cos(animState.dancePhase * 2.0) * 0.08 * danceW;
    const reboundSquash = animState.squeezeAmount < 0 ? animState.squeezeAmount * 0.25 : 0.0;
    const thumpSquash = -(fallThumpBounce + studyFallImpactBounce) * 1.15;
    const meltSquash = -mo.meltAmount * 0.24 - ar.cheekPlosive * 0.14 - ar.squashStretch * 0.18;
    const stretchSquash = gType === 'stretch' ? gEnv * 0.22 : (gType === 'perk_up' ? gEnv * 0.14 : 0.0);
    const squash =
      1.0 +
      breath * stunFactor +
      danceSquash +
      reboundSquash +
      thumpSquash +
      meltSquash +
      stretchSquash +
      Math.cos(animState.boopPhase * 2.0) * animState.boopImpulse * 0.14;

    const prevX = root.position.x;
    const prevY = root.position.y;
    const prevZ = root.position.z;
    const prevRotZ = root.rotation.z;
    const prevRotY = root.rotation.y;

    const fallHeadScale = headPerchActive ? 0.56 : 1.0;
    const studyOffsetX = animState.studyFallX * fallHeadScale * s;
    const studyOffsetZ = animState.studyFallZ * fallHeadScale * s;

    root.position.set(
      anchorPos.x + swayX + studyOffsetX,
      anchorPos.y + jumpY + hop,
      anchorPos.z + studyOffsetZ + sleepForwardZ
    );
    const horizStretch = 1.0 / Math.sqrt(Math.max(0.45, squash));
    root.scale.set(horizStretch * s, Math.max(0.55, squash) * s, horizStretch * s);

    // Keep rounded seat & dropped 3D study book anchored neatly on the ground/head surface
    propGroup.position.set(anchorPos.x, anchorPos.y - 0.94 * s, anchorPos.z);
    propGroup.rotation.set(0, facingYaw, headPerchActive ? headSmoothRoll : 0.0);
    const hasAnyDeskProp = animState.propVisibility.mug || animState.propVisibility.lamp || animState.propVisibility.plant || animState.propVisibility.pillow || animState.propVisibility.trophy;
    if (animState.seatWeight > 0.02 || hasAnyDeskProp) {
      roundedSeat.visible = animState.seatWeight > 0.02;
      const seatPop = THREE.MathUtils.clamp(hasAnyDeskProp ? Math.max(animState.seatWeight, 1.0) : animState.seatWeight, 0.0, 1.0);
      propGroup.scale.set(s * seatPop, s * seatPop, s * seatPop);
      const showDropped = animState.studyStage === 'falling' || animState.studyStage === 'asleep_off_seat';
      droppedBookGroup.visible = showDropped;
      if (showDropped) {
        const bp = animState.studyStage === 'asleep_off_seat' ? 1.0 : bookDropP;
        const bDrop = Math.min(1.0, bp / 0.65);
        const bBounce = bp > 0.65 ? Math.sin(((bp - 0.65) / 0.35) * Math.PI) * (1.0 - bp) * 0.14 : 0.0;
        droppedBookGroup.position.set(
          THREE.MathUtils.lerp(0.06, 0.34, bp),
          0.54 * (1.0 - bDrop * bDrop) + 0.045 + bBounce,
          THREE.MathUtils.lerp(Math.max(0.84, animState.bookZ - 0.28), Math.max(1.18, animState.bookZ + 0.04), bp)
        );
        droppedBookGroup.rotation.set(
          THREE.MathUtils.lerp(0.68, 0.06, bDrop),
          THREE.MathUtils.lerp(0.0, -0.48, bp),
          THREE.MathUtils.lerp(0.24, 0.08, bDrop)
        );
      }
    } else {
      roundedSeat.visible = false;
      droppedBookGroup.visible = false;
    }

    // Full 3D Quaternion orientation
    const danceSpin = danceW * Math.sin(animState.dancePhase * 0.5) * 0.38;
    const gestureSpin = gType === 'spin'
      ? gNorm * Math.PI * 2.0 : (gType === 'shy_turn' ? 0.58 * gEnv : (gType === 'head_shake' ? Math.sin(animState.time * 16.0) * 0.28 * gEnv : 0.0));
    const readingTiltY = (isActivelyReading && rPos && rPos.bodyTilt) ? rPos.bodyTilt[1] : 0.0;
    const readingTiltX = (isActivelyReading && rPos && rPos.bodyTilt) ? rPos.bodyTilt[0] : 0.0;
    const readingTiltZ = (isActivelyReading && rPos && rPos.bodyTilt) ? rPos.bodyTilt[2] : 0.0;
    const writingTiltX = (writeW > 0.05 && wPos) ? wPos.tiltX * writeW : 0.0;
    const writingTiltZ = (writeW > 0.05 && wPos) ? wPos.tiltZ * writeW : 0.0;

    const gesturePitch = (gType === 'nod' || gType === 'double_blink_nod')
      ? Math.sin(animState.time * 12.0) * 0.22 * gEnv
      : (gType === 'bow' ? 0.42 * gEnv : (gType === 'sleepy_bob' ? Math.sin(animState.time * 3.4) * 0.22 * gEnv : (gType === 'gasp_lean' ? -0.24 * gEnv : 0.0)));
    const gestureRoll = gType === 'tilt_question'
      ? 0.28 * gEnv
      : ((gType === 'ear_wiggle' || gType === 'excited_flutter') ? Math.sin(animState.time * 24.0) * 0.12 * gEnv : 0.0);

    const baseYaw =
      facingYaw +
      danceSpin +
      gestureSpin +
      studyDrowsyYaw +
      readingTiltY +
      animState.currentLook.x * 0.38 * bodyLookScale * stunFactor +
      Math.sin(animState.time * 0.9) * (isPlaced || headPerchActive ? 0.03 : 0.08) * (1.0 - sleepW) * (isActivelyReading ? 0.25 : 1.0) * stunFactor;
    const basePitch =
      facingPitch +
      tiredPreNod +
      studyDrowsyNod +
      readingTiltX +
      writingTiltX +
      (mo.headPitch || 0.0) +
      gesturePitch +
      ar.pitchTilt * 0.25 +
      (isActivelyReading ? 0.08 : 0.0) -
      animState.currentLook.y * 0.22 * bodyLookScale * stunFactor +
      Math.cos(animState.time * 1.8) * (isPlaced || headPerchActive ? 0.02 : 0.04) * (1.0 - sleepW) * stunFactor;
    const baseRoll =
      (headPerchActive ? headSmoothRoll : 0.0) +
      (animState.isUserSpeaking ? 0.14 : 0.0) +
      (mo.headTiltZ || 0.0) +
      gestureRoll +
      readingTiltZ +
      writingTiltZ +
      ar.earTreble * 0.12 +
      (ar.earAltBeat ? Math.sin(animState.time * 12.0) * ar.earAltBeat * 0.18 : 0.0) -
      (swayX / s) * 0.35 +
      danceW * Math.cos(animState.dancePhase) * 0.14 +
      (mo.partyGroove ? Math.cos(animState.time * 6.8) * 0.14 : 0.0) +
      Math.sin(animState.boopPhase) * animState.boopImpulse * 0.18;

    _qTotal.setFromAxisAngle(_axisY, baseYaw);
    _qPitch.setFromAxisAngle(_axisX, basePitch);
    _qRoll.setFromAxisAngle(_axisZ, baseRoll);
    _qTotal.multiply(_qPitch).multiply(_qRoll);

    if (sleepW > 0.001) {
      if (activeSleepPose && activeSleepPose.bodyTilt && animState.studyStage !== 'asleep_off_seat') {
        const [pTilt, yTilt, rTilt] = activeSleepPose.bodyTilt;
        _qYaw.setFromAxisAngle(_axisY, sleepW * yTilt * 1.6);
        _qPitch.setFromAxisAngle(_axisX, sleepW * (pTilt * 1.6 + 0.15));
        _qRoll.setFromAxisAngle(_axisZ, -sleepW * (rTilt * 1.8 + 0.32));
      } else {
        _qYaw.setFromAxisAngle(_axisY, -sleepW * 0.38);
        _qPitch.setFromAxisAngle(_axisX, sleepW * 0.44);
        _qRoll.setFromAxisAngle(_axisZ, -sleepW * 1.22);
      }
      _qFall.copy(_qYaw).multiply(_qPitch).multiply(_qRoll);
      _qTotal.multiply(_qFall);
    }
    root.quaternion.copy(_qTotal);

    // 6. Keep facial features synced with vertex deformation
    const speakBobY = isSpeakingNow ? speakSyllable * 0.016 : 0.0;
    const faceYOffset = -sleepW * 0.04 + clampedSqueeze * 0.04 + danceW * Math.abs(Math.sin(animState.dancePhase)) * 0.04 + speakBobY;
    const faceZOffset = sleepW * 0.06 + clampedSqueeze * 0.09;
    const faceXOffset = sleepW * 0.03 + danceW * Math.sin(animState.dancePhase) * 0.09;
    faceGroup.position.set(faceXOffset, faceYOffset, faceZOffset);

    // Flexible bendable wire arms + 3D spring-folding book + friendly Handshake
    const gestureShowsHands = animState.gestureType === 'wave' || animState.gestureType === 'high_five' || animState.gestureType === 'peek' || animState.gestureType === 'hide_book' || animState.gestureType === 'fist_pump';
    const isHandshakeActive = animState.handshakeWeight > 0.03 && !isActivelyReading;
    blackHandsGroup.visible = isActivelyReading || gestureShowsHands || isHandshakeActive;
    readingBookGroup.visible = isActivelyReading || animState.gestureType === 'peek' || animState.gestureType === 'hide_book';

    if (readingBookGroup.visible) {
      const pageRate = (rPos && rPos.pageSpeed ? rPos.pageSpeed : (sStyle ? sStyle.pageSpeed : 1.0));
      animState.pageAutoTimer += safeDt * pageRate;
      if (animState.pageAutoTimer > 3.6 && !animState.pageFlipActive && !animState.isSleeping) {
        animState.pageAutoTimer = 0.0;
        animState.pageFoldPos = 0.03;
        animState.pageFoldVel = 2.4;
        animState.pageFoldTarget = 0.98;
        animState.pageFlipActive = true;
      }

      if (animState.gestureType === 'page_flip' && !animState.pageFlipActive) {
        animState.pageFoldPos = 0.03;
        animState.pageFoldVel = 2.8;
        animState.pageFoldTarget = 0.98;
        animState.pageFlipActive = true;
      }

      // 2nd-order damped spring physics for the folding paper sheet
      const pStiffness = animState.pageFlipActive ? 16.0 : 28.0;
      const pDamping = animState.pageFlipActive ? 5.6 : 8.5;
      const pForce = -pStiffness * (animState.pageFoldPos - animState.pageFoldTarget) - pDamping * animState.pageFoldVel;
      animState.pageFoldVel += pForce * safeDt;
      animState.pageFoldPos = THREE.MathUtils.clamp(animState.pageFoldPos + animState.pageFoldVel * safeDt, 0.01, 1.0);

      if (animState.pageFlipActive && animState.pageFoldPos > 0.95 && Math.abs(animState.pageFoldVel) < 0.25) {
        // Snap cleanly to next resting page on the right stack after finishing the fold
        animState.pageFlipActive = false;
        animState.pageFoldPos = 0.04;
        animState.pageFoldTarget = 0.04;
        animState.pageFoldVel = 0.0;
      }
      if (readingBookGroup.userData.turnLeafMesh) {
        updateTurnLeafPhysicsMesh(
          readingBookGroup.userData.turnLeafMesh,
          animState.pageFoldPos,
          animState.pageFoldVel,
          animState.time,
          1.0
        );
      }
    }

    if (blackHandsGroup.visible) {
      const bobMult = sStyle ? (sStyle.bobAmp || 1.0) : 1.0;
      const readBob = Math.sin(animState.time * 2.4) * 0.018 * bobMult;
      const drowsyDrop = studyDrowsyNod * 0.24;
      const styleTilt = sStyle ? (sStyle.bookTilt || 0.0) : 0.0;
      const readTilt = Math.sin(animState.time * 1.6) * 0.04 + styleTilt;
      const scribFreq = wPos ? (wPos.scribbleSpeed || 1.0) * 6.5 : 6.5;
      const writeNudge = writeW * Math.sin(animState.time * scribFreq) * 0.014;

      const rOff = (rPos && rPos.bookOffset) ? rPos.bookOffset : [0, 0, 0];
      const peekHideOffsetY = animState.gestureType === 'hide_book' ? 0.34 : 0.0;
      const peekOffsetX = animState.gestureType === 'peek' ? Math.sin(animState.time * 3.5) * 0.25 : 0.0;

      const bookX = (rOff[0] || 0) + peekOffsetX;
      const bookY = -0.10 + (rOff[1] || 0) + readBob - drowsyDrop + writeNudge + peekHideOffsetY;
      const bookZ = animState.bookZ + ((rOff[2] || 1.05) - 1.05) * 0.45 + drowsyDrop * 0.12;

      readingBookGroup.position.set(bookX, bookY, bookZ);
      readingBookGroup.rotation.x = -0.82 + drowsyDrop * 0.35;
      readingBookGroup.rotation.z = readTilt;

      const lArm = animState.handLength;
      const wireRadius = 0.024 * (0.65 + 0.35 * animState.handSize);

      for (const bh of blackHands) {
        const side = bh.side;
        const wireBow = Math.sin(animState.time * 2.4 + side * 0.5) * 0.032 + writeW * 0.02;
        const drowsySag = drowsyDrop * 0.55;
        const isWaving = side > 0 && (animState.gestureType === 'wave' || animState.gestureType === 'high_five' || animState.gestureType === 'fist_pump');
        const isRightWriting = side > 0 && isActivelyReading && writeW > 0.08 && !isWaving && !isHandshakeActive;

        if (bh.penGroup) {
          bh.penGroup.visible = isRightWriting;
          if (isRightWriting) {
            const pAng = wPos && wPos.penAngle !== undefined ? wPos.penAngle : 0.45;
            const scribFreq = wPos ? (wPos.scribbleSpeed || 1.0) * 9.5 : 9.5;
            bh.penGroup.rotation.set(
              pAng + Math.sin(animState.time * scribFreq * 0.7) * 0.08,
              0.0,
              0.24 + Math.cos(animState.time * scribFreq) * 0.14
            );
          }
        }

        bh.p0.set(side * 0.62, -0.06, 0.22);
        if (isHandshakeActive) {
          if (side > 0) {
            // Friendly warm handshake reach forward with gentle rhythmic handshake clasp bob
            const shakeBob = Math.sin(animState.time * 7.8) * 0.082 * animState.handshakeWeight;
            const reachW = animState.handshakeWeight;
            bh.p1.set(0.76, -0.04, 0.48);
            bh.p2.set(0.56, 0.04 + shakeBob * 0.45, 0.90);
            bh.p3.set(
              THREE.MathUtils.lerp(0.60, animState.handshakeTargetX, reachW),
              THREE.MathUtils.lerp(-0.18, animState.handshakeTargetY + shakeBob, reachW),
              THREE.MathUtils.lerp(0.45, animState.handshakeTargetZ, reachW)
            );
          } else {
            // Left arm relaxed neatly near tummy during handshake
            bh.p1.set(-0.74, -0.24, 0.34);
            bh.p2.set(-0.68, -0.40, 0.48);
            bh.p3.set(-0.54, -0.46, 0.56);
          }
        } else if (isWaving) {
          const waveY = animState.gestureType === 'wave' ? Math.sin(animState.time * 12.0) * 0.14 : 0.0;
          const waveX = animState.gestureType === 'wave' ? Math.cos(animState.time * 12.0) * 0.14 : 0.0;
          bh.p1.set(side * 0.86, 0.16, 0.36);
          bh.p2.set(side * 0.95, 0.44, 0.52);
          bh.p3.set(side * (0.82 + waveX), 0.68 + waveY, 0.66);
        } else if (isRightWriting) {
          const scribFreq = wPos ? (wPos.scribbleSpeed || 1.0) * 9.5 : 9.5;
          const lineAdvance = Math.sin(animState.time * (scribFreq * 0.16)) * 0.085;
          const scribX = Math.sin(animState.time * scribFreq) * 0.036 + lineAdvance;
          const scribZ = Math.cos(animState.time * scribFreq * 0.65) * 0.048;
          const liftTap = Math.max(0, Math.sin(animState.time * scribFreq * 0.35)) * 0.018;
          bh.p1.set(
            0.76 + scribX * 0.25 + (lArm - 1.0) * 0.06,
            -0.16 - drowsySag * 0.7,
            0.24 + 0.28 * lArm
          );
          bh.p2.set(
            0.48 + scribX * 0.55,
            -0.06 - drowsySag * 0.9 + liftTap * 0.6,
            0.24 + 0.68 * lArm
          );
          const pageWriteX = bookX + 0.15 + scribX * writeW;
          const pageWriteY = bookY + 0.125 + liftTap * writeW;
          const pageWriteZ = bookZ - 0.02 + scribZ * writeW;
          bh.p3.set(pageWriteX, pageWriteY, pageWriteZ);
        } else {
          bh.p1.set(
            side * (0.76 + wireBow * 0.5 + (lArm - 1.0) * 0.08),
            -0.22 - drowsySag * 0.9,
            0.24 + 0.28 * lArm
          );
          bh.p2.set(
            side * (0.58 + wireBow * 0.8),
            -0.22 - drowsySag * 1.15 + readBob * 0.5,
            0.24 + 0.66 * lArm
          );
          const edgeY = bookY + 0.042 + side * Math.sin(readTilt) * 0.31;
          bh.p3.set(
            bookX + side * 0.312,
            edgeY,
            bookZ - 0.025
          );
        }

        updateWireArmGeometry(
          bh.wireGeo,
          bh.p0,
          bh.p1,
          bh.p2,
          bh.p3,
          wireRadius,
          _wireTipPos,
          _wireTipTan
        );
        bh.handGroup.position.copy(_wireTipPos);
        bh.handGroup.quaternion.setFromUnitVectors(_wireForwardAxis, _wireTipTan);
        if (isHandshakeActive && side > 0) {
          bh.handGroup.rotateZ(Math.PI * 0.45);
          bh.handGroup.rotateY(-0.18);
        } else {
          bh.handGroup.rotateY(-side * 0.42);
        }
      }
    }

    // Sync cute seated toe-bean feet (stay grounded cleanly!)
    for (const paw of paws) {
      paw.mesh.visible = true;

      const dancePawLift = danceW * Math.max(0, Math.sin(animState.dancePhase + paw.side * 1.4)) * 0.14;
      let px = paw.basePos.x * (1.0 - clampedSqueeze * 0.12) + danceW * Math.sin(animState.dancePhase) * 0.06;
      let py = paw.basePos.y + dancePawLift + scaredW * 0.10;
      let pz = paw.basePos.z + clampedSqueeze * 0.08;
      let rx = -0.22 + danceW * Math.sin(animState.dancePhase * 2.0) * 0.30 - scaredW * 0.35;
      let rz = 0;

      if (sleepW > 0.001) {
        if (paw.side > 0) {
          px = THREE.MathUtils.lerp(px, 0.44, sleepW);
          py = THREE.MathUtils.lerp(py, -0.74, sleepW);
          pz = THREE.MathUtils.lerp(pz, 0.56, sleepW);
          rz = sleepW * 0.32;
        } else {
          px = THREE.MathUtils.lerp(px, -0.26, sleepW);
          py = THREE.MathUtils.lerp(py, -0.74, sleepW);
          pz = THREE.MathUtils.lerp(pz, 0.62, sleepW);
          rx = THREE.MathUtils.lerp(rx, -0.28, sleepW);
        }
      }

      paw.mesh.position.set(px, py, pz);
      paw.mesh.rotation.x = rx;
      paw.mesh.rotation.z = rz;
    }

    // 7. Compute instantaneous creature velocity & angular velocity for GPGPU fur inertia
    animState.velocity.set(
      (root.position.x - prevX) / (safeDt * s),
      (root.position.y - prevY) / (safeDt * s),
      (root.position.z - prevZ) / (safeDt * s)
    );
    const dRotY = Math.atan2(Math.sin(root.rotation.y - prevRotY), Math.cos(root.rotation.y - prevRotY));
    const dRotZ = Math.atan2(Math.sin(root.rotation.z - prevRotZ), Math.cos(root.rotation.z - prevRotZ));
    animState.angularVelocity.set(
      0,
      dRotY / safeDt,
      dRotZ / safeDt
    );

    // 8. Expressive Eyes, Blush & Mouth
    animState.blinkTimer += safeDt;
    let blinkScaleY = 1.0;
    if (animState.blinkTimer > animState.nextBlink) {
      const blinkProgress = (animState.blinkTimer - animState.nextBlink) / 0.16;
      if (blinkProgress < 1.0) {
        blinkScaleY = Math.max(0.08, Math.abs(Math.cos(blinkProgress * Math.PI)));
      } else {
        animState.blinkTimer = 0;
        animState.nextBlink = 2.4 + Math.random() * 2.5;
      }
    }
    if (animState.boopImpulse > 0.25) {
      blinkScaleY = Math.min(blinkScaleY, 0.18);
    }

    const isScaredExpr = animState.scaredTimer > 0.05;
    const isSleepExpr = sleepW > 0.35 && !isScaredExpr;
    const isSqueezeExpr = clampedSqueeze > 0.22 && !isScaredExpr && !isSleepExpr;
    const isDanceExpr = danceW > 0.35 && !isScaredExpr && !isSleepExpr && !isSqueezeExpr;
    const isHandshakeExpr = animState.handshakeWeight > 0.35 && !isScaredExpr && !isSleepExpr && !isSqueezeExpr && !isDanceExpr;

    // Blush intensifies when squeezed, dancing, sleeping, handshaking, or perched on head
    blushMat.opacity = THREE.MathUtils.clamp(
      0.55 + mo.extraBlush + clampedSqueeze * 0.32 + danceW * 0.22 + sleepW * 0.15 + animState.handshakeWeight * 0.22 + (headPerchActive ? 0.12 : 0.0) - (isScaredExpr ? 0.25 : 0.0),
      0.2,
      0.95
    );
    for (const b of blushes) {
      b.mesh.position.x = b.basePos.x * (1.0 + clampedSqueeze * 0.11 + ar.cheekPlosive * 0.09);
    }

    // Mouth shakes & opens rhythmically when speaking cute words, switches to "o" when scared/sleeping
    const showBlep = animState.gestureType === 'blep' && animState.gestureTimer > 0 && !isSleepExpr;
    blepTongue.visible = showBlep;
    const isYawning = animState.gestureType === 'yawn' && animState.gestureTimer > 0;
    const showSpeakMouth = (isSpeakingNow || isYawning) && !isSleepExpr && !showBlep;
    speakMouthGroup.visible = showSpeakMouth;
    speakTongue.visible = Boolean(ar.tongueFlap);
    smileGroup.visible = !showSpeakMouth && !isScaredExpr && !isSleepExpr && !showBlep;
    shockMouth.visible = !showSpeakMouth && (isScaredExpr || isSleepExpr) && !showBlep;
    if (showSpeakMouth) {
      const mAmp = isYawning ? 0.85 : speakSyllable;
      const mShakeX = isYawning ? 0.0 : Math.sin(animState.time * 54.0) * 0.020;
      const mShakeY = isYawning ? 0.0 : Math.cos(animState.time * 42.0) * 0.012 - mAmp * 0.009;
      const mShakeRot = isYawning ? 0.0 : Math.sin(animState.time * 46.0) * 0.18;
      speakMouthGroup.position.set(mShakeX, 0.344 + mShakeY, 0.648);
      speakMouthGroup.rotation.z = mShakeRot;
      speakMouthGroup.scale.set(
        0.82 + 0.36 * (1.0 - mAmp) + Math.sin(animState.time * 38.0) * 0.08,
        0.28 + 1.02 * mAmp,
        1.0
      );
      nose.position.y = 0.395 + mAmp * 0.010;
    } else {
      nose.position.y = 0.395 + (mo.curiousSniff ? Math.sin(animState.time * 18.0) * 0.009 : 0.0);
      if (isScaredExpr) {
        const shockPulse = 1.0 + Math.sin(animState.time * 36.0) * 0.12;
        shockMouth.scale.set(shockPulse, shockPulse, 1.0);
      } else if (isSleepExpr) {
        const breathMouth = 0.38 + 0.14 * (0.5 + 0.5 * Math.sin(animState.time * 1.25));
        shockMouth.scale.set(breathMouth * 0.9, breathMouth, 1.0);
      }
    }

    const ES = 0.80;
    for (const eye of eyes) {
      eye.pivot.position.x = eye.basePos.x * (1.0 - clampedSqueeze * 0.06);

      if (isScaredExpr) {
        eye.sclera.visible = true;
        eye.sleepArc.visible = false;
        eye.eyeball.visible = true;
        eye.iris.visible = true;
        eye.catchlightMain.visible = true;
        eye.catchlightSub.visible = true;
        eye.pivot.scale.set(ES * 1.18, ES * 1.24, ES * 1.05);
        eye.eyeball.scale.set(0.72, 0.72, 1.0);
        eye.iris.scale.set(0.65, 0.65, 1.0);
        eye.catchlightMain.position.x = -eye.side * 0.025 + Math.sin(animState.time * 52.0) * 0.014;
        eye.catchlightMain.position.y = 0.028 + Math.cos(animState.time * 47.0) * 0.014;
      } else if (isSleepExpr) {
        eye.sclera.visible = false;
        eye.eyeball.visible = true;
        eye.iris.visible = false;
        eye.catchlightMain.visible = false;
        eye.catchlightSub.visible = false;
        eye.sleepArc.visible = true;
        eye.pivot.scale.set(ES * 0.84, ES * (0.18 + (1.0 - sleepW) * 0.35), ES);
        eye.eyeball.scale.set(0.82, 0.22, 0.82);
      } else if (isSqueezeExpr) {
        eye.sclera.visible = false;
        eye.sleepArc.visible = true;
        eye.eyeball.visible = true;
        eye.iris.visible = true;
        eye.catchlightMain.visible = true;
        eye.catchlightSub.visible = true;
        eye.pivot.scale.set(ES * 1.06, ES * Math.max(0.18, 1.0 - clampedSqueeze * 0.82), ES);
        eye.eyeball.scale.set(1.0, 1.0, 1.0);
        eye.iris.scale.set(1.0, 1.0, 1.0);
      } else if (isDanceExpr) {
        eye.sclera.visible = false;
        eye.sleepArc.visible = false;
        eye.eyeball.visible = true;
        eye.iris.visible = true;
        eye.catchlightMain.visible = true;
        eye.catchlightSub.visible = true;
        const happySquint = 0.52 + 0.25 * Math.sin(animState.dancePhase * 2.0);
        eye.pivot.scale.set(ES * 1.05, ES * Math.min(blinkScaleY, happySquint), ES);
        eye.eyeball.scale.set(1.0, 1.0, 1.0);
        eye.iris.scale.set(1.0, 1.0, 1.0);
      } else if (isHandshakeExpr) {
        eye.sclera.visible = false;
        eye.sleepArc.visible = false;
        eye.eyeball.visible = true;
        eye.iris.visible = true;
        eye.catchlightMain.visible = true;
        eye.catchlightSub.visible = true;
        const warmSquint = 0.72 + 0.12 * Math.sin(animState.time * 7.8);
        eye.pivot.scale.set(ES * 1.04, ES * Math.min(blinkScaleY, warmSquint), ES);
        eye.eyeball.scale.set(1.0, 1.0, 1.0);
        eye.iris.scale.set(1.0, 1.0, 1.0);
        eye.catchlightMain.position.x = -eye.side * 0.042 + animState.currentLook.x * 0.025;
        eye.catchlightMain.position.y = 0.056 + animState.currentLook.y * 0.022;
      } else {
        const winkScale = (mo.wink && eye.side < 0) ? 0.14 : 1.0;
        const moodSquint = mo.sleepyEyes ? (1.0 - mo.sleepyEyes * 0.72) : (mo.eyeSquint ? (1.0 - mo.eyeSquint * 0.42) : 1.0);
        const wideScaleY = mo.eyeWide ? (1.0 + mo.eyeWide * 0.18) : 1.0;
        const doubleBlinkFactor = (animState.gestureType === 'double_blink_nod' && animState.gestureTimer > 0)
          ? (Math.sin(animState.time * 22.0) > 0.45 ? 0.18 : 1.0)
          : 1.0;
        const drowsyScale = Math.min(blinkScaleY, tiredEyelid, studyDrowsyEyelid, winkScale, moodSquint, doubleBlinkFactor);
        eye.sclera.visible = Boolean(mo.eyeWide > 0.35);
        eye.sleepArc.visible = winkScale < 0.2 || mo.sleepyEyes > 0.75;
        eye.eyeball.visible = true;
        eye.iris.visible = winkScale > 0.2;
        eye.catchlightMain.visible = winkScale > 0.2;
        eye.catchlightSub.visible = winkScale > 0.2;
        eye.pivot.scale.set(ES * (mo.eyeWide ? 1.08 : 1.0), ES * drowsyScale * wideScaleY, ES);
        eye.eyeball.scale.set(1.0, 1.0, 1.0);
        eye.iris.scale.set(1.0, 1.0, 1.0);
        const dizzyX = mo.dizzySway ? Math.sin(animState.time * 9.0 + eye.side) * 0.025 : 0.0;
        const dizzyY = mo.dizzySway ? Math.cos(animState.time * 9.0 + eye.side) * 0.025 : 0.0;
        eye.catchlightMain.position.x = -eye.side * 0.042 + animState.currentLook.x * 0.028 + dizzyX;
        eye.catchlightMain.position.y = 0.052 + animState.currentLook.y * 0.025 + dizzyY;
      }
    }
  }

  return {
    root,
    propGroup,
    bodyMesh,
    bodyGeometry,
    skinMaterial,
    skinUniforms,
    animState,
    setEnvironmentScale,
    setHeadPerchActive,
    setHeadPerchTarget,
    isHeadPerchActive: () => headPerchActive,
    setDancing,
    isDancing: () => animState.isDancing,
    setSleeping,
    isSleeping: () => animState.isSleeping,
    setStudying,
    isStudying: () => animState.isStudying,
    setWriting,
    isWriting: () => animState.isWriting,
    setHandshake,
    setHandshakeTarget,
    isHandshaking: () => animState.isHandshaking,
    triggerPageFlip,
    getStudyStage: () => animState.studyStage,
    setSleepPoseConfig,
    setStudyPoseConfig,
    setExternalStudyStage,
    triggerGesture,
    setMoodOverrides,
    setPropVisibility,
    setAudioReactiveBoost,
    setHandAppearance,
    notifyUserWriting,
    startSpeaking,
    setExternalSpeaking,
    setListening,
    setSqueezing,
    triggerTouch,
    triggerBoop,
    placeAt,
    resetPlacement,
    isPlaced: () => isPlaced,
    getAnchorPosition: () => anchorPos,
    update
  };
}
