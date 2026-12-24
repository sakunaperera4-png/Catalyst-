import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { MochiActivityMode, MochiColorPalette } from '../../data/mochiCreatureData';

export interface MochiVisualOptions {
  palette: MochiColorPalette;
  educationTier: number; // 0..3
  level: number; // 1..50
  graduated: boolean;
  stethoscopeEquipped: boolean;
  dayAccentHex: string;
  activityMode: MochiActivityMode;
  furLength?: number;
  glassDomeVisible?: boolean;
  autoRotate?: boolean;
  enableOrbit?: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / l, y / l, z / l];
}

function evaluateFollicleMask(x: number, y: number, z: number): number {
  const lx = x + 0.24;
  const rx = x - 0.24;
  const ey = y - 0.48;
  const ez = z - 0.55;
  const minEyeDist = Math.min(
    Math.sqrt(lx * lx + ey * ey * 1.12 + ez * ez),
    Math.sqrt(rx * rx + ey * ey * 1.12 + ez * ez)
  );
  if (minEyeDist < 0.112) return 0;
  const eyeMask = 0.26 + 0.74 * smoothstep(0.112, 0.195, minEyeDist);

  const mx = x / 1.25;
  const my = (y - 0.355) * 1.4;
  const mz = z - 0.635;
  const distMouth = Math.sqrt(mx * mx + my * my + mz * mz);
  const mouthMask = 0.22 + 0.78 * smoothstep(0.055, 0.135, distMouth);

  const bottomMask = smoothstep(-0.98, -0.68, y);
  const cheekDist = Math.min(
    Math.hypot(x + 0.44, y - 0.38, z - 0.42),
    Math.hypot(x - 0.44, y - 0.38, z - 0.42)
  );
  const cheekFluff = 1 + 0.22 * (1 - smoothstep(0, 0.36, cheekDist));
  const tailFluff = z < -0.52 ? 1 + 0.24 * smoothstep(-0.52, -0.95, z) : 1;
  return Math.max(0, Math.min(1.28, eyeMask * mouthMask * bottomMask * cheekFluff * tailFluff));
}

function evaluateGroomFlow(
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number
): [number, number, number] {
  let fx = x * 0.22;
  let fy = -0.86;
  let fz = (z - 0.08) * 0.22;

  if (z < -0.54) {
    const tailBlend = smoothstep(-0.54, -0.78, z);
    fx = THREE.MathUtils.lerp(fx, 0.14, tailBlend);
    fy = THREE.MathUtils.lerp(fy, 0.78, tailBlend);
    fz = THREE.MathUtils.lerp(fz, -0.45, tailBlend);
  } else {
    const eyeCenters: Array<[number, number, number]> = [
      [-0.24, 0.48, 0.55],
      [0.24, 0.48, 0.55],
    ];
    for (const [ex, ey, ez] of eyeCenters) {
      const dx = x - ex;
      const dy = y - ey;
      const dz = z - ez;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-5;
      if (d < 0.38) {
        const influence = (1 - d / 0.38) * 0.85;
        fx += (dx / d) * influence;
        fy += (dy / d) * influence * 0.6;
        fz += (dz / d) * influence * 0.3;
      }
    }
  }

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
    tx = 1;
    ty = 0;
    tz = 0;
  }
  return [tx, ty, tz];
}

function sculptBlobPosition(u: number, v: number, w: number): [number, number, number] {
  const headW = smoothstep(-0.08, 0.38, v);
  const torsoW = 1 - headW;

  const baseWidth = 0.68 + 0.22 * torsoW * Math.exp(-Math.pow((v + 0.38) / 0.48, 2));
  const baseDepth = 0.64 + 0.18 * torsoW * Math.exp(-Math.pow((v + 0.36) / 0.5, 2));
  const cheekPuff = 1 + 0.14 * Math.exp(-Math.pow((v - 0.32) / 0.26, 2)) * Math.max(0, w);
  const neckTuck = 1 - 0.15 * Math.exp(-Math.pow((v - 0.06) / 0.16, 2));

  let x = u * baseWidth * cheekPuff * neckTuck;
  let z = w * baseDepth * neckTuck + 0.04 * headW;
  let y = v * 0.96;

  if (v < -0.55) {
    const t = (-0.55 - v) / 0.45;
    y = -0.528 - Math.tanh(t * 1.2) * 0.3;
  }

  const leftEarDir = normalize3(-0.48, 0.85, 0.08);
  const rightEarDir = normalize3(0.48, 0.85, 0.08);
  const dotLEar = Math.max(0, u * leftEarDir[0] + v * leftEarDir[1] + w * leftEarDir[2]);
  const dotREar = Math.max(0, u * rightEarDir[0] + v * rightEarDir[1] + w * rightEarDir[2]);
  const earProfile = Math.pow(Math.max(dotLEar, dotREar), 14) * 0.36;
  x += u * earProfile * 0.82;
  y += v * earProfile * 0.95;
  z += w * earProfile * 0.45;

  const leftArmDir = normalize3(-0.92, -0.22, 0.32);
  const rightArmDir = normalize3(0.92, -0.22, 0.32);
  const dotLArm = Math.max(0, u * leftArmDir[0] + v * leftArmDir[1] + w * leftArmDir[2]);
  const dotRArm = Math.max(0, u * rightArmDir[0] + v * rightArmDir[1] + w * rightArmDir[2]);
  const armProfile = Math.pow(Math.max(dotLArm, dotRArm), 16) * 0.22;
  x += u * armProfile * 1.05;
  y += v * armProfile * 0.55;
  z += w * armProfile * 0.85;

  const leftThighDir = normalize3(-0.46, -0.78, 0.42);
  const rightThighDir = normalize3(0.46, -0.78, 0.42);
  const dotLThigh = Math.max(0, u * leftThighDir[0] + v * leftThighDir[1] + w * leftThighDir[2]);
  const dotRThigh = Math.max(0, u * rightThighDir[0] + v * rightThighDir[1] + w * rightThighDir[2]);
  const thighProfile = Math.pow(Math.max(dotLThigh, dotRThigh), 12) * 0.25;
  x += u * thighProfile * 0.65;
  y += v * thighProfile * 0.2;
  z += w * thighProfile * 1.32;

  const lx = x + 0.24;
  const rx = x - 0.24;
  const ey = y - 0.48;
  const ez = z - 0.55;
  const dEye = Math.min(Math.sqrt(lx * lx + ey * ey + ez * ez), Math.sqrt(rx * rx + ey * ey + ez * ez));
  if (dEye < 0.24) {
    z -= (1 - smoothstep(0, 0.24, dEye)) * 0.05;
  }

  return [x, y, z];
}

function createFluffyTailGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.56, -0.44),
    new THREE.Vector3(0.05, -0.45, -0.76),
    new THREE.Vector3(0.13, -0.1, -0.96),
    new THREE.Vector3(0.19, 0.28, -0.88),
  ]);
  const tubularSegs = 20;
  const radialSegs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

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

    let radius = 0.18 + 0.13 * Math.sin(t * Math.PI * 0.88);
    if (t > 0.88) radius *= Math.sin(((1 - t) / 0.12) * Math.PI * 0.5);
    if (t < 0.06) radius *= Math.sin((t / 0.06) * Math.PI * 0.5);

    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      positions.push(
        pt.x + radius * (c * norm.x + s * binorm.x),
        pt.y + radius * (c * norm.y + s * binorm.y),
        pt.z + radius * (c * norm.z + s * binorm.z)
      );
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

function populateFurAttributes(geom: THREE.BufferGeometry): void {
  const posAttr = geom.attributes.position;
  const normAttr = geom.attributes.normal;
  const count = posAttr.count;
  const maskArr = new Float32Array(count);
  const groomArr = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const nx = normAttr.getX(i);
    const ny = normAttr.getY(i);
    const nz = normAttr.getZ(i);
    maskArr[i] = evaluateFollicleMask(x, y, z);
    const [tx, ty, tz] = evaluateGroomFlow(x, y, z, nx, ny, nz);
    groomArr[i * 3] = tx;
    groomArr[i * 3 + 1] = ty;
    groomArr[i * 3 + 2] = tz;
  }

  geom.setAttribute('aFollicleMask', new THREE.BufferAttribute(maskArr, 1));
  geom.setAttribute('aGroomTangent', new THREE.BufferAttribute(groomArr, 3));
}

function mergeFurGeometries(geoA: THREE.BufferGeometry, geoB: THREE.BufferGeometry): THREE.BufferGeometry {
  const countA = geoA.attributes.position.count;
  const countB = geoB.attributes.position.count;
  const totalVerts = countA + countB;

  const mergeFloat = (name: string, itemSize: number) => {
    const arr = new Float32Array(totalVerts * itemSize);
    arr.set(geoA.attributes[name].array as Float32Array, 0);
    arr.set(geoB.attributes[name].array as Float32Array, countA * itemSize);
    return new THREE.BufferAttribute(arr, itemSize);
  };

  const idxA = geoA.index!.array;
  const idxB = geoB.index!.array;
  const mergedIdx = new Uint32Array(idxA.length + idxB.length);
  mergedIdx.set(idxA, 0);
  for (let i = 0; i < idxB.length; i++) mergedIdx[idxA.length + i] = idxB[i] + countA;

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', mergeFloat('position', 3));
  merged.setAttribute('normal', mergeFloat('normal', 3));
  merged.setAttribute('uv', mergeFloat('uv', 2));
  merged.setAttribute('aFollicleMask', mergeFloat('aFollicleMask', 1));
  merged.setAttribute('aGroomTangent', mergeFloat('aGroomTangent', 3));
  merged.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
  return merged;
}

const HAIR_BSDF_GLSL = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uTipColor;
  uniform vec3 uRimLightColor;
  uniform float uTime;

  vec3 evalHair(vec3 worldPos, vec3 surfNormal, vec3 hairTangent, float h, float seed) {
    vec3 N = normalize(surfNormal);
    vec3 T = normalize(hairTangent);
    vec3 V = normalize(cameraPosition - worldPos);
    vec3 L = normalize(vec3(0.58, 0.82, 0.72));
    vec3 Lrim = normalize(vec3(-0.65, 0.45, -0.78));

    float mixT = smoothstep(0.05, 0.92, pow(h, 0.82));
    vec3 tint = mix(vec3(0.92), vec3(1.08), fract(seed * 13.37));
    vec3 albedo = mix(uBaseColor, uTipColor, mixT) * tint;

    float ao = mix(0.28, 1.0, pow(clamp(h, 0.0, 1.0), 0.72));
    float NdotL = dot(N, L);
    float wrapDiff = clamp((NdotL + 0.48) / 1.48, 0.0, 1.0);
    float deepShadow = exp(-(1.0 - h) * 0.95);

    vec3 H = normalize(L + V);
    vec3 tShift = normalize(T + N * (-0.16));
    float dotTH = clamp(dot(tShift, H), -1.0, 1.0);
    float sinTH = sqrt(max(1e-4, 1.0 - dotTH * dotTH));
    float specR = pow(sinTH, 36.0) * 0.34 * smoothstep(-0.2, 0.2, NdotL);

    float forwardRim = pow(clamp(dot(V, -Lrim + N * 0.35), 0.0, 1.0), 2.5);
    float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.5);
    vec3 scatter = (forwardRim * 0.55 + fresnel * 0.48) * uRimLightColor * mix(uBaseColor, uTipColor, 0.78) * (0.4 + 0.6 * h);

    vec3 sky = mix(uTipColor, vec3(0.92, 0.95, 1.0), 0.62);
    vec3 gnd = uBaseColor * 0.42;
    vec3 hemi = mix(gnd, sky, N.y * 0.5 + 0.5) * 0.72;

    return albedo * (wrapDiff * deepShadow * 1.12 + hemi * ao) + specR * vec3(1.0, 0.97, 0.92) * (0.3 + 0.7 * h) + scatter;
  }
`;

const SHELL_VERT = /* glsl */ `
  attribute float aFollicleMask;
  attribute vec3 aGroomTangent;
  attribute float aShellIndex;
  uniform float uFurLength;
  uniform float uTime;
  uniform vec3 uInertia;
  uniform float uBoop;
  varying float vH;
  varying float vMask;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vNorm;
  varying vec3 vTan;

  void main() {
    float h = clamp(aShellIndex, 0.0, 1.0);
    vH = h;
    vMask = aFollicleMask;
    vLocal = position;

    vec3 pos = position;
    if (pos.z < -0.52) {
      float tailW = 1.0 - smoothstep(-1.08, -0.52, pos.z);
      pos.x += tailW * sin(uTime * 2.4) * 0.08;
    }

    vec3 N = normalize(normal + vec3(0.0, 0.0, 1e-5));
    vec3 G = normalize(aGroomTangent + vec3(0.0, 1e-5, 0.0));
    float effLen = uFurLength * aFollicleMask * (1.0 + uBoop * 0.24);
    float bend = pow(h, 1.55);

    vec3 wind = vec3(
      sin(position.y * 4.2 + uTime * 2.2) * 0.055,
      cos(position.x * 3.8 + uTime * 1.8) * 0.03,
      cos(position.z * 4.0 - uTime * 2.0) * 0.055
    );
    vec3 tangInertia = uInertia - N * min(0.0, dot(uInertia, N));
    vec3 displaced = pos + N * (h * effLen) + G * (bend * effLen * 0.34) + (tangInertia + wind) * bend * effLen;

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorld = worldPos.xyz;
    vNorm = normalize(mat3(modelMatrix) * N);
    vTan = normalize(mat3(modelMatrix) * normalize(N + G * 0.45 * h));
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SHELL_FRAG = /* glsl */ `
  ${HAIR_BSDF_GLSL}
  varying float vH;
  varying float vMask;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying vec3 vNorm;
  varying vec3 vTan;

  vec2 octUV(vec3 n) {
    vec3 d = n / (abs(n.x) + abs(n.y) + abs(n.z) + 1e-6);
    vec2 oct = d.y >= 0.0 ? d.xz : (1.0 - abs(d.zx)) * vec2(d.x >= 0.0 ? 1.0 : -1.0, d.z >= 0.0 ? 1.0 : -1.0);
    return oct * 0.5 + 0.5;
  }
  vec3 hash23(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(443.897, 441.423, 437.195));
    p3 += dot(p3, p3.yzx + 19.19);
    return fract((p3.xxz + p3.yxx) * p3.zyx);
  }
  void main() {
    if (vMask < 0.04) discard;
    vec2 uv = octUV(normalize(vLocal + vec3(0.0, 0.0, 1e-5))) * 68.0;
    vec2 cell = floor(uv);
    vec2 loc = fract(uv) - 0.5;
    vec3 rnd = hash23(cell);
    float maxH = mix(0.36, 1.0, rnd.z) * clamp(vMask * 1.1, 0.0, 1.0);
    if (vH > maxH) discard;
    float normH = clamp(vH / max(0.15, maxH), 0.0, 1.0);
    float maxR = 0.62 * (1.0 - pow(normH, 1.2));
    if (length(loc - (rnd.xy - 0.5) * 0.22) > maxR) discard;
    gl_FragColor = vec4(evalHair(vWorld, vNorm, vTan, vH, rnd.x), 1.0);
  }
`;

const STRAND_VERT = /* glsl */ `
  attribute vec3 aRootPos;
  attribute vec3 aRootNormal;
  attribute vec3 aGroomDir;
  attribute float aStrandSeed;
  attribute float aMaskValue;
  uniform float uFurLength;
  uniform float uTime;
  uniform vec3 uInertia;
  uniform float uBoop;
  varying float vH;
  varying float vU;
  varying float vSeed;
  varying vec3 vWorld;
  varying vec3 vNorm;
  varying vec3 vTan;

  void main() {
    float h = position.y;
    vH = h;
    vU = position.x;
    vSeed = aStrandSeed;

    if (aMaskValue < 0.05) {
      gl_Position = vec4(2.0, 2.0, 2.0, 0.0);
      return;
    }

    vec3 root = aRootPos;
    if (root.z < -0.52) {
      float tailW = 1.0 - smoothstep(-1.08, -0.52, root.z);
      root.x += tailW * sin(uTime * 2.4) * 0.08;
    }

    vec3 N = normalize(aRootNormal + vec3(0.0, 0.0, 1e-5));
    vec3 G = normalize(aGroomDir + vec3(0.0, 1e-5, 0.0));
    float totalLen = uFurLength * aMaskValue * (0.86 + 0.34 * fract(aStrandSeed * 17.31)) * 1.16 * (1.0 + uBoop * 0.25);
    float bend = pow(h, 1.55);
    vec3 wind = vec3(
      sin(aRootPos.y * 4.4 + uTime * 2.3 + aStrandSeed * 3.14) * 0.06,
      cos(aRootPos.x * 3.9 + uTime * 1.9) * 0.03,
      cos(aRootPos.z * 4.1 - uTime * 2.1 + aStrandSeed * 3.14) * 0.06
    );
    vec3 tangInertia = uInertia - N * min(0.0, dot(uInertia, N));
    vec3 spine = root + N * (h * totalLen) + G * (bend * totalLen * 0.36) + (tangInertia + wind) * bend * totalLen;
    vec3 localTan = normalize(N * (totalLen + 1e-4) + G * (0.55 * h * totalLen));

    vec3 worldSpine = (modelMatrix * vec4(spine, 1.0)).xyz;
    vec3 worldTan = normalize(mat3(modelMatrix) * localTan);
    vNorm = normalize(mat3(modelMatrix) * N);
    vTan = worldTan;

    vec3 viewDir = normalize(cameraPosition - worldSpine);
    vec3 right = normalize(cross(worldTan, viewDir) + vec3(1e-5, 0.0, 0.0));
    float scale = length(modelMatrix[0].xyz);
    float width = 0.025 * scale * (1.0 - pow(h, 1.35));
    vec3 finalWorld = worldSpine + right * (position.x * width);
    vWorld = finalWorld;
    gl_Position = projectionMatrix * viewMatrix * vec4(finalWorld, 1.0);
  }
`;

const STRAND_FRAG = /* glsl */ `
  ${HAIR_BSDF_GLSL}
  varying float vH;
  varying float vU;
  varying float vSeed;
  varying vec3 vWorld;
  varying vec3 vNorm;
  varying vec3 vTan;

  void main() {
    vec3 col = evalHair(vWorld, vNorm, vTan, vH, vSeed);
    float roundness = sqrt(max(0.2, 1.0 - vU * vU * 0.8));
    gl_FragColor = vec4(col * (0.84 + 0.22 * roundness), 1.0);
  }
`;

function buildHairTemplate(segments: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let s = 0; s <= segments; s++) {
    const h = s / segments;
    pos.push(-1, h, 0, 1, h, 0);
  }
  for (let s = 0; s < segments; s++) {
    const r0 = s * 2;
    const r1 = r0 + 2;
    idx.push(r0, r0 + 1, r1, r0 + 1, r1 + 1, r1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

/**
 * Creates a smooth procedural 3D Bio Stethoscope draped gracefully around Mochi's neck.
 */
function buildBioStethoscope(): { group: THREE.Group; chestGlowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  group.name = 'BioStethoscope';

  const tubeMat = new THREE.MeshStandardMaterial({
    color: '#0f766e',
    roughness: 0.42,
    metalness: 0.12,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.18,
    metalness: 0.92,
  });
  const chestGlowMat = new THREE.MeshStandardMaterial({
    color: '#34d399',
    emissive: '#10b981',
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.2,
  });

  // Curved flexible binaural tubing hugging Mochi's neck & draping down chest
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.24, 0.38),
    new THREE.Vector3(-0.48, 0.14, 0.05),
    new THREE.Vector3(0.0, 0.11, -0.45),
    new THREE.Vector3(0.48, 0.14, 0.05),
    new THREE.Vector3(0.34, 0.24, 0.38),
  ]);
  const neckTube = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 32, 0.028, 10, false), tubeMat);
  group.add(neckTube);

  // Left & Right front tails converging into chest piece
  const leftDrop = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.24, 0.38),
    new THREE.Vector3(-0.24, -0.02, 0.64),
    new THREE.Vector3(-0.08, -0.26, 0.72),
    new THREE.Vector3(0.0, -0.34, 0.74),
  ]);
  const rightDrop = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.24, 0.38),
    new THREE.Vector3(0.24, -0.02, 0.64),
    new THREE.Vector3(0.08, -0.26, 0.72),
    new THREE.Vector3(0.0, -0.34, 0.74),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(leftDrop, 18, 0.024, 10, false), tubeMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(rightDrop, 18, 0.024, 10, false), tubeMat));

  // Brushed metallic earpieces resting softly on shoulders
  for (const side of [-1, 1]) {
    const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), metalMat);
    earTip.position.set(side * 0.34, 0.24, 0.38);
    group.add(earTip);
  }

  // Acoustic Chest Piece Bell + Bio-Emerald Diaphragm Ring
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, -0.34, 0.77);
  chestGroup.rotation.x = 0.12;

  const metalBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.055, 24), metalMat);
  metalBezel.rotation.x = Math.PI * 0.5;
  chestGroup.add(metalBezel);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 10, 24), chestGlowMat);
  glowRing.position.z = 0.03;
  chestGroup.add(glowRing);

  const diaphragm = new THREE.Mesh(
    new THREE.CircleGeometry(0.084, 24),
    new THREE.MeshPhysicalMaterial({ color: '#ecfeff', roughness: 0.12, metalness: 0.3, clearcoat: 1 })
  );
  diaphragm.position.z = 0.031;
  chestGroup.add(diaphragm);

  group.add(chestGroup);
  return { group, chestGlowMat };
}

/**
 * Builds an articulated tiny long plush arm with a rounded paw and mini pink toe pad.
 */
function buildTinyLongArm(
  side: -1 | 1,
  armMat: THREE.MeshStandardMaterial,
  pawMat: THREE.MeshStandardMaterial
): { shoulder: THREE.Group; forearm: THREE.Group } {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.61, -0.05, 0.24);

  // Soft shoulder tuft
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), armMat);
  cap.scale.set(1.0, 0.92, 0.95);
  shoulder.add(cap);

  // Upper slim long arm segment extending downward from shoulder pivot
  const upperGeo = new THREE.CapsuleGeometry(0.082, 0.26, 8, 12);
  const upperMesh = new THREE.Mesh(upperGeo, armMat);
  upperMesh.position.set(0, -0.17, 0.02);
  shoulder.add(upperMesh);

  // Elbow pivot for forearm + paw
  const forearm = new THREE.Group();
  forearm.position.set(0, -0.32, 0.03);
  shoulder.add(forearm);

  const lowerGeo = new THREE.CapsuleGeometry(0.072, 0.24, 8, 12);
  const lowerMesh = new THREE.Mesh(lowerGeo, armMat);
  lowerMesh.position.set(0, -0.15, 0.04);
  lowerMesh.rotation.x = 0.22;
  forearm.add(lowerMesh);

  // Cute rounded paw at the end
  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), armMat);
  paw.scale.set(1.08, 0.86, 1.04);
  paw.position.set(0, -0.3, 0.09);
  forearm.add(paw);

  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), pawMat);
  pad.scale.set(1.05, 0.9, 0.45);
  pad.position.set(0, -0.3, 0.165);
  forearm.add(pad);

  for (let t = -1; t <= 1; t++) {
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), pawMat);
    bean.position.set(t * 0.032, -0.258 + (t === 0 ? 0.012 : 0), 0.16);
    forearm.add(bean);
  }

  return { shoulder, forearm };
}

function createSleepZTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.font = '800 84px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(165, 180, 252, 0.95)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#e0e7ff';
  ctx.fillText('Z', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface MochiEngineHandle {
  updateOptions: (opts: MochiVisualOptions) => void;
  boop: () => void;
  resetCamera: () => void;
  dispose: () => void;
}

export function mountMochiZenGardenOrb(
  container: HTMLElement,
  initialOptions: MochiVisualOptions
): MochiEngineHandle {
  const width = Math.max(120, container.clientWidth || 260);
  const height = Math.max(120, container.clientHeight || 260);

  // Detect software WebGL only to trim render cost cleanly
  const probeCanvas = document.createElement('canvas');
  const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  let isSoftwareGl = false;
  if (probeGl) {
    const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rName = String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rName);
    }
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // PMREM studio room environment for crisp glass rim, stethoscope & gold reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
  const DEFAULT_CAM_POS = new THREE.Vector3(0, 0.55, 5.15);
  camera.position.copy(DEFAULT_CAM_POS);
  camera.lookAt(0, 0.02, 0);

  // Full 360-degree interactive orbit controls (smooth damping, scroll zoom, optional auto-rotate)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, -0.08, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 7.4;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.rotateSpeed = 0.85;
  controls.autoRotateSpeed = 1.65;
  controls.enabled = Boolean(initialOptions.enableOrbit);
  controls.autoRotate = Boolean(initialOptions.autoRotate);
  controls.update();

  const resetCamera = () => {
    camera.position.copy(DEFAULT_CAM_POS);
    controls.target.set(0, -0.08, 0);
    controls.update();
  };

  // Crisp studio three-point lighting
  scene.add(new THREE.HemisphereLight('#f5f3ff', '#1e293b', 0.95));
  const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
  keyLight.position.set(3.2, 4.5, 4.2);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight('#a78bfa', 1.15);
  rimLight.position.set(-3.5, 2.2, -3.0);
  scene.add(rimLight);

  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  // =========================================================================
  // 1. Sculptural Zen Garden Ball Base (Moss Bed, Raked Sand, Pebbles, Dome)
  // =========================================================================
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: '#181c24',
    roughness: 0.36,
    metalness: 0.62,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.24,
    metalness: 0.88,
  });

  const baseBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 0.92, 0.32, 36),
    pedestalMat
  );
  baseBowl.position.y = -1.16;
  orbGroup.add(baseBowl);

  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.032, 12, 48), brassMat);
  brassRim.rotation.x = Math.PI * 0.5;
  brassRim.position.y = -1.0;
  orbGroup.add(brassRim);

  // Lush moss cushion & raked zen sand disc inside the ball
  const sandDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.24, 1.05, 0.14, 36),
    new THREE.MeshStandardMaterial({ color: '#d8d0be', roughness: 0.94, metalness: 0 })
  );
  sandDisc.position.y = -0.96;
  orbGroup.add(sandDisc);

  // Subtle concentric raked sand ridges
  const sandRidgeMat = new THREE.MeshStandardMaterial({ color: '#c4ba9f', roughness: 0.96 });
  for (const r of [0.76, 0.92, 1.08]) {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(r, 0.015, 6, 40), sandRidgeMat);
    ridge.rotation.x = Math.PI * 0.5;
    ridge.position.y = -0.89;
    orbGroup.add(ridge);
  }

  // Soft velvet moss patches + miniature zen stones
  const mossMat = new THREE.MeshStandardMaterial({ color: '#3f7d58', roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, metalness: 0.08 });
  const mossSpots: Array<[number, number, number, number]> = [
    [-0.78, -0.85, 0.28, 0.26],
    [0.74, -0.85, 0.34, 0.24],
    [-0.52, -0.85, -0.62, 0.3],
    [0.58, -0.85, -0.52, 0.28],
  ];
  for (const [mx, my, mz, mr] of mossSpots) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(mr, 12, 10), mossMat);
    patch.scale.set(1.2, 0.38, 1.1);
    patch.position.set(mx, my, mz);
    orbGroup.add(patch);
  }
  const stoneSpecs: Array<[number, number, number, number]> = [
    [-0.82, -0.78, 0.14, 0.15],
    [0.84, -0.8, 0.08, 0.12],
    [0.62, -0.79, -0.45, 0.14],
  ];
  for (const [sx, sy, sz, sr] of stoneSpecs) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), stoneMat);
    rock.scale.set(1.15, 0.72, 0.95);
    rock.position.set(sx, sy, sz);
    orbGroup.add(rock);
  }

  // Contact shadow disc under Mochi
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(0,0,0,0.48)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = -0.885;
  orbGroup.add(contactShadow);

  // Floating golden zen fireflies inside the dome
  const moteCount = isSoftwareGl ? 10 : 22;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const ang = (i / moteCount) * Math.PI * 2;
    const rad = 0.68 + ((i * 37) % 100) / 210;
    motePositions[i * 3] = Math.cos(ang) * rad;
    motePositions[i * 3 + 1] = -0.45 + ((i * 53) % 100) / 68;
    motePositions[i * 3 + 2] = Math.sin(ang) * rad;
    moteSeeds[i] = i * 1.37;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#fef08a',
    size: 0.065,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  orbGroup.add(motes);

  // =========================================================================
  // 2. Uploaded Sculpted Pocket Creature ("Mochi-Puff") + Analytical Fur
  // =========================================================================
  const creatureRoot = new THREE.Group();
  creatureRoot.position.set(0, -0.25, 0.05);
  creatureRoot.scale.setScalar(0.72);
  orbGroup.add(creatureRoot);

  const torsoGeo = new THREE.SphereGeometry(1, isSoftwareGl ? 28 : 44, isSoftwareGl ? 22 : 34);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const [sx, sy, sz] = sculptBlobPosition(tPos.getX(i), tPos.getY(i), tPos.getZ(i));
    tPos.setXYZ(i, sx, sy, sz);
  }
  torsoGeo.computeVertexNormals();
  populateFurAttributes(torsoGeo);

  const tailGeo = createFluffyTailGeometry();
  populateFurAttributes(tailGeo);

  const bodyGeometry = mergeFurGeometries(torsoGeo, tailGeo);
  torsoGeo.dispose();
  tailGeo.dispose();

  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialOptions.palette.skinColor),
    roughness: 0.78,
    metalness: 0.02,
  });
  creatureRoot.add(new THREE.Mesh(bodyGeometry, skinMat));

  const sharedFurUniforms = {
    uBaseColor: { value: new THREE.Color(initialOptions.palette.baseColor) },
    uTipColor: { value: new THREE.Color(initialOptions.palette.tipColor) },
    uRimLightColor: { value: new THREE.Color(initialOptions.palette.rimColor) },
    uFurLength: { value: 0.145 },
    uTime: { value: 0 },
    uInertia: { value: new THREE.Vector3(0, 0, 0) },
    uBoop: { value: 0 },
  };

  // Shells (14 hardware GL, 7 software GL)
  const shellCount = isSoftwareGl ? 7 : 14;
  const shellGeo = new THREE.InstancedBufferGeometry();
  shellGeo.index = bodyGeometry.index;
  shellGeo.attributes.position = bodyGeometry.attributes.position;
  shellGeo.attributes.normal = bodyGeometry.attributes.normal;
  shellGeo.attributes.aFollicleMask = bodyGeometry.attributes.aFollicleMask;
  shellGeo.attributes.aGroomTangent = bodyGeometry.attributes.aGroomTangent;
  const shellIdxArr = new Float32Array(shellCount);
  for (let i = 0; i < shellCount; i++) shellIdxArr[i] = (i + 1) / shellCount;
  shellGeo.setAttribute('aShellIndex', new THREE.InstancedBufferAttribute(shellIdxArr, 1));
  shellGeo.instanceCount = shellCount;
  const shellMat = new THREE.ShaderMaterial({
    vertexShader: SHELL_VERT,
    fragmentShader: SHELL_FRAG,
    uniforms: sharedFurUniforms,
    depthWrite: true,
    side: THREE.FrontSide,
  });
  const shellMesh = new THREE.Mesh(shellGeo, shellMat);
  shellMesh.frustumCulled = false;
  creatureRoot.add(shellMesh);

  // Tapered Instanced Strands (5,200 hardware GL, 1,400 software GL)
  const strandCount = isSoftwareGl ? 1400 : 5200;
  const bladeGeo = buildHairTemplate(isSoftwareGl ? 4 : 6);
  const strandGeo = new THREE.InstancedBufferGeometry();
  strandGeo.index = bladeGeo.index;
  strandGeo.attributes.position = bladeGeo.attributes.position;

  const posAttr = bodyGeometry.attributes.position;
  const normAttr = bodyGeometry.attributes.normal;
  const idxAttr = bodyGeometry.index!;
  const triCount = idxAttr.count / 3;
  const cdf = new Float32Array(triCount);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const cr = new THREE.Vector3();
  let totalArea = 0;
  for (let t = 0; t < triCount; t++) {
    vA.fromBufferAttribute(posAttr, idxAttr.getX(t * 3));
    vB.fromBufferAttribute(posAttr, idxAttr.getX(t * 3 + 1));
    vC.fromBufferAttribute(posAttr, idxAttr.getX(t * 3 + 2));
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    totalArea += cr.crossVectors(e1, e2).length() * 0.5;
    cdf[t] = totalArea;
  }

  const rootPosArr = new Float32Array(strandCount * 3);
  const rootNormArr = new Float32Array(strandCount * 3);
  const groomArr = new Float32Array(strandCount * 3);
  const seedArr = new Float32Array(strandCount);
  const maskArr = new Float32Array(strandCount);
  let prng = 133742;
  const rand = () => {
    prng = (prng * 1664525 + 1013904223) >>> 0;
    return prng / 4294967296;
  };
  let filled = 0;
  while (filled < strandCount) {
    const target = rand() * totalArea;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const i0 = idxAttr.getX(lo * 3);
    const i1 = idxAttr.getX(lo * 3 + 1);
    const i2 = idxAttr.getX(lo * 3 + 2);
    const r1 = Math.sqrt(rand());
    const r2 = rand();
    const w0 = 1 - r1;
    const w1 = r1 * (1 - r2);
    const w2 = r1 * r2;
    const px = posAttr.getX(i0) * w0 + posAttr.getX(i1) * w1 + posAttr.getX(i2) * w2;
    const py = posAttr.getY(i0) * w0 + posAttr.getY(i1) * w1 + posAttr.getY(i2) * w2;
    const pz = posAttr.getZ(i0) * w0 + posAttr.getZ(i1) * w1 + posAttr.getZ(i2) * w2;
    const mask = evaluateFollicleMask(px, py, pz);
    if (mask < 0.05) continue;

    let nx = normAttr.getX(i0) * w0 + normAttr.getX(i1) * w1 + normAttr.getX(i2) * w2;
    let ny = normAttr.getY(i0) * w0 + normAttr.getY(i1) * w1 + normAttr.getY(i2) * w2;
    let nz = normAttr.getZ(i0) * w0 + normAttr.getZ(i1) * w1 + normAttr.getZ(i2) * w2;
    const nL = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= nL; ny /= nL; nz /= nL;
    const [gx, gy, gz] = evaluateGroomFlow(px, py, pz, nx, ny, nz);

    const k3 = filled * 3;
    rootPosArr[k3] = px; rootPosArr[k3 + 1] = py; rootPosArr[k3 + 2] = pz;
    rootNormArr[k3] = nx; rootNormArr[k3 + 1] = ny; rootNormArr[k3 + 2] = nz;
    groomArr[k3] = gx; groomArr[k3 + 1] = gy; groomArr[k3 + 2] = gz;
    seedArr[filled] = filled / strandCount;
    maskArr[filled] = mask;
    filled++;
  }
  strandGeo.setAttribute('aRootPos', new THREE.InstancedBufferAttribute(rootPosArr, 3));
  strandGeo.setAttribute('aRootNormal', new THREE.InstancedBufferAttribute(rootNormArr, 3));
  strandGeo.setAttribute('aGroomDir', new THREE.InstancedBufferAttribute(groomArr, 3));
  strandGeo.setAttribute('aStrandSeed', new THREE.InstancedBufferAttribute(seedArr, 1));
  strandGeo.setAttribute('aMaskValue', new THREE.InstancedBufferAttribute(maskArr, 1));
  strandGeo.instanceCount = strandCount;

  const strandMat = new THREE.ShaderMaterial({
    vertexShader: STRAND_VERT,
    fragmentShader: STRAND_FRAG,
    uniforms: sharedFurUniforms,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  const strandMesh = new THREE.Mesh(strandGeo, strandMat);
  strandMesh.frustumCulled = false;
  creatureRoot.add(strandMesh);

  // Face: Glossy clearcoat eyes, iris, catchlights, blush, nose, W-smile
  const faceGroup = new THREE.Group();
  creatureRoot.add(faceGroup);

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#120d1a',
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  });
  const irisMat = new THREE.MeshBasicMaterial({ color: '#4c3274' });
  const hiMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const eyelidMat = new THREE.MeshBasicMaterial({ color: '#1b1124' });
  const eyes: THREE.Group[] = [];
  const pupilGroups: THREE.Group[] = [];
  const closedLids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const ep = new THREE.Group();
    ep.position.set(side * 0.24, 0.48, 0.61);
    ep.rotation.y = side * 0.24;
    ep.rotation.x = -0.05;
    ep.scale.setScalar(0.8);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 22, 16), eyeMat);
    ball.scale.set(0.96, 1.08, 0.68);
    ep.add(ball);

    // Inner tracking group so iris + specular catchlights visibly follow the pointer
    const pupilGroup = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), irisMat);
    iris.scale.set(0.92, 0.96, 0.42);
    iris.position.set(0, -0.015, 0.09);
    pupilGroup.add(iris);

    const pupilCore = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeMat);
    pupilCore.scale.set(0.92, 0.96, 0.36);
    pupilCore.position.set(0, -0.015, 0.105);
    pupilGroup.add(pupilCore);

    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), hiMat);
    c1.scale.set(1, 1.16, 0.34);
    c1.position.set(-side * 0.036, 0.046, 0.125);
    pupilGroup.add(c1);

    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), hiMat);
    c2.position.set(side * 0.042, -0.046, 0.122);
    pupilGroup.add(c2);

    ep.add(pupilGroup);
    faceGroup.add(ep);
    eyes.push(ep);
    pupilGroups.push(pupilGroup);

    // Cute curved closed eyelid arc for sleeping / resting
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.019, 8, 18, Math.PI * 0.88),
      eyelidMat
    );
    lid.position.set(side * 0.24, 0.47, 0.688);
    lid.rotation.y = side * 0.24;
    lid.rotation.x = Math.PI + 0.08;
    lid.rotation.z = -0.18;
    lid.visible = false;
    faceGroup.add(lid);
    closedLids.push(lid);
  }

  const blushMat = new THREE.MeshBasicMaterial({
    color: '#ff5c93',
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), blushMat);
    blush.scale.set(1.38, 0.75, 0.35);
    blush.position.set(side * 0.37, 0.34, 0.59);
    blush.rotation.y = side * 0.36;
    faceGroup.add(blush);
  }

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 14, 10),
    new THREE.MeshBasicMaterial({ color: '#ff94b8' })
  );
  nose.scale.set(1.3, 0.88, 0.75);
  nose.position.set(0, 0.395, 0.67);
  faceGroup.add(nose);

  const mouthMat = new THREE.MeshBasicMaterial({ color: '#3a102e' });
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 16, Math.PI * 0.92), mouthMat);
    arc.position.set(side * 0.036, 0.358, 0.665);
    arc.rotation.x = Math.PI + 0.15;
    arc.rotation.y = side * 0.14;
    faceGroup.add(arc);
  }

  // Seated furry feet + pink toe beans
  const footFurMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialOptions.palette.footColor),
    roughness: 0.78,
  });
  const pawMat = new THREE.MeshStandardMaterial({ color: '#ffbfd6', roughness: 0.55 });
  for (const side of [-1, 1]) {
    const fg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10), footFurMat);
    base.scale.set(1.02, 0.78, 1.15);
    fg.add(base);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), pawMat);
    pad.scale.set(1.05, 0.92, 0.42);
    pad.position.set(0, -0.015, 0.115);
    fg.add(pad);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), pawMat);
      toe.scale.set(0.95, 1.15, 0.45);
      toe.position.set(t * 0.044, t === 0 ? 0.062 : 0.048, 0.125);
      fg.add(toe);
    }
    fg.position.set(side * 0.35, -0.76, 0.58);
    fg.rotation.y = side * 0.24;
    fg.rotation.x = -0.22;
    creatureRoot.add(fg);
  }

  // Articulated Tiny Long Plush Arms (reach forward to hold & read book in Study mode!)
  const armMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialOptions.palette.tipColor).lerp(
      new THREE.Color(initialOptions.palette.baseColor),
      0.42
    ),
    roughness: 0.86,
    metalness: 0.02,
  });
  const leftArm = buildTinyLongArm(-1, armMat, pawMat);
  const rightArm = buildTinyLongArm(1, armMat, pawMat);
  creatureRoot.add(leftArm.shoulder, rightArm.shoulder);

  // Education Tier 1+: Golden Wire Reading Glasses
  const glassesGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.22, metalness: 0.9 });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.26, roughness: 0.05 });
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.011, 8, 22), goldMat);
    rim.position.set(side * 0.24, 0.48, 0.72);
    rim.rotation.y = side * 0.2;
    glassesGroup.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.128, 20), lensMat);
    lens.position.set(side * 0.24, 0.48, 0.715);
    lens.rotation.y = side * 0.2;
    glassesGroup.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.21, 8), goldMat);
  bridge.rotation.z = Math.PI * 0.5;
  bridge.position.set(0, 0.49, 0.735);
  glassesGroup.add(bridge);
  faceGroup.add(glassesGroup);

  // Open Study Book (shown at Education Tier 2+ OR whenever Mochi is studying!)
  const miniBook = new THREE.Group();
  miniBook.position.set(0, -0.34, 0.9);
  miniBook.rotation.x = -0.48;
  const coverMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.58 });
  const pageMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 0.12,
    roughness: 0.82,
  });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#94a3b8' });
  const leftBoard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.38), coverMat);
  leftBoard.position.set(-0.165, 0, 0);
  leftBoard.rotation.z = 0.24;
  const rightBoard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.38), coverMat);
  rightBoard.position.set(0.165, 0, 0);
  rightBoard.rotation.z = -0.24;
  const leftPages = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.034, 0.33), pageMat);
  leftPages.position.set(-0.15, 0.026, 0);
  leftPages.rotation.z = 0.24;
  const rightPages = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.034, 0.33), pageMat);
  rightPages.position.set(0.15, 0.026, 0);
  rightPages.rotation.z = -0.24;
  // Tiny printed lines on both open pages
  for (let row = 0; row < 4; row++) {
    const zPos = -0.095 + row * 0.062;
    const lLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.006, 0.014), lineMat);
    lLine.position.set(-0.15, 0.048, zPos);
    lLine.rotation.z = 0.24;
    const rLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.006, 0.014), lineMat);
    rLine.position.set(0.15, 0.048, zPos);
    rLine.rotation.z = -0.24;
    miniBook.add(lLine, rLine);
  }
  // Animated turning page leaf hinged along the center spine
  const pageFlipPivot = new THREE.Group();
  pageFlipPivot.position.set(0, 0.042, 0);
  const turningLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.008, 0.31),
    new THREE.MeshStandardMaterial({ color: '#fffbeb', roughness: 0.8, side: THREE.DoubleSide })
  );
  turningLeaf.position.set(0.125, 0, 0);
  pageFlipPivot.add(turningLeaf);
  miniBook.add(leftBoard, rightBoard, leftPages, rightPages, pageFlipPivot);
  creatureRoot.add(miniBook);

  // Floating 3D Sleep "Zzz" Sprites (shown only when activityMode === 'sleep')
  const sleepZTex = createSleepZTexture();
  const sleepZGroup = new THREE.Group();
  const sleepZSprites: Array<{ sprite: THREE.Sprite; mat: THREE.SpriteMaterial; phase: number }> = [];
  for (let i = 0; i < 3; i++) {
    const sm = new THREE.SpriteMaterial({
      map: sleepZTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(sm);
    sp.scale.setScalar(0.24 + i * 0.06);
    sleepZGroup.add(sp);
    sleepZSprites.push({ sprite: sp, mat: sm, phase: i * 0.33 });
  }
  orbGroup.add(sleepZGroup);

  // Education Tier 3+: Orbiting Scholar Star Halo
  const scholarHalo = new THREE.Group();
  scholarHalo.position.y = 0.62;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.8 })
    );
    star.position.set(Math.cos(ang) * 0.95, Math.sin(ang * 2) * 0.08, Math.sin(ang) * 0.95);
    scholarHalo.add(star);
  }
  creatureRoot.add(scholarHalo);

  // Graduation Cap (equipped on graduation after week ends)
  const gradCapGroup = new THREE.Group();
  const gradMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.45 });
  const gradBoard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.042, 0.58), gradMat);
  gradBoard.position.y = 0.12;
  const gradCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.13, 18), gradMat);
  gradCrown.position.y = 0.045;
  const gradTassel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.22, 8), goldMat);
  gradTassel.position.set(0.25, 0.02, 0.11);
  gradTassel.rotation.z = -0.28;
  gradCapGroup.add(gradBoard, gradCrown, gradTassel);
  gradCapGroup.position.set(0, 0.97, 0.05);
  gradCapGroup.rotation.x = -0.08;
  creatureRoot.add(gradCapGroup);

  // 3D Bio Stethoscope (unlocked & equipped on graduation!)
  const stethoscope = buildBioStethoscope();
  creatureRoot.add(stethoscope.group);

  // Outer Glass Zen Garden Dome Shell (depthWrite:false, subtle specular rim, zero extra pass!)
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    reflectivity: 0.9,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(1.42, 36, 28), glassDomeMat);
  glassDome.position.y = 0.04;
  orbGroup.add(glassDome);

  // Subtle rim highlight ring giving crystal depth
  const orbRimRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.425, 0.014, 8, 64),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.28, depthWrite: false })
  );
  orbRimRing.position.y = 0.04;
  orbGroup.add(orbRimRing);

  let currentOptions: MochiVisualOptions = initialOptions;

  const applyOptions = (opts: MochiVisualOptions) => {
    currentOptions = opts;
    sharedFurUniforms.uBaseColor.value.set(opts.palette.baseColor);
    sharedFurUniforms.uTipColor.value.set(opts.palette.tipColor);
    sharedFurUniforms.uRimLightColor.value.set(opts.palette.rimColor);
    if (typeof opts.furLength === 'number' && Number.isFinite(opts.furLength)) {
      sharedFurUniforms.uFurLength.value = Math.max(0.08, Math.min(0.22, opts.furLength));
    }
    skinMat.color.set(opts.palette.skinColor);
    footFurMat.color.set(opts.palette.footColor);
    armMat.color
      .set(opts.palette.tipColor)
      .lerp(new THREE.Color(opts.palette.baseColor), 0.42);
    rimLight.color.set(opts.dayAccentHex || opts.palette.rimColor);

    const studying = opts.activityMode === 'study';
    const sleeping = opts.activityMode === 'sleep';
    glassesGroup.visible = opts.educationTier >= 1 || studying;
    miniBook.visible = (opts.educationTier >= 2 || studying) && !sleeping;
    scholarHalo.visible = opts.educationTier >= 3 && !sleeping;
    gradCapGroup.visible = opts.graduated;
    stethoscope.group.visible = opts.graduated && opts.stethoscopeEquipped;
    sleepZGroup.visible = sleeping;

    const showDome = opts.glassDomeVisible !== false;
    glassDome.visible = showDome;
    orbRimRing.visible = showDome;

    controls.enabled = Boolean(opts.enableOrbit);
    controls.autoRotate = Boolean(opts.autoRotate);

    // Gentle size growth with level (0.68 -> 0.78)
    const lvScale = 0.68 + Math.min(50, Math.max(1, opts.level)) * 0.002;
    creatureRoot.scale.setScalar(lvScale);
  };
  applyOptions(initialOptions);

  // Global pointer gaze (eyes visibly track cursor across the entire viewport!) + drag-safe click boop
  let pointerX = 0;
  let pointerY = 0;
  let boopAmt = 0;
  let inertiaX = 0;
  let inertiaY = 0;
  let downX = 0;
  let downY = 0;

  const onWindowPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const scaleX = Math.max(180, window.innerWidth * 0.42);
    const scaleY = Math.max(180, window.innerHeight * 0.42);
    pointerX = Math.max(-1, Math.min(1, (e.clientX - cx) / scaleX));
    pointerY = Math.max(-1, Math.min(1, (e.clientY - cy) / scaleY));
  };
  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
      triggerBoop();
    }
  };
  const triggerBoop = () => {
    boopAmt = 1.0;
  };
  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
  renderer.domElement.addEventListener('pointerup', onPointerUp, { passive: true });

  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const nw = Math.max(120, entry.contentRect.width);
      const nh = Math.max(120, entry.contentRect.height);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    }
  });
  resizeObserver.observe(container);

  // Render loop with zero allocations & software-GL frame pacing
  const clock = new THREE.Clock();
  let rafId = 0;
  let timerId = 0;
  let disposed = false;
  let blinkTimer = 3.2;

  const stepAndRender = () => {
    if (disposed) return;
    if (!document.hidden) {
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();
      const mode = currentOptions.activityMode;
      const isStudying = mode === 'study';
      const isSleeping = mode === 'sleep';

      sharedFurUniforms.uTime.value = t;
      boopAmt = Math.max(0, boopAmt - dt * 2.4);
      sharedFurUniforms.uBoop.value = boopAmt;

      inertiaX = THREE.MathUtils.lerp(inertiaX, pointerX * 0.25, dt * 5);
      inertiaY = THREE.MathUtils.lerp(inertiaY, -pointerY * 0.2, dt * 5);
      sharedFurUniforms.uInertia.value.set(inertiaX, inertiaY, 0);

      // Breathing, posture & head tilt per mode
      const breathSpeed = isSleeping ? 1.15 : isStudying ? 2.0 : 2.2;
      const breathAmp = isSleeping ? 0.028 : 0.022;
      const targetY = isSleeping ? -0.34 : -0.25;
      const boopBounce = Math.sin(boopAmt * Math.PI) * (isSleeping ? 0.05 : 0.09);
      creatureRoot.position.y = THREE.MathUtils.lerp(
        creatureRoot.position.y,
        targetY + Math.sin(t * breathSpeed) * breathAmp + boopBounce,
        dt * 5
      );

      const targetRotY = isSleeping
        ? 0.14
        : isStudying
        ? Math.sin(t * 0.9) * 0.1 + pointerX * 0.16
        : pointerX * 0.44 + Math.sin(t * 0.55) * 0.1;
      const targetRotX = isSleeping
        ? 0.18
        : isStudying
        ? 0.16 + Math.sin(t * 1.6) * 0.035
        : pointerY * 0.18;
      const targetRotZ = isSleeping ? 0.08 + Math.sin(t * 0.9) * 0.02 : 0;

      creatureRoot.rotation.y = THREE.MathUtils.lerp(creatureRoot.rotation.y, targetRotY, dt * 5.2);
      creatureRoot.rotation.x = THREE.MathUtils.lerp(creatureRoot.rotation.x, targetRotX, dt * 5.2);
      creatureRoot.rotation.z = THREE.MathUtils.lerp(creatureRoot.rotation.z, targetRotZ, dt * 4.5);

      // Eye blinking, sleepy eyelids & expressive pointer-tracking pupils
      blinkTimer -= dt;
      let eyeScaleY = 1;
      const blinkNow = blinkTimer < 0.12 && blinkTimer > 0;
      if (blinkNow) eyeScaleY = 0.1;
      else if (blinkTimer <= 0) blinkTimer = 3.0 + (t % 2.4);

      const showClosedLids = isSleeping || blinkNow;
      const gazeX = isSleeping ? 0 : isStudying ? Math.sin(t * 1.85) * 0.036 : pointerX * 0.052;
      const gazeY = isSleeping ? -0.02 : isStudying ? -0.042 + Math.cos(t * 1.85) * 0.008 : -pointerY * 0.045;

      for (let i = 0; i < eyes.length; i++) {
        const ep = eyes[i];
        const pg = pupilGroups[i];
        const lid = closedLids[i];
        ep.visible = !isSleeping;
        ep.scale.y = 0.8 * (isSleeping ? 0.08 : eyeScaleY);
        lid.visible = showClosedLids;
        pg.position.x = THREE.MathUtils.lerp(pg.position.x, gazeX, dt * 11);
        pg.position.y = THREE.MathUtils.lerp(pg.position.y, gazeY, dt * 11);
      }

      // Articulated Tiny Long Arms choreography
      if (isStudying) {
        // Arms reach forward & inward to cradle the open study book!
        const readBob = Math.sin(t * 2.2) * 0.04;
        leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -1.08 + readBob, dt * 6),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.y, 0.36, dt * 6),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.34, dt * 6)
        );
        leftArm.forearm.rotation.set(
          THREE.MathUtils.lerp(leftArm.forearm.rotation.x, -0.58, dt * 6),
          0,
          THREE.MathUtils.lerp(leftArm.forearm.rotation.z, 0.42, dt * 6)
        );

        rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -1.08 + readBob, dt * 6),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, -0.36, dt * 6),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.34, dt * 6)
        );
        rightArm.forearm.rotation.set(
          THREE.MathUtils.lerp(rightArm.forearm.rotation.x, -0.58, dt * 6),
          0,
          THREE.MathUtils.lerp(rightArm.forearm.rotation.z, -0.42, dt * 6)
        );
      } else if (isSleeping) {
        // Cozy tucked arms against tummy/cheeks
        leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.78, dt * 4.5),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.y, 0.25, dt * 4.5),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.48, dt * 4.5)
        );
        leftArm.forearm.rotation.set(
          THREE.MathUtils.lerp(leftArm.forearm.rotation.x, -0.92, dt * 4.5),
          0,
          THREE.MathUtils.lerp(leftArm.forearm.rotation.z, 0.56, dt * 4.5)
        );
        rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.78, dt * 4.5),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, -0.25, dt * 4.5),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.48, dt * 4.5)
        );
        rightArm.forearm.rotation.set(
          THREE.MathUtils.lerp(rightArm.forearm.rotation.x, -0.92, dt * 4.5),
          0,
          THREE.MathUtils.lerp(rightArm.forearm.rotation.z, -0.56, dt * 4.5)
        );
      } else {
        // Relaxed playful sway + happy wave on boop
        const sway = Math.sin(t * 2.1) * 0.08;
        const wave = boopAmt * 0.85;
        leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.18 + sway * 0.4, dt * 5),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.y, 0.08, dt * 5),
          THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.42 - sway - wave, dt * 6)
        );
        leftArm.forearm.rotation.set(
          THREE.MathUtils.lerp(leftArm.forearm.rotation.x, -0.22, dt * 5),
          0,
          THREE.MathUtils.lerp(leftArm.forearm.rotation.z, -0.14 - wave * 0.4, dt * 6)
        );
        rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.18 - sway * 0.4, dt * 5),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.y, -0.08, dt * 5),
          THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.42 + sway + wave, dt * 6)
        );
        rightArm.forearm.rotation.set(
          THREE.MathUtils.lerp(rightArm.forearm.rotation.x, -0.22, dt * 5),
          0,
          THREE.MathUtils.lerp(rightArm.forearm.rotation.z, 0.14 + wave * 0.4, dt * 6)
        );
      }

      // Open book position + gentle page turn in Study mode
      if (miniBook.visible) {
        miniBook.position.y = isStudying
          ? -0.26 + Math.sin(t * 2.2) * 0.025
          : -0.42 + Math.sin(t * 2.5) * 0.03;
        miniBook.position.z = isStudying ? 0.82 : 0.94;
        pageMat.emissiveIntensity = isStudying ? 0.24 + Math.sin(t * 2.5) * 0.08 : 0.08;
        if (isStudying) {
          const flipCycle = (t * 0.55) % 1;
          const flipAngle = flipCycle < 0.35 ? (flipCycle / 0.35) * Math.PI : Math.PI;
          pageFlipPivot.rotation.z = flipAngle;
          pageFlipPivot.visible = true;
        } else {
          pageFlipPivot.visible = false;
        }
      }

      // Floating Zzz sprites drift upward during sleep
      if (sleepZGroup.visible) {
        for (let i = 0; i < sleepZSprites.length; i++) {
          const zItem = sleepZSprites[i];
          const p = (t * 0.36 + zItem.phase) % 1;
          zItem.sprite.position.set(
            0.34 + Math.sin(t * 1.9 + i * 2.1) * 0.14 + p * 0.34,
            0.22 + p * 0.92,
            0.42
          );
          zItem.mat.opacity = Math.sin(p * Math.PI) * 0.92;
          const sc = 0.2 + p * 0.16;
          zItem.sprite.scale.setScalar(sc);
        }
      }

      if (scholarHalo.visible) scholarHalo.rotation.y = t * 0.7;

      // Pulse bio-emerald stethoscope core gently
      if (stethoscope.group.visible) {
        stethoscope.chestGlowMat.emissiveIntensity = 0.65 + Math.sin(t * 3.1) * 0.3;
      }

      // Drift firefly motes (softer during sleep)
      moteMat.opacity = THREE.MathUtils.lerp(moteMat.opacity, isSleeping ? 0.42 : 0.85, dt * 3);
      const mArr = moteGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        mArr[i * 3 + 1] += Math.sin(t * 1.1 + moteSeeds[i]) * 0.0012;
      }
      moteGeo.attributes.position.needsUpdate = true;

      // Keep glass specular highlight ring facing camera & advance 360 orbit damping
      controls.update();
      orbRimRing.quaternion.copy(camera.quaternion);

      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      timerId = window.setTimeout(() => {
        if (!disposed) rafId = window.requestAnimationFrame(stepAndRender);
      }, 120);
    } else {
      rafId = window.requestAnimationFrame(stepAndRender);
    }
  };
  rafId = window.requestAnimationFrame(stepAndRender);

  return {
    updateOptions: applyOptions,
    boop: triggerBoop,
    resetCamera,
    dispose: () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onWindowPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      sleepZTex.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
