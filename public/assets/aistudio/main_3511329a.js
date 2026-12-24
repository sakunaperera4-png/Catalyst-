import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBlobCreature } from './blobCreature.js';
import { createGPUFurPhysics } from './gpuPhysics.js';
import { createGPUFurSystem } from './furSystem.js';
import { createMinimalUI, FUR_PRESETS } from './ui.js';
import { createEnvironmentManager } from './environments.js';
import { createMoodEffects } from './moodEffects.js';
import { createVisionTracker } from './visionTracker.js';
import { createVoiceCompanion } from './voiceCompanion.js';
import { createCuteAudioEngine } from './cuteAudioEngine.js';
import { createStudySleepEngine } from './studySleepEngine.js';
import { createGlassLogin } from './glassLogin.js';
import { CUTE_VOICE_PHRASES, BUILT_IN_CATEGORIES } from './optionsData.js';

const container = document.getElementById('canvas-container');
const uiContainer = document.getElementById('ui-root');
const hudHint = document.getElementById('hud-hint');

if (hudHint) {
  hudHint.textContent = 'Drag to pet · Hold to squeeze · Try Study, Study All, Sleep & Head Cam!';
}

const urlSearchParams = new URLSearchParams(window.location.search);
const forceWebGL = urlSearchParams.get('gpuFur') === '0' || urlSearchParams.get('mode') === 'webgl';
const initialGpuFur = !forceWebGL;

const APPEARANCE_STORAGE_KEY = 'mochi_appearance_settings_v1';
const APPEARANCE_HEX_RE = /^#[0-9a-fA-F]{6}$/;

const DEFAULT_APPEARANCE = {
  ...FUR_PRESETS[0],
  specularShift: -0.16,
  subsurfaceScatter: 1.0,
  keyColor: '#fff7ed',
  lightAngle: -74,
  lightIntensity: 1.35,
  rimIntensity: 1.35,
  ambientIntensity: 0.62,
  exposure: 1.08,
  windStrength: 0.95,
  environment: 'studio',
  gpuFurEnabled: initialGpuFur,
  headPerchMode: true,
  handSize: 1.0,
  handLength: 1.0,
  handColor: '#16131d'
};

function clampVal(v, min, max, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function validHex(v, fallback) {
  return typeof v === 'string' && APPEARANCE_HEX_RE.test(v.trim()) ? v.trim() : fallback;
}

const simState = {
  ...DEFAULT_APPEARANCE,
  isStudying: false,
  isDancing: false,
  isSleeping: false,
  soundEnabled: false,
  micEnabled: false
};

// User baseline snapshots (restored cleanly when built-in fur or lighting options are toggled OFF)
const userBaseline = {
  baseColor: simState.baseColor,
  tipColor: simState.tipColor,
  furLength: simState.furLength,
  curliness: simState.curliness,
  clumping: simState.clumping,
  specularShift: simState.specularShift,
  subsurfaceScatter: simState.subsurfaceScatter,
  keyColor: simState.keyColor,
  rimColor: '#c4b5fd',
  lightIntensity: simState.lightIntensity,
  rimIntensity: simState.rimIntensity,
  ambientIntensity: simState.ambientIntensity,
  exposure: simState.exposure
};

let hasSavedAppearance = false;
(function loadSavedAppearance() {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    hasSavedAppearance = true;
    simState.furLength = clampVal(saved.furLength, 0.06, 0.62, DEFAULT_APPEARANCE.furLength);
    simState.furDensity = clampVal(saved.furDensity, 0.12, 1.0, DEFAULT_APPEARANCE.furDensity);
    simState.curliness = clampVal(saved.curliness, 0.0, 1.0, DEFAULT_APPEARANCE.curliness);
    simState.clumping = clampVal(saved.clumping, 0.0, 1.0, DEFAULT_APPEARANCE.clumping);
    simState.roughness = clampVal(saved.roughness, 0.06, 0.95, DEFAULT_APPEARANCE.roughness);
    simState.specular = clampVal(saved.specular, 0.0, 2.0, DEFAULT_APPEARANCE.specular);
    simState.specularShift = clampVal(saved.specularShift, -0.45, 0.25, DEFAULT_APPEARANCE.specularShift);
    simState.subsurfaceScatter = clampVal(saved.subsurfaceScatter, 0.0, 2.2, DEFAULT_APPEARANCE.subsurfaceScatter);
    simState.baseColor = validHex(saved.baseColor, DEFAULT_APPEARANCE.baseColor);
    simState.tipColor = validHex(saved.tipColor, DEFAULT_APPEARANCE.tipColor);
    simState.keyColor = validHex(saved.keyColor, DEFAULT_APPEARANCE.keyColor);
    simState.lightAngle = clampVal(saved.lightAngle, -180, 180, DEFAULT_APPEARANCE.lightAngle);
    simState.lightIntensity = clampVal(saved.lightIntensity, 0.2, 2.5, DEFAULT_APPEARANCE.lightIntensity);
    simState.rimIntensity = clampVal(saved.rimIntensity, 0.0, 2.5, DEFAULT_APPEARANCE.rimIntensity);
    simState.ambientIntensity = clampVal(saved.ambientIntensity, 0.1, 1.4, DEFAULT_APPEARANCE.ambientIntensity);
    simState.exposure = clampVal(saved.exposure, 0.6, 1.8, DEFAULT_APPEARANCE.exposure);
    simState.windStrength = clampVal(saved.windStrength, 0.0, 2.5, DEFAULT_APPEARANCE.windStrength);
    simState.handSize = clampVal(saved.handSize, 0.55, 2.0, DEFAULT_APPEARANCE.handSize);
    simState.handLength = clampVal(saved.handLength, 0.6, 1.8, DEFAULT_APPEARANCE.handLength);
    simState.handColor = validHex(saved.handColor, DEFAULT_APPEARANCE.handColor);
    if (typeof saved.gpuFurEnabled === 'boolean' && !forceWebGL) {
      simState.gpuFurEnabled = saved.gpuFurEnabled;
    }
    if (typeof saved.headPerchMode === 'boolean') {
      simState.headPerchMode = saved.headPerchMode;
    }
    if (typeof saved.environment === 'string' && ['studio', 'meadow', 'highrise', 'ar'].includes(saved.environment)) {
      simState.environment = saved.environment;
    }
    userBaseline.baseColor = simState.baseColor;
    userBaseline.tipColor = simState.tipColor;
    userBaseline.furLength = simState.furLength;
    userBaseline.curliness = simState.curliness;
    userBaseline.clumping = simState.clumping;
    userBaseline.specularShift = simState.specularShift;
    userBaseline.subsurfaceScatter = simState.subsurfaceScatter;
    userBaseline.keyColor = simState.keyColor;
    userBaseline.lightIntensity = simState.lightIntensity;
    userBaseline.rimIntensity = simState.rimIntensity;
    userBaseline.ambientIntensity = simState.ambientIntensity;
    userBaseline.exposure = simState.exposure;
  } catch {
    // Ignore storage errors
  }
})();

function saveAppearanceToStorage() {
  try {
    const payload = {
      furLength: userBaseline.furLength,
      furDensity: simState.furDensity,
      curliness: userBaseline.curliness,
      clumping: userBaseline.clumping,
      roughness: simState.roughness,
      specular: simState.specular,
      specularShift: simState.specularShift,
      subsurfaceScatter: simState.subsurfaceScatter,
      baseColor: userBaseline.baseColor,
      tipColor: userBaseline.tipColor,
      keyColor: userBaseline.keyColor,
      lightAngle: simState.lightAngle,
      lightIntensity: userBaseline.lightIntensity,
      rimIntensity: userBaseline.rimIntensity,
      ambientIntensity: simState.ambientIntensity,
      exposure: simState.exposure,
      windStrength: simState.windStrength,
      handSize: simState.handSize,
      handLength: simState.handLength,
      handColor: simState.handColor,
      gpuFurEnabled: simState.gpuFurEnabled,
      environment: simState.environment,
      headPerchMode: simState.headPerchMode
    };
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

// 1. Initialize WebGL2 Renderer
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = simState.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// 2. Scene & Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  80
);
camera.position.set(0.0, 0.45, 6.4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.6;
controls.maxDistance = 15.0;
controls.maxPolarAngle = Math.PI * 0.62;
controls.target.set(0, 0.05, 0);

// Smooth camera angle interpolation state (auto-cancels when user drags OrbitControls)
let camAnimActive = false;
const camGoalPos = new THREE.Vector3();
const camGoalTarget = new THREE.Vector3();
let camGoalFov = 42;
controls.addEventListener('start', () => {
  camAnimActive = false;
});

// 3. Synchronized 3-Point Studio Lighting Rig
const keyLight = new THREE.DirectionalLight('#fff7ed', simState.lightIntensity * 1.4);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.bias = -0.0005;
keyLight.shadow.radius = 2.5;
keyLight.shadow.camera.left = -3.0;
keyLight.shadow.camera.right = 3.0;
keyLight.shadow.camera.top = 3.0;
keyLight.shadow.camera.bottom = -3.0;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 10.0;
keyLight.shadow.camera.updateProjectionMatrix();
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight('#c4b5fd', simState.rimIntensity * 1.2);
rimLight.position.set(-2.4, 1.8, -3.2);
scene.add(rimLight);

const hemiLight = new THREE.HemisphereLight('#f5d0fe', '#1e1b4b', 0.85);
scene.add(hemiLight);

// 4. Create Creature + Hybrid GPU Fur + GPGPU Physics
const creature = createBlobCreature();
scene.add(creature.root);
scene.add(creature.propGroup);
creature.setHandAppearance({
  handSize: simState.handSize,
  handLength: simState.handLength,
  handColor: simState.handColor
});

const gpuPhysics = createGPUFurPhysics(renderer);
if (simState.gpuFurEnabled && !gpuPhysics.isGPGPUActive) {
  simState.gpuFurEnabled = false;
}
const furSystem = createGPUFurSystem(creature.bodyGeometry, simState, gpuPhysics.fallbackTexture);
creature.root.add(furSystem.shellMesh);
creature.root.add(furSystem.strandMesh);

const envManager = createEnvironmentManager({
  scene,
  renderer,
  container,
  keyLight,
  rimLight,
  hemiLight,
  furSystem,
  camera
});

const moodEffects = createMoodEffects(scene);
const visionTracker = createVisionTracker();
const voiceCompanion = createVoiceCompanion();
const cuteAudioEngine = createCuteAudioEngine();
const studySleepEngine = createStudySleepEngine({
  creature,
  moodEffects,
  furSystem,
  keyLight,
  rimLight,
  hemiLight
});

let ui = null;
let speechBubbleTimer = 0.0;
const bubbleProjVec = new THREE.Vector3();

const glassLogin = createGlassLogin((user) => {
  if (ui && ui.setUserName) {
    ui.setUserName(user.name);
  }
  if (hudHint) {
    hudHint.textContent = `Welcome ${user.name}! Mochi-Puff is ready to study with you!`;
  }
  creature.startSpeaking(1.6, 'happy');
  moodEffects.playCuteVoicePhrase(6, 'happy');
  if (ui) {
    ui.showSpeechBubble(`Hewwo ${user.name}! Let's study & cuddle together ♥`, false);
    speechBubbleTimer = 3.2;
  }
});

let squeezeButtonHeld = false;
let pointerSqueezing = false;
let webcamSqueezing = false;
let prevWebcamSqueezing = false;
let isWebcamTouchingCreature = false;
let webcamBoopCooldown = 0.0;
let squeezeHoldTimer = null;
let justWokeScared = false;
let userWritingHoldTimer = 0.0;
let writingAutoCooldown = 0.0;
let writingMotionAccum = 0.0;
let prevWritingClientX = 0;
let prevWritingClientY = 0;
let hasPrevWritingPointer = false;
const mochiProjVec = new THREE.Vector3();
const webcamHandLocalPos = new THREE.Vector3();
const webcamHandVelVec = new THREE.Vector3();
const activeTouchLocalPos = new THREE.Vector3();
const activeTouchVelocity = new THREE.Vector3();

// Active option tracking flags across the 270 built-in options
const activeOptionsSet = new Set();
const lightingAnimFlags = {
  candleFlicker: false,
  biolumPulse: false,
  dynamicBreathingDolly: false,
  handheldShake: false,
  dutchRoll: false,
  pendulumSway: false
};
const audioReactFlags = {
  furBass: false,
  cheekPlosive: false,
  earTreble: false,
  earAltBeat: false,
  rimPulse: false,
  pitchTilt: false,
  squashStretch: false,
  tongueFlap: true,
  eyeFollow: true
};

// Palettes for Category 6 (Fur Styles — 30 options)
const FUR_OPTION_PALETTES = {
  fur_styles_1: { baseColor: '#5e2bff', tipColor: '#ff9ec7' },
  fur_styles_2: { baseColor: '#7c3f14', tipColor: '#fde68a' },
  fur_styles_3: { baseColor: '#131638', tipColor: '#67e8f9' },
  fur_styles_4: { baseColor: '#1e4631', tipColor: '#bbf7d0' },
  fur_styles_5: { baseColor: '#60a5fa', tipColor: '#fbcfe8' },
  fur_styles_6: { baseColor: '#cbd5e1', tipColor: '#ffffff' },
  fur_styles_7: { baseColor: '#6d28d9', tipColor: '#e9d5ff' },
  fur_styles_8: { baseColor: '#ea580c', tipColor: '#ffedd5' },
  fur_styles_9: { baseColor: '#5c2d16', tipColor: '#fcd34d' },
  fur_styles_10: { baseColor: '#1e1b4b', tipColor: '#93c5fd' },
  fur_styles_11: { baseColor: '#065f46', tipColor: '#a7f3d0' },
  fur_styles_12: { baseColor: '#9a3412', tipColor: '#fb923c' },
  fur_styles_13: { baseColor: '#09090b', tipColor: '#94a3b8' },
  fur_styles_14: { baseColor: '#7f1d1d', tipColor: '#fda4af' },
  fur_styles_15: { baseColor: '#ca8a04', tipColor: '#fef9c3' },
  fur_styles_16: { baseColor: '#27272a', tipColor: '#d4d4d8' },
  fur_styles_17: { baseColor: '#7e22ce', tipColor: '#5eead4' },
  fur_styles_18: { baseColor: '#1e1b4b', tipColor: '#f0abfc' },
  fur_styles_19: { baseColor: '#3f2314', tipColor: '#d6a985' },
  fur_styles_20: { baseColor: '#be185d', tipColor: '#f9a8d4' },
  fur_styles_21: { baseColor: '#a16207', tipColor: '#fde047' },
  fur_styles_22: { baseColor: '#4c1d95', tipColor: '#e9d5ff' },
  fur_styles_23: { baseColor: '#0f766e', tipColor: '#5eead4' },
  fur_styles_24: { baseColor: '#3f6212', tipColor: '#d9f99d' },
  fur_styles_25: { baseColor: '#9f1239', tipColor: '#fecdd3' },
  fur_styles_26: { baseColor: '#451a03', tipColor: '#b45309' },
  fur_styles_27: { baseColor: '#3b0764', tipColor: '#a855f7' },
  fur_styles_28: { furLength: 0.45 },
  fur_styles_29: { furLength: 0.20, curliness: 0.08 },
  fur_styles_30: { curliness: 0.85, clumping: 0.72 }
};

// Palettes for Category 4 (Background, Lighting & Screen Modes — 30 exact options)
const LIGHTING_OPTION_PALETTES = {
  lighting_screen_1: { keyColor: '#f1f5f9', rimColor: '#c4b5fd', lightIntensity: 1.4, rimIntensity: 1.9, screenMode: 'void_black' },
  lighting_screen_2: { keyColor: '#e2e8f0', rimColor: '#94a3b8', lightIntensity: 1.25, rimIntensity: 1.45, screenMode: 'midnight_slate' },
  lighting_screen_3: { keyColor: '#e9d5ff', rimColor: '#a855f7', lightIntensity: 1.4, rimIntensity: 1.85, screenMode: 'neon_violet' },
  lighting_screen_4: { keyColor: '#fde68a', rimColor: '#fb923c', lightIntensity: 1.45, rimIntensity: 1.25 },
  lighting_screen_5: { keyColor: '#f8fafc', rimColor: '#7dd3fc', lightIntensity: 1.55, rimIntensity: 1.3 },
  lighting_screen_6: { keyColor: '#ffe4e6', rimColor: '#f472b6', lightIntensity: 1.35, rimIntensity: 1.35, screenMode: 'pastel_dream' },
  lighting_screen_7: { keyColor: '#ddd6fe', rimColor: '#818cf8', lightIntensity: 1.3, rimIntensity: 1.65, screenMode: 'starry_night' },
  lighting_screen_8: { keyColor: '#e0f2fe', rimColor: '#93c5fd', lightIntensity: 1.3, rimIntensity: 1.7 },
  lighting_screen_9: { keyColor: '#fed7aa', rimColor: '#fb7185', lightIntensity: 1.45, rimIntensity: 1.5 },
  lighting_screen_10: { keyColor: '#a5f3fc', rimColor: '#c084fc', lightIntensity: 1.38, rimIntensity: 1.85, biolum: true, screenMode: 'aurora' },
  lighting_screen_11: { keyColor: '#ffedd5', rimColor: '#d97706', lightIntensity: 1.3, rimIntensity: 1.2, screenMode: 'bookshelf' },
  lighting_screen_12: { keyColor: '#fff7ed', rimColor: '#c4b5fd', lightIntensity: 1.35, rimIntensity: 1.35, hudMode: 'minimal' },
  lighting_screen_13: { keyColor: '#fff7ed', rimColor: '#c4b5fd', lightIntensity: 1.35, rimIntensity: 1.35, hudMode: 'hidden' },
  lighting_screen_14: { keyColor: '#ffedd5', rimColor: '#fbbf24', lightIntensity: 1.05, rimIntensity: 0.95 },
  lighting_screen_15: { keyColor: '#ffffff', rimColor: '#dcfce7', lightIntensity: 1.4, rimIntensity: 1.15, screenMode: 'green_screen' },
  lighting_screen_16: { keyColor: '#ffffff', rimColor: '#e2e8f0', lightIntensity: 1.4, rimIntensity: 1.3, screenMode: 'transparent_overlay' },
  lighting_screen_17: { keyColor: '#fffbeb', rimColor: '#f59e0b', lightIntensity: 1.85, rimIntensity: 1.1, screenMode: 'void_black' },
  lighting_screen_18: { keyColor: '#f8fafc', rimColor: '#e2e8f0', lightIntensity: 1.28, rimIntensity: 1.0 },
  lighting_screen_19: { keyColor: '#67e8f9', rimColor: '#ec4899', lightIntensity: 1.48, rimIntensity: 1.95 },
  lighting_screen_20: { keyColor: '#dcfce7', rimColor: '#4ade80', lightIntensity: 1.35, rimIntensity: 1.45 },
  lighting_screen_21: { keyColor: '#fdba74', rimColor: '#f59e0b', lightIntensity: 1.15, rimIntensity: 1.2, flicker: true },
  lighting_screen_22: { keyColor: '#ffffff', rimColor: '#cbd5e1', lightIntensity: 1.6, rimIntensity: 1.1, screenMode: 'minimal_white' },
  lighting_screen_23: { keyColor: '#bae6fd', rimColor: '#8b5cf6', lightIntensity: 1.3, rimIntensity: 1.75, screenMode: 'nebula' },
  lighting_screen_24: { keyColor: '#fde68a', rimColor: '#f97316', lightIntensity: 1.55, rimIntensity: 1.65 },
  lighting_screen_25: { keyColor: '#e0f2fe', rimColor: '#38bdf8', lightIntensity: 1.4, rimIntensity: 1.6 },
  lighting_screen_26: { keyColor: '#fff7ed', rimColor: '#c4b5fd', lightIntensity: 1.35, rimIntensity: 1.35, hudMode: 'compact' },
  lighting_screen_27: { keyColor: '#cbd5e1', rimColor: '#818cf8', lightIntensity: 1.0, rimIntensity: 1.45, screenMode: 'theater_dim' },
  lighting_screen_28: { keyColor: '#f3e8ff', rimColor: '#d8b4fe', lightIntensity: 1.32, rimIntensity: 1.3, screenMode: 'lavender_mist' },
  lighting_screen_29: { keyColor: '#f5d0fe', rimColor: '#38bdf8', lightIntensity: 1.4, rimIntensity: 2.15 },
  lighting_screen_30: { keyColor: '#fff7ed', rimColor: '#c4b5fd', lightIntensity: 1.35, rimIntensity: 1.35 }
};

function updateLightingFromState() {
  const rad = (simState.lightAngle * Math.PI) / 180.0;
  const lx = Math.sin(rad) * 2.8;
  const ly = 2.1;
  const lz = Math.cos(rad) * 2.8;

  keyLight.position.set(lx, ly, lz);
  keyLight.intensity = simState.lightIntensity * 1.35;
  rimLight.intensity = simState.rimIntensity * 1.15;
  hemiLight.intensity = (simState.ambientIntensity ?? 0.62) * 1.35;
  renderer.toneMappingExposure = simState.exposure ?? 1.08;
  if (simState.keyColor) {
    keyLight.color.set(simState.keyColor);
    furSystem.sharedUniforms.uKeyLightColor.value.set(simState.keyColor);
  }

  furSystem.sharedUniforms.uKeyLightDir.value.set(lx, ly, lz).normalize();
  furSystem.sharedUniforms.uKeyLightIntensity.value = simState.lightIntensity;
  furSystem.sharedUniforms.uRimIntensity.value = simState.rimIntensity;
  furSystem.sharedUniforms.uAmbientIntensity.value = simState.ambientIntensity ?? 0.62;
  furSystem.sharedUniforms.uSpecularShift.value = simState.specularShift ?? -0.16;
  furSystem.sharedUniforms.uSubsurfaceScatter.value = simState.subsurfaceScatter ?? 1.0;
  creature.skinMaterial.color.set(simState.baseColor).multiplyScalar(0.55);
}

function getDefaultCameraFraming(envId) {
  const isDesk = envId === 'highrise';
  const isAR = envId === 'ar';
  const s = (isDesk || isAR) ? 0.25 : 1.0;
  const deskX = isDesk ? -0.14 : 0.0;
  const deskZ = isDesk ? 0.42 : 0.0;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const mobileZoomOut = isMobile
    ? Math.max(1.45, Math.min(1.95, 0.82 / Math.max(0.42, aspect)))
    : 1.0;

  const lockHeadCam = isAR && envManager.isHeadPerchMode();
  if (isAR) {
    const targetY = lockHeadCam ? 0.05 : (-0.94 * (1.0 - s) + 0.05 * s);
    return {
      target: [0.0, targetY, 0.0],
      pos: [0.0, lockHeadCam ? 0.08 : 0.35, 6.2 * mobileZoomOut],
      fov: 42
    };
  }
  const targetY = -0.94 * (1.0 - s) + 0.05 * s;
  return {
    target: [deskX, targetY, deskZ],
    pos: [deskX, targetY + 0.40 * s, deskZ + 6.4 * s * mobileZoomOut],
    fov: 42
  };
}

function applyCameraFramingForEnvironment(envId) {
  const isDesk = envId === 'highrise';
  const isAR = envId === 'ar';
  const s = (isDesk || isAR) ? 0.25 : 1.0;
  const deskX = isDesk ? -0.14 : 0.0;
  const deskZ = isDesk ? 0.42 : 0.0;
  creature.setEnvironmentScale(s, deskX, deskZ);

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const mobileZoomOut = isMobile
    ? Math.max(1.45, Math.min(1.95, 0.82 / Math.max(0.42, aspect)))
    : 1.0;

  const lockHeadCam = isAR && envManager.isHeadPerchMode();
  controls.enableRotate = !lockHeadCam;
  controls.enablePan = !lockHeadCam;

  const frame = getDefaultCameraFraming(envId);
  controls.target.set(frame.target[0], frame.target[1], frame.target[2]);
  camera.position.set(frame.pos[0], frame.pos[1], frame.pos[2]);
  camera.fov = frame.fov;
  camera.updateProjectionMatrix();
  controls.minDistance = isAR ? (lockHeadCam ? 3.2 : 1.4) : 2.6 * s;
  controls.maxDistance = isAR ? 14.0 * mobileZoomOut : 15.0 * s * mobileZoomOut;
  controls.update();
  camAnimActive = false;
}

function applyEnvironmentPreset(envId, preserveSavedLighting = false) {
  const prevEnv = simState.environment;
  simState.environment = envId;

  if (typeof creature !== 'undefined' && creature.resetPlacement) {
    if ((prevEnv === 'ar' && envId !== 'ar') || (envId !== 'ar' && creature.isPlaced && creature.isPlaced())) {
      creature.resetPlacement(false);
    }
  }

  const envPreset = envManager.setEnvironment(envId);
  const u = furSystem.sharedUniforms;
  if (envPreset && !preserveSavedLighting) {
    if (envPreset.keyColor !== undefined) {
      simState.keyColor = envPreset.keyColor;
      userBaseline.keyColor = envPreset.keyColor;
    }
    simState.lightAngle = envPreset.lightAngle;
    simState.lightIntensity = envPreset.lightIntensity;
    simState.rimIntensity = envPreset.rimIntensity;
    simState.windStrength = envPreset.windStrength;
    userBaseline.lightIntensity = envPreset.lightIntensity;
    userBaseline.rimIntensity = envPreset.rimIntensity;
    userBaseline.rimColor = envPreset.rimColor || '#c4b5fd';
    u.uWindStrength.value = envPreset.windStrength;
  } else {
    u.uWindStrength.value = simState.windStrength;
    if (envPreset && envPreset.rimColor) {
      userBaseline.rimColor = envPreset.rimColor;
    }
  }

  const isAR = envId === 'ar';
  if (isAR && !preserveSavedLighting) {
    simState.headPerchMode = true;
    envManager.setHeadPerchMode(true);
  } else if (isAR) {
    envManager.setHeadPerchMode(simState.headPerchMode !== false);
  }
  const headPerchActive = isAR && envManager.isHeadPerchMode();
  if (typeof creature !== 'undefined' && creature.setHeadPerchActive) {
    creature.setHeadPerchActive(headPerchActive);
  }

  applyCameraFramingForEnvironment(envId);
  updateLightingFromState();
  studySleepEngine.clearSavedBaselineLights();

  if (hudHint) {
    if (isAR) {
      hudHint.textContent = headPerchActive
        ? 'Live Video ON: Mochi stays on your head · Write or move your real hand near him!'
        : 'AR Active: Tap screen to place Mochi on surface · Use your real hand or pointer to pet & squeeze!';
    } else {
      hudHint.textContent = 'Drag to pet · Hold to squeeze · Try Study, Study All, Sleep & Head Cam!';
    }
  }
}

function setSmoothCameraGoal(posArr, targetArr = null, fov = 42) {
  const def = getDefaultCameraFraming(simState.environment);
  const s = (simState.environment === 'highrise' || simState.environment === 'ar') ? 0.25 : 1.0;
  const tx = targetArr ? targetArr[0] * s + def.target[0] : def.target[0];
  const ty = targetArr ? targetArr[1] * s + def.target[1] : def.target[1];
  const tz = targetArr ? targetArr[2] * s + def.target[2] : def.target[2];

  camGoalTarget.set(tx, ty, tz);
  camGoalPos.set(posArr[0] * s + def.target[0], posArr[1] * s + def.target[1], posArr[2] * s + def.target[2]);
  camGoalFov = fov;
  camAnimActive = true;
}

function applyBuiltInOptionsState(changedOpt = null, wasActivated = false) {
  const u = furSystem.sharedUniforms;

  // 1. Moods & Emotional Reactions (Cat 1 — 30 exact options)
  const moodOverrides = {
    wink: activeOptionsSet.has('moods_10') || activeOptionsSet.has('moods_16') || activeOptionsSet.has('moods_22'),
    extraBlush: activeOptionsSet.has('moods_3')
      ? 0.92
      : (activeOptionsSet.has('moods_15') || activeOptionsSet.has('moods_19')
        ? 0.85
        : (activeOptionsSet.has('moods_20') || activeOptionsSet.has('moods_24') || activeOptionsSet.has('moods_13') || activeOptionsSet.has('moods_28') ? 0.5 : 0.0)),
    earPerky: (activeOptionsSet.has('moods_1') || activeOptionsSet.has('moods_8') || activeOptionsSet.has('moods_18'))
      ? 0.55
      : ((activeOptionsSet.has('moods_2') || activeOptionsSet.has('moods_6') || activeOptionsSet.has('moods_23'))
        ? 0.72
        : ((activeOptionsSet.has('moods_4') || activeOptionsSet.has('moods_5') || activeOptionsSet.has('moods_26')) ? 0.35 : 0.0)),
    floatUp: activeOptionsSet.has('moods_30') ? 0.25 : 0.0,
    meltAmount: activeOptionsSet.has('moods_14') ? 0.35 : (activeOptionsSet.has('moods_21') ? 0.3 : 0.0),
    gentleSway: activeOptionsSet.has('moods_3') || activeOptionsSet.has('moods_9') || activeOptionsSet.has('moods_15') || activeOptionsSet.has('moods_24') || activeOptionsSet.has('moods_30'),
    bouncy: activeOptionsSet.has('moods_1') || activeOptionsSet.has('moods_6') || activeOptionsSet.has('moods_8') || activeOptionsSet.has('moods_20') || activeOptionsSet.has('moods_25'),
    curiousSniff: activeOptionsSet.has('moods_5'),
    eyeSquint: activeOptionsSet.has('moods_25') || activeOptionsSet.has('moods_13')
      ? 0.62
      : (activeOptionsSet.has('moods_20') || activeOptionsSet.has('moods_24')
        ? 0.52
        : (activeOptionsSet.has('moods_9') || activeOptionsSet.has('moods_14') || activeOptionsSet.has('moods_30')
          ? 0.42
          : (activeOptionsSet.has('moods_11') || activeOptionsSet.has('moods_16') || activeOptionsSet.has('moods_18') ? 0.3 : 0.0))),
    eyeWide: activeOptionsSet.has('moods_29')
      ? 0.95
      : (activeOptionsSet.has('moods_23') || activeOptionsSet.has('moods_12')
        ? 0.85
        : (activeOptionsSet.has('moods_2') ? 0.75 : (activeOptionsSet.has('moods_26') || activeOptionsSet.has('moods_27') ? 0.45 : 0.0))),
    headTiltZ: activeOptionsSet.has('moods_5')
      ? 0.28
      : (activeOptionsSet.has('moods_16')
        ? 0.2
        : (activeOptionsSet.has('moods_10') || activeOptionsSet.has('moods_22')
          ? -0.16
          : (activeOptionsSet.has('moods_3') || activeOptionsSet.has('moods_15') ? 0.14 : (activeOptionsSet.has('moods_11') ? -0.12 : 0.0)))),
    headPitch: activeOptionsSet.has('moods_21')
      ? 0.26
      : (activeOptionsSet.has('moods_19')
        ? 0.22
        : (activeOptionsSet.has('moods_7') || activeOptionsSet.has('moods_11')
          ? 0.16
          : (activeOptionsSet.has('moods_3') || activeOptionsSet.has('moods_13')
            ? 0.12
            : (activeOptionsSet.has('moods_26') || activeOptionsSet.has('moods_6') || activeOptionsSet.has('moods_12') ? -0.16 : 0.0)))),
    sleepyEyes: activeOptionsSet.has('moods_7') ? 0.75 : (activeOptionsSet.has('moods_17') || activeOptionsSet.has('moods_21') ? 0.52 : 0.0),
    dizzySway: activeOptionsSet.has('moods_27'),
    frozenStun: activeOptionsSet.has('moods_29'),
    cursorFollow: activeOptionsSet.has('gestures_actions_5'),
    randomLook: activeOptionsSet.has('gestures_actions_6'),
    partyGroove: activeOptionsSet.has('gestures_actions_30')
  };
  creature.setMoodOverrides(moodOverrides);

  // 2. Props & Particle Effects (Cat 7 + Cat 1 overlap)
  creature.setPropVisibility({
    forceSeat: activeOptionsSet.has('props_environment_1'),
    forceBook: activeOptionsSet.has('props_environment_2') || activeOptionsSet.has('props_environment_11'),
    mug: activeOptionsSet.has('props_environment_7'),
    lamp: activeOptionsSet.has('props_environment_8'),
    glasses: activeOptionsSet.has('props_environment_10'),
    plant: activeOptionsSet.has('props_environment_15'),
    nightCap: activeOptionsSet.has('props_environment_24'),
    pillow: activeOptionsSet.has('props_environment_25'),
    gradCap: activeOptionsSet.has('props_environment_28'),
    trophy: activeOptionsSet.has('props_environment_29')
  });

  moodEffects.setActiveEffects({
    forceZzz: activeOptionsSet.has('props_environment_3'),
    forceNotes: activeOptionsSet.has('props_environment_4'),
    forceHearts: activeOptionsSet.has('props_environment_5') || activeOptionsSet.has('moods_15') || activeOptionsSet.has('moods_30'),
    forceShock: activeOptionsSet.has('props_environment_6'),
    stars: activeOptionsSet.has('props_environment_9') || activeOptionsSet.has('moods_12') || activeOptionsSet.has('moods_20'),
    fireflies: activeOptionsSet.has('props_environment_13'),
    bubbles: activeOptionsSet.has('props_environment_17'),
    petals: activeOptionsSet.has('props_environment_18'),
    leaves: activeOptionsSet.has('props_environment_19'),
    snow: activeOptionsSet.has('props_environment_20'),
    halo: activeOptionsSet.has('props_environment_30')
  });

  // 3. Fur Styles (Cat 6) — Apply latest active or restore baseline cleanly
  let activeFurOptId = null;
  for (const id of activeOptionsSet) {
    if (id.startsWith('fur_styles_')) activeFurOptId = id;
  }
  if (activeFurOptId && FUR_OPTION_PALETTES[activeFurOptId]) {
    const pal = FUR_OPTION_PALETTES[activeFurOptId];
    const baseHex = pal.baseColor || userBaseline.baseColor;
    const tipHex = pal.tipColor || userBaseline.tipColor;
    u.uBaseColor.value.set(baseHex);
    u.uTipColor.value.set(tipHex);
    creature.skinMaterial.color.set(baseHex).multiplyScalar(0.55);
    u.uFurLength.value = pal.furLength !== undefined ? pal.furLength : userBaseline.furLength;
    u.uCurliness.value = pal.curliness !== undefined ? pal.curliness : userBaseline.curliness;
    u.uClumping.value = pal.clumping !== undefined ? pal.clumping : userBaseline.clumping;
  } else {
    u.uBaseColor.value.set(userBaseline.baseColor);
    u.uTipColor.value.set(userBaseline.tipColor);
    u.uFurLength.value = userBaseline.furLength;
    u.uCurliness.value = userBaseline.curliness;
    u.uClumping.value = userBaseline.clumping;
    creature.skinMaterial.color.set(userBaseline.baseColor).multiplyScalar(0.55);
  }

  // 4. Lighting & Screen Modes (Cat 4 + Cat 7 backdrop)
  let activeLightOptId = null;
  for (const id of activeOptionsSet) {
    if (id.startsWith('lighting_screen_')) activeLightOptId = id;
  }
  if (activeLightOptId && LIGHTING_OPTION_PALETTES[activeLightOptId]) {
    const lp = LIGHTING_OPTION_PALETTES[activeLightOptId];
    simState.keyColor = lp.keyColor;
    simState.lightIntensity = lp.lightIntensity || userBaseline.lightIntensity;
    simState.rimIntensity = lp.rimIntensity || userBaseline.rimIntensity;
    if (lp.rimColor) {
      rimLight.color.set(lp.rimColor);
      u.uRimLightColor.value.set(lp.rimColor);
    }
    lightingAnimFlags.candleFlicker = Boolean(lp.flicker);
    lightingAnimFlags.biolumPulse = Boolean(lp.biolum);
    envManager.setCustomScreenMode(lp.screenMode || null);
    if (ui && ui.setHUDMode) ui.setHUDMode(lp.hudMode || null);
    updateLightingFromState();
  } else {
    simState.keyColor = userBaseline.keyColor;
    simState.lightIntensity = userBaseline.lightIntensity;
    simState.rimIntensity = userBaseline.rimIntensity;
    rimLight.color.set(userBaseline.rimColor);
    u.uRimLightColor.value.set(userBaseline.rimColor);
    lightingAnimFlags.candleFlicker = false;
    lightingAnimFlags.biolumPulse = false;
    if (ui && ui.setHUDMode) ui.setHUDMode(null);

    if (activeOptionsSet.has('props_environment_22')) {
      envManager.setCustomScreenMode('bookshelf');
    } else if (activeOptionsSet.has('props_environment_23')) {
      envManager.setCustomScreenMode('rain');
    } else {
      envManager.setCustomScreenMode(null);
    }
    updateLightingFromState();
  }

  // 5. Study Timers (Cat 2 — 30 exact options)
  studySleepEngine.setAutoSleepEnabled(!activeOptionsSet.has('study_timers_21'));
  if (changedOpt && changedOpt.categoryKey === 'study_timers') {
    if (wasActivated) {
      studySleepEngine.startTimerPreset(changedOpt);
      if (!simState.isStudying) {
        simState.isStudying = true;
        simState.isDancing = false;
        simState.isSleeping = false;
        studySleepEngine.startStudySession();
        if (ui) ui.setStudyActive(true);
      }
      if (hudHint) {
        hudHint.textContent = `Timer Active: ${changedOpt.en} (${changedOpt.value?.mins || 10} min)`;
      }
    } else {
      studySleepEngine.clearTimerPreset();
    }
  }

  // 6. Camera Tracking (Cat 3) & Camera Angles (Cat 9)
  let trackSmooth = 0.34;
  let trackAmp = 1.0;
  let trackMirror = null;
  let trackLost = 'wait';
  let trackRoll = 1.0;
  let trackDepth = 1.0;
  let writeSens = 16;

  if (activeOptionsSet.has('camera_tracking_1')) trackSmooth = 0.65;
  else if (activeOptionsSet.has('camera_tracking_2')) trackSmooth = 0.26;
  else if (activeOptionsSet.has('camera_tracking_3') || activeOptionsSet.has('camera_tracking_21')) trackSmooth = 0.14;
  else if (activeOptionsSet.has('camera_tracking_9') || activeOptionsSet.has('camera_tracking_28')) trackSmooth = 0.2;
  else if (activeOptionsSet.has('camera_tracking_29')) trackSmooth = 0.52;

  if (activeOptionsSet.has('camera_tracking_4')) trackMirror = 'mirror';
  else if (activeOptionsSet.has('camera_tracking_5')) trackMirror = 'direct';

  if (activeOptionsSet.has('camera_tracking_8') || activeOptionsSet.has('camera_tracking_12') || activeOptionsSet.has('camera_tracking_18')) trackAmp = 0.55;
  else if (activeOptionsSet.has('camera_tracking_26')) trackAmp = 0.35;
  else if (activeOptionsSet.has('camera_tracking_11') || activeOptionsSet.has('camera_tracking_17') || activeOptionsSet.has('camera_tracking_29')) trackAmp = 1.5;

  if (activeOptionsSet.has('camera_tracking_13')) trackLost = 'wait';
  else if (activeOptionsSet.has('camera_tracking_14')) trackLost = 'sleepy';
  else if (activeOptionsSet.has('camera_tracking_15')) trackLost = 'center';
  else if (activeOptionsSet.has('camera_tracking_16')) trackLost = 'scan';

  if (activeOptionsSet.has('camera_tracking_19') || activeOptionsSet.has('camera_tracking_20') || activeOptionsSet.has('camera_tracking_27')) trackRoll = 1.65;
  if (activeOptionsSet.has('camera_tracking_25')) trackDepth = 1.65;
  if (activeOptionsSet.has('camera_tracking_10')) writeSens = 10;

  visionTracker.setTuning({
    smoothing: trackSmooth,
    writingSens: writeSens,
    amplitude: trackAmp,
    mirrorMode: trackMirror,
    lostBehavior: trackLost,
    rollBoost: trackRoll,
    depthScaleBoost: trackDepth
  });

  controls.autoRotate = activeOptionsSet.has('camera_angles_12');
  controls.autoRotateSpeed = 0.95;
  controls.dampingFactor = activeOptionsSet.has('camera_tracking_3') ? 0.035 : 0.06;
  lightingAnimFlags.dynamicBreathingDolly = activeOptionsSet.has('camera_angles_13');
  lightingAnimFlags.handheldShake = activeOptionsSet.has('camera_angles_20');
  lightingAnimFlags.dutchRoll = activeOptionsSet.has('camera_angles_19');
  lightingAnimFlags.pendulumSway = activeOptionsSet.has('camera_angles_29');
  if (!lightingAnimFlags.dutchRoll && camera.rotation.z !== 0) {
    // Camera up resets via OrbitControls.update()
  }

  // 7. Audio reactivity flags (Cat 8 — 30 exact options)
  audioReactFlags.furBass = activeOptionsSet.has('audio_lipsync_4') || activeOptionsSet.has('audio_lipsync_14') || activeOptionsSet.has('audio_lipsync_15') || activeOptionsSet.has('audio_lipsync_16');
  audioReactFlags.cheekPlosive = activeOptionsSet.has('audio_lipsync_3') || activeOptionsSet.has('audio_lipsync_13') || activeOptionsSet.has('audio_lipsync_21');
  audioReactFlags.earTreble = activeOptionsSet.has('audio_lipsync_5') || activeOptionsSet.has('audio_lipsync_2');
  audioReactFlags.earAltBeat = activeOptionsSet.has('audio_lipsync_26');
  audioReactFlags.rimPulse = activeOptionsSet.has('audio_lipsync_7') || activeOptionsSet.has('audio_lipsync_22');
  audioReactFlags.pitchTilt = activeOptionsSet.has('audio_lipsync_27') || activeOptionsSet.has('audio_lipsync_8');
  audioReactFlags.squashStretch = activeOptionsSet.has('audio_lipsync_18') || activeOptionsSet.has('audio_lipsync_9') || activeOptionsSet.has('audio_lipsync_24');
  audioReactFlags.tongueFlap = true;

  let lipGain = 3.2;
  let noiseGate = 0.04;
  let attackSmooth = 28.0;
  let releaseSmooth = 16.0;
  if (activeOptionsSet.has('audio_lipsync_6')) { lipGain = 4.6; noiseGate = 0.015; }
  else if (activeOptionsSet.has('audio_lipsync_11')) { lipGain = 3.2; noiseGate = 0.095; }
  else if (activeOptionsSet.has('audio_lipsync_17')) { attackSmooth = 44.0; releaseSmooth = 36.0; }
  else if (activeOptionsSet.has('audio_lipsync_20')) { attackSmooth = 14.0; releaseSmooth = 10.0; }
  else if (activeOptionsSet.has('audio_lipsync_23')) { lipGain = 5.4; noiseGate = 0.012; }
  else if (activeOptionsSet.has('audio_lipsync_25')) { lipGain = 1.45; }
  else if (activeOptionsSet.has('audio_lipsync_13') || activeOptionsSet.has('audio_lipsync_29')) { lipGain = 4.4; }
  cuteAudioEngine.setAudioReactivityTuning({
    gain: lipGain,
    noiseGate,
    attackSmooth,
    releaseSmooth
  });

  // 8. Instant One-Shot Triggers when an option is toggled ON
  if (changedOpt && wasActivated) {
    const id = changedOpt.id;

    // Cat 1 Mood one-shots
    if (id === 'moods_17') creature.triggerGesture('yawn', 2.0);
    else if (id === 'moods_2' || id === 'moods_23') creature.triggerGesture('startle', 1.6);
    else if (id === 'moods_6' || id === 'moods_20') creature.triggerGesture('cheer_pump', 1.7);
    else if (id === 'moods_8') creature.triggerGesture('victory_hop', 1.6);
    else if (id === 'moods_19') creature.triggerGesture('shy_turn', 1.8);
    else if (id === 'moods_27') creature.triggerGesture('spin', 1.7);
    else if (id === 'moods_28') creature.triggerGesture('nod', 1.5);
    else if (id === 'moods_1' || id === 'moods_25') creature.triggerGesture('bounce', 1.5);

    // Cat 5 Gestures & Fun Actions (exact 1..30)
    if (id.startsWith('gestures_actions_')) {
      const gestureActionMap = {
        gestures_actions_1: ['wave', 'boop', 2],
        gestures_actions_2: ['bounce', 'boop', 6],
        gestures_actions_3: ['nod', 'boop', 16],
        gestures_actions_4: ['head_shake', 'squeeze', 51],
        gestures_actions_5: ['boop', 'boop', 39],
        gestures_actions_6: ['tilt_question', 'boop', 42],
        gestures_actions_7: ['ear_wiggle', 'boop', 1],
        gestures_actions_8: ['stretch', 'study_break', 15],
        gestures_actions_9: ['peek', 'boop', 46],
        gestures_actions_10: ['victory_hop', 'study_break', 41],
        gestures_actions_11: ['shy_turn', 'squeeze', 31],
        gestures_actions_12: ['tilt_question', 'boop', 42],
        gestures_actions_13: ['sway', 'boop', 38],
        gestures_actions_14: ['spin', 'study_break', 41],
        gestures_actions_15: ['bow', 'boop', 2],
        gestures_actions_16: ['tiptoe', 'boop', 46],
        gestures_actions_17: ['double_blink_nod', 'boop', 31],
        gestures_actions_18: ['excited_flutter', 'boop', 6],
        gestures_actions_19: ['sleepy_bob', 'squeeze', 21],
        gestures_actions_20: ['look_up', 'boop', 24],
        gestures_actions_21: ['look_down', 'boop', 13],
        gestures_actions_22: ['cheer_pump', 'study_break', 16],
        gestures_actions_23: ['head_pat', 'boop', 34],
        gestures_actions_24: ['dodge', 'boop', 45],
        gestures_actions_25: ['reset', 'squeeze', 3],
        gestures_actions_26: ['shake', 'boop', 67],
        gestures_actions_27: ['float', 'boop', 24],
        gestures_actions_28: ['perk_up', 'wake_alert', 45],
        gestures_actions_29: ['gasp_lean', 'wake_alert', 51],
        gestures_actions_30: ['victory_hop', 'study_break', 6]
      };
      const gEntry = gestureActionMap[id];
      if (gEntry) {
        creature.triggerGesture(gEntry[0], 2.0);
        cuteAudioEngine.playChime(gEntry[1]);
        const phrase = CUTE_VOICE_PHRASES.find((p) => p.id === gEntry[2]);
        if (phrase && ui) {
          creature.startSpeaking(1.3, phrase.mood || 'happy');
          ui.showSpeechBubble(`${phrase.si}\n${phrase.text}`, false);
          speechBubbleTimer = 2.6;
        }
      }
    }

    // Cat 8 Audio & Lip-Sync one-shots
    if (id === 'audio_lipsync_2') cuteAudioEngine.applyPreset('baby_bird');
    else if (id === 'audio_lipsync_3') cuteAudioEngine.applyPreset('chipmunk');
    else if (id === 'audio_lipsync_6') cuteAudioEngine.applyPreset('sleepy_whisper');
    else if (id === 'audio_lipsync_19') {
      const clips = cuteAudioEngine.getClips();
      if (clips && clips[0]) cuteAudioEngine.playSoundboardClip(clips[0].id);
    }

    // Cat 9 Camera Angles (30 exact curated viewpoints)
    if (id.startsWith('camera_angles_')) {
      const idx = changedOpt.index || 1;
      const anglePresets = {
        1: [[0.0, 0.45, 6.4], [0, 0.05, 0], 42],
        2: [[0.0, 0.25, 3.25], [0, 0.14, 0], 38],
        3: [[0.0, 0.55, 8.8], [0, 0.05, 0], 48],
        4: [[2.5, 0.75, 5.6], [0, 0.05, 0], 42],
        5: [[-1.4, 0.55, 5.9], [-0.95, 0.35, 0], 44],
        6: [[1.4, 0.55, 5.9], [0.95, 0.35, 0], 44],
        7: [[0.0, 5.6, 1.3], [0, 0.0, 0], 42],
        8: [[0.0, -0.75, 4.9], [0, 0.25, 0], 44],
        9: [[1.4, 0.35, 5.4], [0.75, 0.05, 0], 42],
        10: [[-5.4, 0.35, 0.5], [0, 0.05, 0], 42],
        11: [[5.4, 0.35, 0.5], [0, 0.05, 0], 42],
        12: [[0.0, 0.55, 6.2], [0, 0.05, 0], 42],
        13: [[0.0, 0.42, 6.0], [0, 0.05, 0], 42],
        14: [[0.0, 0.4, 5.8], [0, 0.05, 0], 42],
        15: [[0.0, 0.35, 4.7], [0, 0.05, 0], 46],
        16: [[0.0, 0.35, 5.2], [0, 0.05, 0], 42],
        17: [[0.0, 0.18, 2.75], [0, 0.08, 0.75], 36],
        18: [[0.0, 0.1, 6.8], [0, 0.65, 0], 44],
        19: [[0.5, 0.45, 5.8], [0, 0.05, 0], 44],
        20: [[0.2, 0.45, 5.9], [0, 0.05, 0], 42],
        21: [[1.5, 0.4, 6.2], [0.95, 0.05, 0], 42],
        22: [[-1.5, 0.4, 6.2], [-0.95, 0.05, 0], 42],
        23: [[-1.5, 1.35, -3.5], [0, -0.05, 0.7], 42],
        24: [[0.0, 0.55, 10.6], [0, 0.05, 0], 24],
        25: [[0.0, 0.32, 3.85], [0, 0.05, 0], 64],
        26: [[0.0, -0.35, 5.3], [0, -0.15, 0], 42],
        27: [[0.0, 0.95, 3.6], [0, 0.55, 0], 38],
        28: [[0.0, 0.4, 5.5], [0, 0.05, 0], 42],
        29: [[0.0, 0.45, 6.2], [0, 0.05, 0], 42],
        30: [[0.0, 0.45, 6.4], [0, 0.05, 0], 42]
      };
      const presetCam = anglePresets[idx];
      if (presetCam) {
        setSmoothCameraGoal(presetCam[0], presetCam[1], presetCam[2]);
      }
    }
  }
}

const ALLOWED_ENV_IDS = new Set(['studio', 'meadow', 'highrise', 'ar']);
const urlEnvParam = new URLSearchParams(window.location.search).get('env');
const initialEnvId = urlEnvParam && ALLOWED_ENV_IDS.has(urlEnvParam) ? urlEnvParam : simState.environment;
applyEnvironmentPreset(initialEnvId, hasSavedAppearance);
if (hasSavedAppearance) {
  const uInit = furSystem.sharedUniforms;
  uInit.uFurLength.value = simState.furLength;
  uInit.uCurliness.value = simState.curliness;
  uInit.uClumping.value = simState.clumping;
  uInit.uRoughness.value = simState.roughness;
  uInit.uSpecular.value = simState.specular;
  uInit.uBaseColor.value.set(simState.baseColor);
  uInit.uTipColor.value.set(simState.tipColor);
  furSystem.updateDensity(simState.furDensity);
  furSystem.setGPUFurEnabled(simState.gpuFurEnabled);
  creature.setHandAppearance({
    handSize: simState.handSize,
    handLength: simState.handLength,
    handColor: simState.handColor
  });
  updateLightingFromState();
}

function onChangeHandler(key, value) {
  const u = furSystem.sharedUniforms;
  switch (key) {
    case 'environment': {
      applyEnvironmentPreset(value);
      ui.syncUI();
      ui.setHeadPerchMode(value === 'ar' ? true : Boolean(simState.headPerchMode));
      ui.setHeadCamActive(value === 'ar' && envManager.isHeadPerchMode());
      saveAppearanceToStorage();
      break;
    }
    case 'toggleGPUFur': {
      const enabled = Boolean(value);
      simState.gpuFurEnabled = enabled;
      furSystem.setGPUFurEnabled(enabled);
      ui.setGPUFurEnabled(enabled);
      saveAppearanceToStorage();
      if (hudHint) {
        hudHint.textContent = enabled
          ? 'WebGPU Fur ON (Default) · 40 Volumetric Shells + 36,000 3D Strands + GPGPU Verlet Physics'
          : 'WebGL Mode ON · Lightweight Analytical WebGL Fur · Toggle WebGPU Fur anytime';
      }
      break;
    }
    case 'arToggleMirror': {
      const mirrored = envManager.toggleMirror();
      ui.setMirrorLabel(mirrored);
      break;
    }
    case 'arFlipCamera':
      envManager.flipCamera();
      break;
    case 'furLength':
      userBaseline.furLength = value;
      u.uFurLength.value = value;
      saveAppearanceToStorage();
      break;
    case 'furDensity':
      furSystem.updateDensity(value);
      saveAppearanceToStorage();
      break;
    case 'clumping':
      userBaseline.clumping = value;
      u.uClumping.value = value;
      saveAppearanceToStorage();
      break;
    case 'curliness':
      userBaseline.curliness = value;
      u.uCurliness.value = value;
      saveAppearanceToStorage();
      break;
    case 'baseColor':
      userBaseline.baseColor = value;
      u.uBaseColor.value.set(value);
      creature.skinMaterial.color.set(value).multiplyScalar(0.55);
      saveAppearanceToStorage();
      break;
    case 'tipColor':
      userBaseline.tipColor = value;
      studySleepEngine.clearSavedBaselineLights();
      u.uTipColor.value.set(value);
      saveAppearanceToStorage();
      break;
    case 'roughness':
      u.uRoughness.value = value;
      saveAppearanceToStorage();
      break;
    case 'specular':
      u.uSpecular.value = value;
      saveAppearanceToStorage();
      break;
    case 'specularShift':
      simState.specularShift = value;
      userBaseline.specularShift = value;
      u.uSpecularShift.value = value;
      saveAppearanceToStorage();
      break;
    case 'subsurfaceScatter':
      simState.subsurfaceScatter = value;
      userBaseline.subsurfaceScatter = value;
      u.uSubsurfaceScatter.value = value;
      saveAppearanceToStorage();
      break;
    case 'keyColor':
    case 'lightAngle':
    case 'lightIntensity':
    case 'rimIntensity':
    case 'ambientIntensity':
    case 'exposure':
      if (key === 'keyColor') userBaseline.keyColor = value;
      if (key === 'lightIntensity') userBaseline.lightIntensity = value;
      if (key === 'rimIntensity') userBaseline.rimIntensity = value;
      if (key === 'ambientIntensity') userBaseline.ambientIntensity = value;
      if (key === 'exposure') userBaseline.exposure = value;
      simState[key] = value;
      studySleepEngine.clearSavedBaselineLights();
      updateLightingFromState();
      saveAppearanceToStorage();
      break;
    case 'windStrength':
      u.uWindStrength.value = value;
      saveAppearanceToStorage();
      break;
    case 'handSize':
    case 'handLength':
    case 'handColor': {
      simState[key] = value;
      creature.setHandAppearance({
        handSize: simState.handSize,
        handLength: simState.handLength,
        handColor: simState.handColor
      });
      saveAppearanceToStorage();
      if (hudHint && !creature.isStudying()) {
        hudHint.textContent = 'Reading hand updated & saved · Tap Study to see Mochi read with custom hands!';
      }
      break;
    }
    case 'toggleHandshake': {
      const active = Boolean(value);
      if (active) {
        if (creature.isSleeping() || creature.animState.sleepWeight > 0.15) {
          handleWakeScared();
        }
        simState.isStudying = false;
        simState.isSleeping = false;
        studySleepEngine.stopStudySession();
        studySleepEngine.stopRandomSleep();
        ui.setStudyActive(false);
        ui.setSleepActive(false);
        if (ui.setWriteActive) ui.setWriteActive(false);
        if (ui.setStudyAllActive) ui.setStudyAllActive(false);
        if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
      }
      creature.setHandshake(active, active ? 4.5 : 0.0);
      if (ui.setHandshakeActive) ui.setHandshakeActive(active);
      if (active) {
        cuteAudioEngine.playChime('boop');
        creature.startSpeaking(1.3, 'happy');
        ui.showSpeechBubble('Nice to meet you! 🤝 *shakes paw*', false);
        speechBubbleTimer = 2.6;
        if (hudHint) {
          hudHint.textContent = 'Mochi reaches out his fluffy paw for a warm handshake!';
        }
      }
      break;
    }
    case 'flipPage': {
      if (!creature.isStudying()) {
        simState.isStudying = true;
        simState.isDancing = false;
        simState.isSleeping = false;
        studySleepEngine.stopRandomSleep();
        studySleepEngine.startStudySession();
        ui.setStudyActive(true);
      }
      creature.triggerPageFlip();
      cuteAudioEngine.playChime('squeeze');
      if (hudHint) {
        hudHint.textContent = 'Page curl physics active · Folding next study sheet!';
      }
      break;
    }
    case 'resetAppearanceDefaults': {
      try {
        localStorage.removeItem(APPEARANCE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      Object.assign(simState, {
        ...DEFAULT_APPEARANCE,
        isStudying: simState.isStudying,
        isDancing: simState.isDancing,
        isSleeping: simState.isSleeping,
        soundEnabled: simState.soundEnabled,
        micEnabled: simState.micEnabled
      });
      userBaseline.baseColor = DEFAULT_APPEARANCE.baseColor;
      userBaseline.tipColor = DEFAULT_APPEARANCE.tipColor;
      userBaseline.furLength = DEFAULT_APPEARANCE.furLength;
      userBaseline.curliness = DEFAULT_APPEARANCE.curliness;
      userBaseline.clumping = DEFAULT_APPEARANCE.clumping;
      userBaseline.specularShift = DEFAULT_APPEARANCE.specularShift;
      userBaseline.subsurfaceScatter = DEFAULT_APPEARANCE.subsurfaceScatter;
      userBaseline.keyColor = DEFAULT_APPEARANCE.keyColor;
      userBaseline.lightIntensity = DEFAULT_APPEARANCE.lightIntensity;
      userBaseline.rimIntensity = DEFAULT_APPEARANCE.rimIntensity;
      userBaseline.ambientIntensity = DEFAULT_APPEARANCE.ambientIntensity;
      userBaseline.exposure = DEFAULT_APPEARANCE.exposure;
      applyEnvironmentPreset(DEFAULT_APPEARANCE.environment, false);
      furSystem.updateDensity(simState.furDensity);
      furSystem.setGPUFurEnabled(simState.gpuFurEnabled);
      u.uRoughness.value = simState.roughness;
      u.uSpecular.value = simState.specular;
      u.uSpecularShift.value = simState.specularShift;
      u.uSubsurfaceScatter.value = simState.subsurfaceScatter;
      u.uAmbientIntensity.value = simState.ambientIntensity;
      renderer.toneMappingExposure = simState.exposure;
      creature.setHandAppearance({
        handSize: simState.handSize,
        handLength: simState.handLength,
        handColor: simState.handColor
      });
      applyBuiltInOptionsState(null, false);
      ui.syncUI();
      if (hudHint) hudHint.textContent = 'Saved appearance reset to factory defaults!';
      break;
    }
    case 'toggleRecordMode': {
      isRecordMode = Boolean(value);
      if (isRecordMode) {
        currentDPR = 1.0;
        renderer.setPixelRatio(1.0);
        document.body.classList.add('record-mode');
        furSystem.updateDensity(0.48);
        if (hudHint) {
          hudHint.textContent = 'Record Mode ON · 1x DPR · 60 FPS Lock';
        }
      } else {
        currentDPR = targetDPR;
        renderer.setPixelRatio(targetDPR);
        document.body.classList.remove('record-mode');
        furSystem.updateDensity(simState.furDensity || 0.75);
      }
      break;
    }
    case 'setDPR': {
      targetDPR = value === '1x' ? 1.0 : (value === '1.5x' ? 1.5 : Math.min(window.devicePixelRatio || 1, 2));
      currentDPR = targetDPR;
      renderer.setPixelRatio(currentDPR);
      break;
    }
    case 'toggleAutoFPSGuard': {
      autoFPSGuard = Boolean(value);
      break;
    }
    case 'arToggleTapPlace':
      tapToPlaceEnabled = Boolean(value);
      break;
    case 'arToggleLightEst': {
      const enabled = Boolean(value);
      envManager.setLightEstimationEnabled(enabled);
      if (hudHint) {
        hudHint.textContent = enabled
          ? 'AR Light Estimation ON · Sampling webcam color temperature, key direction & brightness'
          : 'AR Light Estimation OFF · Restored neutral studio AR lighting (sliders unlocked)';
      }
      break;
    }
    case 'arResetPosition':
      creature.resetPlacement();
      envManager.resetARAnchor();
      if (hudHint) {
        hudHint.textContent = 'Mochi reset to center position · Tap screen to place on detected surface';
      }
      break;
    case 'toggleStudy': {
      simState.isStudying = Boolean(value);
      if (simState.isStudying) {
        simState.isDancing = false;
        simState.isSleeping = false;
        studySleepEngine.stopRandomSleep();
        studySleepEngine.startStudySession();
      } else {
        writingAutoCooldown = 8.0;
        studySleepEngine.stopStudySession();
      }
      ui.setStudyActive(simState.isStudying);
      if (ui.setWriteActive) ui.setWriteActive(studySleepEngine.isWritingMode());
      if (ui.setStudyAllActive) ui.setStudyAllActive(studySleepEngine.isStudyAllMode());
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
      if (hudHint) {
        hudHint.textContent = simState.isStudying
          ? 'Study Mode ON · Mochi sits on his rounded seat reading with you... watch him get sleepy!'
          : 'Drag to pet · Click to boop · Hold pointer to squeeze';
      }
      break;
    }
    case 'toggleWrite': {
      const wantWrite = Boolean(value);
      if (wantWrite) {
        simState.isStudying = true;
        simState.isDancing = false;
        simState.isSleeping = false;
        studySleepEngine.setWritingMode(true);
      } else {
        studySleepEngine.setWritingMode(false);
      }
      ui.setStudyActive(simState.isStudying);
      if (ui.setWriteActive) ui.setWriteActive(wantWrite);
      if (ui.setStudyAllActive) ui.setStudyAllActive(false);
      ui.setSleepActive(false);
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
      if (hudHint) {
        hudHint.textContent = wantWrite
          ? 'Write Mode ON · Mochi picks up his pen and writes notes in his open book!'
          : 'Mochi finished writing and continues reading!';
      }
      break;
    }
    case 'toggleStudyAll': {
      const wantAll = Boolean(value);
      if (wantAll) {
        simState.isStudying = true;
        simState.isDancing = false;
        simState.isSleeping = false;
        studySleepEngine.stopRandomSleep();
        studySleepEngine.startStudyAllPositions();
      } else {
        writingAutoCooldown = 8.0;
        studySleepEngine.stopStudyAllPositions();
        simState.isStudying = false;
      }
      if (ui.setStudyAllActive) ui.setStudyAllActive(wantAll);
      ui.setStudyActive(simState.isStudying);
      if (ui.setWriteActive) ui.setWriteActive(false);
      ui.setSleepActive(false);
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
      if (hudHint) {
        hudHint.textContent = wantAll
          ? 'Study All Positions ON · Cycling all 12 Study, 12 Reading & 12 Writing poses on his seat!'
          : 'Drag to pet · Click to boop · Hold pointer to squeeze';
      }
      break;
    }
    case 'toggleDance': {
      simState.isDancing = Boolean(value);
      if (simState.isDancing) {
        simState.isSleeping = false;
        simState.isStudying = false;
        studySleepEngine.stopStudySession();
        studySleepEngine.stopRandomSleep();
      }
      creature.setDancing(simState.isDancing);
      if (ui.setWriteActive) ui.setWriteActive(false);
      if (ui.setStudyAllActive) ui.setStudyAllActive(false);
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
      if (hudHint) {
        hudHint.textContent = simState.isDancing
          ? 'Dance Mode ON · Mochi is grooving! Hold pointer or squeeze to squish'
          : 'Drag to pet · Click to boop · Hold pointer to squeeze';
      }
      break;
    }
    case 'toggleSleep': {
      simState.isSleeping = Boolean(value);
      if (simState.isSleeping) {
        simState.isDancing = false;
        simState.isStudying = false;
        studySleepEngine.stopStudySession();
        studySleepEngine.stopRandomSleep();
        creature.setSleeping(true);
        if (studySleepEngine.getCurrentSleepStyleId()) {
          studySleepEngine.applySleepStyle(studySleepEngine.getCurrentSleepStyleId());
        }
      } else {
        studySleepEngine.stopRandomSleep();
        creature.setSleeping(false);
        studySleepEngine.restoreBaselineLights();
      }
      ui.setSleepActive(simState.isSleeping);
      if (ui.setWriteActive) ui.setWriteActive(false);
      if (ui.setStudyAllActive) ui.setStudyAllActive(false);
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(studySleepEngine.isRandomSleepMode());
      if (hudHint) {
        hudHint.textContent = simState.isSleeping
          ? 'Sleep Mode ON · Shhh... touch or poke Mochi to startle him awake!'
          : 'Drag to pet · Click to boop · Hold pointer to squeeze';
      }
      break;
    }
    case 'toggleSleepRandom': {
      const wantRand = Boolean(value);
      if (wantRand) {
        simState.isSleeping = true;
        simState.isDancing = false;
        simState.isStudying = false;
        studySleepEngine.stopStudySession();
        studySleepEngine.startRandomSleep();
      } else {
        studySleepEngine.stopRandomSleep();
        simState.isSleeping = false;
        creature.setSleeping(false);
        studySleepEngine.restoreBaselineLights();
      }
      if (ui.setSleepRandomActive) ui.setSleepRandomActive(wantRand);
      ui.setSleepActive(simState.isSleeping);
      ui.setStudyActive(false);
      if (ui.setWriteActive) ui.setWriteActive(false);
      if (ui.setStudyAllActive) ui.setStudyAllActive(false);
      if (hudHint) {
        hudHint.textContent = wantRand
          ? 'Random Sleep ON · Mochi sleeps across all 20 Sleep Positions randomly!'
          : 'Drag to pet · Click to boop · Hold pointer to squeeze';
      }
      break;
    }
    case 'squeezeHold': {
      squeezeButtonHeld = Boolean(value);
      if (squeezeButtonHeld) {
        if (creature.isSleeping() || creature.animState.sleepWeight > 0.15 || creature.getStudyStage() === 'asleep_off_seat') {
          handleWakeScared();
          squeezeButtonHeld = false;
          ui.setSqueezeActive(false);
        } else {
          if (creature.isStudying()) {
            studySleepEngine.stopStudySession();
            simState.isStudying = false;
            ui.setStudyActive(false);
            if (ui.setStudyAllActive) ui.setStudyAllActive(false);
          }
          creature.setSqueezing(true, 0.94);
          moodEffects.playSqueezeSound();
          if (hudHint) {
            hudHint.textContent = 'Squeezing Mochi-Puff! Soft squishy fur & cheeks';
          }
        }
      } else if (!pointerSqueezing && !webcamSqueezing) {
        creature.setSqueezing(false, 0.0);
      }
      break;
    }
    case 'toggleHeadCam': {
      const wantHeadCam = Boolean(value);
      if (wantHeadCam) {
        simState.headPerchMode = true;
        envManager.setHeadPerchMode(true);
        ui.setHeadPerchMode(true);
        ui.setActiveEnvironment('ar');
        applyEnvironmentPreset('ar');
        ui.syncUI();
        ui.setHeadCamActive(true);
      } else {
        ui.setActiveEnvironment('studio');
        applyEnvironmentPreset('studio');
        ui.syncUI();
        ui.setHeadCamActive(false);
      }
      saveAppearanceToStorage();
      break;
    }
    case 'toggleSound': {
      simState.soundEnabled = Boolean(value);
      moodEffects.setSoundEnabled(simState.soundEnabled);
      break;
    }
    case 'toggleMic': {
      const wantMic = Boolean(value);
      if (wantMic) {
        if (!simState.soundEnabled) {
          simState.soundEnabled = true;
          ui.setSoundActive(true);
          moodEffects.setSoundEnabled(true);
        }
        voiceCompanion.start().then((started) => {
          simState.micEnabled = started;
          ui.setMicActive(started);
          if (started) {
            const greet = "Hewwo~! I'm listening! Talk to Mochi!";
            creature.startSpeaking(1.6, 'happy');
            moodEffects.playCuteVoicePhrase(6, 'happy');
            ui.showSpeechBubble(greet, false);
            speechBubbleTimer = 2.8;
          }
        });
      } else {
        voiceCompanion.stop();
        simState.micEnabled = false;
        ui.setMicActive(false);
        creature.setListening(false);
      }
      break;
    }
    case 'arToggleHeadPerch': {
      const headMode = Boolean(value);
      simState.headPerchMode = headMode;
      envManager.setHeadPerchMode(headMode);
      creature.setHeadPerchActive(headMode && simState.environment === 'ar');
      if (!headMode && simState.environment === 'ar') {
        creature.resetPlacement(true);
      }
      if (simState.environment === 'ar') {
        applyCameraFramingForEnvironment('ar');
      }
      ui.setHeadCamActive(headMode && simState.environment === 'ar');
      saveAppearanceToStorage();
      if (hudHint && simState.environment === 'ar') {
        hudHint.textContent = headMode
          ? 'Live Video ON: Mochi stays on your head · Write or move your real hand near him!'
          : 'AR Active: Tap screen to place Mochi on surface · Use your real hand or pointer to pet & squeeze!';
      }
      break;
    }
    case 'showSpeechPhrase': {
      const phrase = value;
      creature.startSpeaking(phrase.syllables ? phrase.syllables * 0.16 : 1.5, phrase.mood || 'happy');
      ui.showSpeechBubble(phrase.si ? `${phrase.si}\n${phrase.text}` : phrase.text, false);
      speechBubbleTimer = 3.5;
      break;
    }
    case 'toggleBuiltInOption': {
      const { option, active } = value;
      if (active) {
        const cat = BUILT_IN_CATEGORIES.find((c) => c.key === option.categoryKey);
        if (cat && (cat.selectionMode === 'single' || cat.key === 'fur_styles')) {
          cat.options.forEach((sib) => {
            if (sib.id !== option.id) activeOptionsSet.delete(sib.id);
          });
        }
        activeOptionsSet.add(option.id);
        if (hudHint) hudHint.textContent = `Activated: ${option.en}`;
      } else {
        activeOptionsSet.delete(option.id);
        if (hudHint) hudHint.textContent = `Turned OFF: ${option.en}`;
      }
      applyBuiltInOptionsState(option, active);
      break;
    }
    case 'resetBuiltInOptions': {
      activeOptionsSet.clear();
      applyBuiltInOptionsState(null, false);
      applyCameraFramingForEnvironment(simState.environment);
      if (hudHint) hudHint.textContent = 'All built-in options reset to OFF / neutral';
      break;
    }
    default:
      break;
  }
}

// 5. Build Full Glass UI Controls
ui = createMinimalUI(uiContainer, simState, onChangeHandler, {
  cuteAudioEngine,
  studySleepEngine,
  glassLogin
});
ui.syncUI();

studySleepEngine.onTimerCue((finishedPreset) => {
  if (!finishedPreset) return;
  cuteAudioEngine.playChime('study_break');
  const cueType = finishedPreset.value?.cue || 'focus';
  const gestureName = cueType === 'stretch' || cueType === 'eye_rest' ? 'stretch' : 'victory_hop';
  creature.triggerGesture(gestureName, 2.2);
  creature.startSpeaking(1.6, 'happy');
  const msg = `⏱️ ${finishedPreset.en} finished! Great focus~ ♥`;
  ui.showSpeechBubble(msg, false);
  speechBubbleTimer = 3.6;
  if (hudHint) hudHint.textContent = msg;
});

let tapToPlaceEnabled = true;

envManager.onARStatusChange((statusText, isLive) => {
  ui.setARStatus(statusText, isLive);
});

envManager.onPlaneDetected((planeInfo) => {
  ui.setARPlaneStatus(
    planeInfo.surfaceType,
    planeInfo.planeY,
    planeInfo.confidence,
    planeInfo.featureCount
  );
});

envManager.onLightEstimated((lightInfo) => {
  if (simState.environment !== 'ar') return;
  if (!lightInfo.isManualReset && !envManager.isLightEstimationEnabled()) return;
  simState.keyColor = lightInfo.keyColor;
  simState.lightAngle = lightInfo.lightAngle;
  simState.lightIntensity = lightInfo.lightIntensity;
  simState.rimIntensity = lightInfo.rimIntensity;
  updateLightingFromState();
  ui.setARLightStatus(lightInfo);
});

voiceCompanion.onStatusChange((active, msg) => {
  simState.micEnabled = active;
  ui.setMicActive(active);
  if (hudHint && msg) {
    hudHint.textContent = msg;
  }
});

voiceCompanion.onListeningState((isListeningNow) => {
  creature.setListening(isListeningNow);
  if (isListeningNow) {
    ui.showSpeechBubble('Listening... ♪', true);
    speechBubbleTimer = 1.4;
  }
});

voiceCompanion.onReply((reply) => {
  if (!reply) return;
  if (reply.wakeScared && (creature.isSleeping() || creature.animState.sleepWeight > 0.15)) {
    handleWakeScared();
  }
  const speakDur = Math.max(1.1, (reply.syllables || 5) * 0.15 + 0.35);
  creature.startSpeaking(speakDur, reply.mood || 'happy');
  moodEffects.playCuteVoicePhrase(reply.syllables || 5, reply.mood || 'happy');
  ui.showSpeechBubble(reply.text, false);
  speechBubbleTimer = Math.max(3.2, speakDur + 1.5);
});

// 6. Interactive 3D Pointer Raycasting for Petting, Combing & Booping
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(0, 0);
const pointerLocalPos = new THREE.Vector3(0, 0, 2);
const prevPointerLocalPos = new THREE.Vector3(0, 0, 2);
const pointerVelocity = new THREE.Vector3(0, 0, 0);
let isPointerOverCreature = false;
let pointerDownPos = { x: 0, y: 0 };
let boopShockwave = 0.0;

function handleWakeScared() {
  const res = creature.triggerTouch({ isBoop: true });
  if (res && res.wokeScared) {
    simState.isSleeping = false;
    simState.isDancing = false;
    simState.isStudying = false;
    studySleepEngine.stopRandomSleep();
    studySleepEngine.stopStudyAllPositions();
    studySleepEngine.restoreBaselineLights();
    ui.setSleepActive(false);
    ui.setDanceActive(false);
    ui.setStudyActive(false);
    if (ui.setSleepRandomActive) ui.setSleepRandomActive(false);
    if (ui.setStudyAllActive) ui.setStudyAllActive(false);
    boopShockwave = 1.25;
    moodEffects.playScaredSound();
    if (hudHint) {
      hudHint.textContent = 'Startled! Mochi-Puff woke up scared!';
    }
    return true;
  }
  return false;
}

function isEventOnUIOverlay(e) {
  return Boolean(
    e.target &&
    typeof e.target.closest === 'function' &&
    (e.target.closest('#ui-root') ||
      e.target.closest('#page-nav') ||
      e.target.closest('#scene-nav') ||
      e.target.closest('#action-dock') ||
      e.target.closest('#glass-login-modal') ||
      e.target.closest('#mobile-controls-btn') ||
      e.target.closest('#mobile-sheet-backdrop'))
  );
}

function updatePointerHit(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2.0 - 1.0;
  pointerNDC.y = -(clientY / window.innerHeight) * 2.0 + 1.0;

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(creature.bodyMesh, false);
  if (hits.length > 0) {
    prevPointerLocalPos.copy(pointerLocalPos);
    pointerLocalPos.copy(hits[0].point);
    creature.root.worldToLocal(pointerLocalPos);

    if (isPointerOverCreature) {
      pointerVelocity.subVectors(pointerLocalPos, prevPointerLocalPos).multiplyScalar(32.0);
    }
    isPointerOverCreature = true;
    return true;
  }
  isPointerOverCreature = false;
  return false;
}

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) return;
  if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ') {
    userWritingHoldTimer = 2.0;
  }
});

window.addEventListener('pointermove', (e) => {
  if (isEventOnUIOverlay(e)) {
    isPointerOverCreature = false;
    hasPrevWritingPointer = false;
    return;
  }
  const hit = updatePointerHit(e.clientX, e.clientY);
  if (hit) {
    hasPrevWritingPointer = false;
    container.style.cursor = 'pointer';
    if (simState.environment === 'ar') {
      envManager.updateARCursor(pointerNDC.x, pointerNDC.y, false);
    }
    if (creature.isSleeping() || creature.animState.sleepWeight > 0.15 || creature.getStudyStage() === 'asleep_off_seat') {
      handleWakeScared();
    }
  } else {
    pointerVelocity.multiplyScalar(0.5);
    container.style.cursor = 'grab';
    if (simState.environment === 'ar' && tapToPlaceEnabled && !envManager.isHeadPerchMode()) {
      envManager.updateARCursor(pointerNDC.x, pointerNDC.y, true);
    }
    if (e.clientY > window.innerHeight * 0.60 && !pointerSqueezing && !squeezeButtonHeld) {
      if (hasPrevWritingPointer) {
        const strokeStep = Math.hypot(e.clientX - prevWritingClientX, e.clientY - prevWritingClientY);
        if (strokeStep > 1.5 && strokeStep < 42) {
          writingMotionAccum += strokeStep;
          if (writingMotionAccum > 85) {
            userWritingHoldTimer = Math.max(userWritingHoldTimer, 1.8);
            writingMotionAccum = 85;
          }
        }
      }
      prevWritingClientX = e.clientX;
      prevWritingClientY = e.clientY;
      hasPrevWritingPointer = true;
    } else {
      hasPrevWritingPointer = false;
    }
  }
});

window.addEventListener('pointerdown', (e) => {
  pointerDownPos.x = e.clientX;
  pointerDownPos.y = e.clientY;
  justWokeScared = false;
  if (squeezeHoldTimer) {
    clearTimeout(squeezeHoldTimer);
    squeezeHoldTimer = null;
  }
  if (isEventOnUIOverlay(e)) {
    return;
  }
  const hit = updatePointerHit(e.clientX, e.clientY);
  if (hit) {
    controls.enabled = false;
    if (creature.isSleeping() || creature.animState.sleepWeight > 0.15 || creature.getStudyStage() === 'asleep_off_seat') {
      justWokeScared = handleWakeScared();
    } else {
      squeezeHoldTimer = setTimeout(() => {
        squeezeHoldTimer = null;
        if (!controls.enabled && !creature.isSleeping()) {
          if (creature.isStudying()) {
            studySleepEngine.stopStudySession();
            simState.isStudying = false;
            ui.setStudyActive(false);
          }
          pointerSqueezing = true;
          creature.setSqueezing(true, 0.92);
          ui.setSqueezeActive(true);
          moodEffects.playSqueezeSound();
        }
      }, 145);
    }
  }
});

function releasePointerSqueeze(e) {
  controls.enabled = true;
  if (squeezeHoldTimer) {
    clearTimeout(squeezeHoldTimer);
    squeezeHoldTimer = null;
  }
  if (pointerSqueezing) {
    pointerSqueezing = false;
    if (!squeezeButtonHeld && !webcamSqueezing) {
      creature.setSqueezing(false, 0.0);
      ui.setSqueezeActive(false);
    }
    return;
  }
  if (!e) return;
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist < 6) {
    if (isEventOnUIOverlay(e)) {
      return;
    }
    if (isPointerOverCreature) {
      if (!justWokeScared) {
        if (creature.isSleeping() || creature.animState.sleepWeight > 0.15 || creature.getStudyStage() === 'asleep_off_seat') {
          handleWakeScared();
        } else {
          creature.triggerBoop();
          boopShockwave = 1.0;
          moodEffects.playBoopSound();
        }
      }
    } else if (simState.environment === 'ar' && tapToPlaceEnabled && !envManager.isHeadPerchMode()) {
      const planeHit = envManager.estimatePlaneAt(pointerNDC.x, pointerNDC.y);
      if (planeHit && planeHit.point) {
        pointerNDC.set(0, 0);
        creature.placeAt(planeHit.point, planeHit.normal, true, camera.position);
        envManager.triggerPlacementPulse(planeHit.point);
        if (hudHint) {
          hudHint.textContent = `Placed Mochi on ${planeHit.surfaceType} · Estimated Depth: ${planeHit.depth.toFixed(2)}m (${Math.round(planeHit.confidence * 100)}% conf)`;
        }
      }
    }
  }
}

window.addEventListener('pointerup', releasePointerSqueeze);
window.addEventListener('pointercancel', () => releasePointerSqueeze(null));

let targetDPR = Math.min(window.devicePixelRatio || 1, 2);
let currentDPR = targetDPR;
let isRecordMode = false;
let autoFPSGuard = false;
let lowFpsFrames = 0;
let highFpsFrames = 0;

let wasMobileViewport = window.matchMedia('(max-width: 768px)').matches;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(currentDPR);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const isMobileNow = window.matchMedia('(max-width: 768px)').matches;
  if (isMobileNow || isMobileNow !== wasMobileViewport) {
    wasMobileViewport = isMobileNow;
    applyCameraFramingForEnvironment(simState.environment);
  }
});

// 7. Zero-GC Real-Time Render Loop
const clock = new THREE.Clock();
let elapsedTime = 0.0;
let prevStudyStage = 'idle';
let cachedLevelFill = null;
let cachedLevelPct = null;
const webglInertiaDisp = new THREE.Vector3(0, 0, 0);
const webglInertiaVel = new THREE.Vector3(0, 0, 0);
const webglForceTmp = new THREE.Vector3(0, 0, 0);
const idleCenterLook = new THREE.Vector2(0, 0);

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.033);
  elapsedTime += dt;

  // Auto-FPS Guard
  if (autoFPSGuard && !isRecordMode) {
    if (dt > 0.024) {
      lowFpsFrames++;
      highFpsFrames = 0;
      if (lowFpsFrames > 45 && currentDPR > 1.0) {
        currentDPR = 1.0;
        renderer.setPixelRatio(1.0);
        lowFpsFrames = 0;
        if (hudHint) {
          hudHint.textContent = 'Auto-60 FPS Guard: Optimized resolution for screen recording / performance';
        }
      }
    } else if (dt < 0.018) {
      highFpsFrames++;
      if (highFpsFrames > 300 && currentDPR < targetDPR) {
        currentDPR = targetDPR;
        renderer.setPixelRatio(targetDPR);
        highFpsFrames = 0;
      }
    }
  }

  // Smooth Camera Angle preset interpolation (cancels on user interaction)
  if (camAnimActive) {
    const camLerp = 1.0 - Math.exp(-dt * 6.5);
    camera.position.lerp(camGoalPos, camLerp);
    controls.target.lerp(camGoalTarget, camLerp);
    if (Math.abs(camera.fov - camGoalFov) > 0.1) {
      camera.fov += (camGoalFov - camera.fov) * camLerp;
      camera.updateProjectionMatrix();
    }
    if (camera.position.distanceToSquared(camGoalPos) < 0.0008 && controls.target.distanceToSquared(camGoalTarget) < 0.0008) {
      camAnimActive = false;
    }
  }

  // Subtle camera option effects (breathing dolly, handheld shake, pendulum sway, Dutch roll)
  if (lightingAnimFlags.dynamicBreathingDolly && !camAnimActive) {
    camera.position.z += Math.sin(elapsedTime * 1.45) * 0.0012;
  }
  if (lightingAnimFlags.handheldShake && !camAnimActive) {
    camera.position.x += Math.sin(elapsedTime * 3.1) * 0.0008;
    camera.position.y += Math.cos(elapsedTime * 2.4) * 0.0006;
  }
  if (lightingAnimFlags.pendulumSway && !camAnimActive) {
    camera.position.x += Math.sin(elapsedTime * 1.1) * 0.0016;
  }

  controls.update();
  if (lightingAnimFlags.dutchRoll) {
    camera.rotateZ(0.16);
  }

  // Optional lighting animation effects from Cat 4
  if (lightingAnimFlags.candleFlicker) {
    const flk = 1.0 + Math.sin(elapsedTime * 22.0) * 0.05 + Math.cos(elapsedTime * 13.5) * 0.04;
    keyLight.intensity = simState.lightIntensity * 1.35 * flk;
  }
  if (lightingAnimFlags.biolumPulse) {
    const bp = 1.0 + Math.sin(elapsedTime * 2.2) * 0.45;
    furSystem.sharedUniforms.uRimIntensity.value = simState.rimIntensity * bp;
  }

  if (boopShockwave > 0.001) {
    boopShockwave *= Math.exp(-dt * 2.8);
  } else {
    boopShockwave = 0.0;
  }

  pointerVelocity.multiplyScalar(Math.exp(-dt * 12.0));
  envManager.update(elapsedTime, simState.windStrength, creature.root);

  if (webcamBoopCooldown > 0) webcamBoopCooldown = Math.max(0, webcamBoopCooldown - dt);
  if (userWritingHoldTimer > 0) userWritingHoldTimer = Math.max(0, userWritingHoldTimer - dt);
  if (writingAutoCooldown > 0) writingAutoCooldown = Math.max(0, writingAutoCooldown - dt);
  writingMotionAccum *= Math.exp(-dt * 2.5);

  const isARMode = simState.environment === 'ar';
  const isHeadPerch = isARMode && envManager.isHeadPerchMode();
  let webcamPinchStrength = 0.0;
  isWebcamTouchingCreature = false;
  webcamSqueezing = false;

  if (isARMode) {
    creature.root.getWorldPosition(mochiProjVec);
    mochiProjVec.project(camera);

    const videoSrc = envManager.getVideoSource();
    const vision = visionTracker.processFrame(elapsedTime, videoSrc.source, {
      isMirrored: videoSrc.isMirrored,
      isLiveCamera: videoSrc.isLiveCamera,
      camera,
      mochiNdcX: mochiProjVec.x,
      mochiNdcY: mochiProjVec.y
    });

    if (isHeadPerch) {
      creature.setHeadPerchTarget(vision.headWorldPos, vision.headScale, vision.headRoll);
    }

    if (vision.userWriting) {
      userWritingHoldTimer = Math.max(userWritingHoldTimer, 1.5);
    }

    if (vision.handDetected && creature.isHandshaking && creature.isHandshaking()) {
      webcamHandLocalPos.copy(vision.handWorldPos);
      creature.root.worldToLocal(webcamHandLocalPos);
      creature.setHandshakeTarget(
        Math.max(0.28, Math.min(0.92, webcamHandLocalPos.x)),
        Math.max(-0.28, Math.min(0.35, webcamHandLocalPos.y)),
        Math.max(0.85, Math.min(1.42, webcamHandLocalPos.z))
      );
    }

    if ((vision.handDetected && vision.handTouchMochi) || vision.handSqueeze) {
      isWebcamTouchingCreature = vision.handTouchMochi;
      webcamHandLocalPos.copy(vision.handWorldPos);
      creature.root.worldToLocal(webcamHandLocalPos);
      if (webcamHandLocalPos.lengthSq() > 0.001) {
        webcamHandLocalPos.normalize().multiplyScalar(0.95);
      } else {
        webcamHandLocalPos.set(0.0, 0.2, 0.9);
      }
      webcamHandVelVec.set(vision.handVelX * 1.4, vision.handVelY * 1.4, 0.0);

      if (creature.isSleeping() || creature.animState.sleepWeight > 0.15 || creature.getStudyStage() === 'asleep_off_seat') {
        handleWakeScared();
      } else {
        const handSpeed = Math.hypot(vision.handVelX, vision.handVelY);
        if (vision.handSqueeze || vision.pinch > 0.36) {
          if (creature.isStudying()) {
            studySleepEngine.stopStudySession();
            simState.isStudying = false;
            ui.setStudyActive(false);
          }
          webcamSqueezing = true;
          webcamPinchStrength = Math.max(0.78, vision.pinch);
        } else if (vision.handTouchMochi && handSpeed > 1.8 && webcamBoopCooldown <= 0.0) {
          creature.triggerBoop();
          boopShockwave = 0.85;
          moodEffects.playBoopSound();
          webcamBoopCooldown = 0.55;
        }
      }
    }
  }

  if (webcamSqueezing && !prevWebcamSqueezing) {
    moodEffects.playSqueezeSound();
    ui.setSqueezeActive(true);
    if (hudHint) {
      hudHint.textContent = 'Squeezing Mochi in your hand! Release your hand to let him bounce back';
    }
  } else if (!webcamSqueezing && prevWebcamSqueezing && !squeezeButtonHeld && !pointerSqueezing) {
    ui.setSqueezeActive(false);
  }
  prevWebcamSqueezing = webcamSqueezing;

  const anySqueezeActive = squeezeButtonHeld || pointerSqueezing || webcamSqueezing;
  if (anySqueezeActive && !creature.animState.isSqueezing && !creature.isSleeping()) {
    creature.setSqueezing(true, webcamSqueezing ? webcamPinchStrength : 0.92);
  } else if (!anySqueezeActive && creature.animState.isSqueezing) {
    creature.setSqueezing(false, 0.0);
  }

  // React to user writing -> perk up and automatically begin reading & timer!
  if (userWritingHoldTimer > 0.0) {
    creature.notifyUserWriting();
    if (
      !creature.isStudying() &&
      !creature.isSleeping() &&
      !creature.isDancing() &&
      creature.animState.scaredTimer <= 0.0 &&
      creature.getStudyStage() === 'idle' &&
      !anySqueezeActive &&
      writingAutoCooldown <= 0.0
    ) {
      simState.isStudying = true;
      ui.setStudyActive(true);
      studySleepEngine.startStudySession();
      if (hudHint) {
        hudHint.textContent = 'Mochi noticed you writing and started reading with you!';
      }
    }
  }

  // Update cute voice changer live lip-sync, multi-band reactivity & shaking mouth
  const lipSync = cuteAudioEngine.updateLipSync(dt);
  if (lipSync.mouthAperture > 0.04) {
    creature.setExternalSpeaking(lipSync.mouthAperture, lipSync.mouthShake);
  } else {
    creature.setExternalSpeaking(0.0, 0.0);
  }

  creature.setAudioReactiveBoost({
    bassBounce: audioReactFlags.furBass ? lipSync.bassLevel * 1.45 : 0.0,
    cheekPlosive: audioReactFlags.cheekPlosive ? lipSync.midLevel * 1.35 : 0.0,
    earTreble: audioReactFlags.earTreble ? lipSync.highFrequencyLevel * 1.45 : 0.0,
    earAltBeat: audioReactFlags.earAltBeat ? lipSync.midLevel * 1.3 : 0.0,
    pitchTilt: audioReactFlags.pitchTilt ? (lipSync.estimatedPitchBias || 0.0) * lipSync.mouthAperture : 0.0,
    squashStretch: audioReactFlags.squashStretch ? lipSync.mouthAperture * 1.2 : 0.0,
    tongueFlap: audioReactFlags.tongueFlap
  });
  if (audioReactFlags.rimPulse && !lightingAnimFlags.biolumPulse) {
    furSystem.sharedUniforms.uRimIntensity.value = simState.rimIntensity + lipSync.liveAudioLevel * 2.4;
  }

  // Update voice changer live audio meter in UI if present (cached DOM refs)
  if (!cachedLevelFill || !cachedLevelFill.isConnected) {
    cachedLevelFill = document.getElementById('vc-level-fill');
    cachedLevelPct = document.getElementById('vc-level-pct');
  }
  if (cachedLevelFill && cachedLevelPct) {
    const pct = Math.min(100, Math.round(lipSync.liveAudioLevel * 250));
    cachedLevelFill.style.width = `${pct}%`;
    cachedLevelPct.textContent = `${pct}%`;
  }

  // Update study & sleep behavior engine (configurable 1-60 min countdown & wake cycle)
  studySleepEngine.update(dt);

  const eyeLookNDC = audioReactFlags.eyeFollow ? pointerNDC : idleCenterLook;
  creature.update(dt, eyeLookNDC, camera.position, isARMode);

  if (ui && ui.setHandshakeActive && ui.isHandshakeActive && ui.isHandshakeActive() !== creature.isHandshaking()) {
    ui.setHandshakeActive(creature.isHandshaking());
  }

  // Sync Study stage transitions (reading -> drowsy -> falling off seat -> asleep off seat -> waking)
  const studyStage = creature.getStudyStage();
  if (studyStage !== prevStudyStage) {
    if (studyStage === 'drowsy') {
      if (hudHint) {
        hudHint.textContent = 'Mochi is getting tired while studying... eyes getting heavy...';
      }
    } else if (studyStage === 'falling') {
      boopShockwave = 0.65;
      moodEffects.playSqueezeSound();
      if (hudHint) {
        hudHint.textContent = 'Whoa! Mochi fell asleep and tumbled down off his seat!';
      }
    } else if (studyStage === 'asleep_off_seat') {
      simState.isStudying = false;
      simState.isSleeping = true;
      ui.setStudyActive(false);
      ui.setSleepActive(true);
      if (hudHint) {
        hudHint.textContent = 'Mochi fell asleep beside his seat! Touch him to startle him awake!';
      }
    } else if (studyStage === 'reading' && prevStudyStage === 'asleep_off_seat') {
      simState.isStudying = true;
      simState.isSleeping = false;
      ui.setStudyActive(true);
      ui.setSleepActive(false);
      if (hudHint) {
        hudHint.textContent = 'Mochi woke up to study more with you!';
      }
    }
    prevStudyStage = studyStage;
  }

  voiceCompanion.update(dt, {
    isSleeping: creature.animState.isSleeping,
    sleepWeight: creature.animState.sleepWeight,
    isStudying: creature.isStudying(),
    isDancing: creature.animState.isDancing,
    isSqueezing: creature.animState.isSqueezing,
    isHeadPerch
  });

  if (speechBubbleTimer > 0.0) {
    speechBubbleTimer = Math.max(0.0, speechBubbleTimer - dt);
    creature.root.getWorldPosition(bubbleProjVec);
    bubbleProjVec.y += creature.animState.baseScale * 1.28;
    bubbleProjVec.project(camera);
    const bx = (bubbleProjVec.x * 0.5 + 0.5) * window.innerWidth;
    const by = (-bubbleProjVec.y * 0.5 + 0.5) * window.innerHeight;
    ui.updateSpeechBubblePosition(bx, by);
    if (speechBubbleTimer <= 0.0) {
      ui.hideSpeechBubble();
    }
  }

  moodEffects.update(dt, {
    creatureRoot: creature.root,
    creatureScale: creature.animState.baseScale,
    isSleeping: creature.animState.isSleeping,
    sleepWeight: creature.animState.sleepWeight,
    isDancing: creature.animState.isDancing,
    danceWeight: creature.animState.danceWeight,
    scaredTimer: creature.animState.scaredTimer,
    squeezeAmount: creature.skinUniforms.uSqueezeAmount.value,
    isHeadPerch,
    readingDozingZzz: studySleepEngine.isReadingDozingZzz()
  });

  const isInteractiveTouch = isPointerOverCreature || isWebcamTouchingCreature;
  if (isWebcamTouchingCreature && !isPointerOverCreature) {
    activeTouchLocalPos.copy(webcamHandLocalPos);
    activeTouchVelocity.copy(webcamHandVelVec);
  } else {
    activeTouchLocalPos.copy(pointerLocalPos);
    activeTouchVelocity.copy(pointerVelocity);
  }

  let physicsTexture = gpuPhysics.fallbackTexture;
  if (simState.gpuFurEnabled) {
    physicsTexture = gpuPhysics.step({
      time: elapsedTime,
      dt,
      windStrength: simState.windStrength,
      creatureVelocity: creature.animState.velocity,
      creatureAngularVel: creature.animState.angularVelocity,
      pointerLocalPos: activeTouchLocalPos,
      pointerVelocity: activeTouchVelocity,
      pointerActive: isInteractiveTouch || anySqueezeActive,
      boopShockwave
    });
  } else {
    webglForceTmp.set(0, -0.32, 0);
    webglForceTmp.addScaledVector(creature.animState.velocity, -1.65);
    if (isInteractiveTouch) {
      webglForceTmp.addScaledVector(activeTouchVelocity, 0.85);
    }
    webglForceTmp.addScaledVector(webglInertiaDisp, -24.0);
    webglInertiaVel.addScaledVector(webglForceTmp, dt);
    webglInertiaVel.multiplyScalar(Math.exp(-5.5 * dt));
    webglInertiaDisp.addScaledVector(webglInertiaVel, dt);
    if (webglInertiaDisp.lengthSq() > 0.64) {
      webglInertiaDisp.normalize().multiplyScalar(0.8);
    }
  }

  const u = furSystem.sharedUniforms;
  u.uPhysicsTex.value = physicsTexture;
  u.uTime.value = elapsedTime;
  u.uPointerLocalPos.value.copy(activeTouchLocalPos);
  u.uPointerActive.value = isInteractiveTouch ? 1.0 : 0.0;
  u.uWebGLInertia.value.copy(webglInertiaDisp);
  u.uBoopShockwave.value = boopShockwave;
  u.uSqueezeAmount.value = creature.skinUniforms.uSqueezeAmount.value;
  u.uDanceWeight.value = creature.skinUniforms.uDanceWeight.value;
  u.uDancePhase.value = creature.skinUniforms.uDancePhase.value;
  u.uSleepWeight.value = creature.skinUniforms.uSleepWeight.value;
  u.uScaredPuff.value = creature.skinUniforms.uScaredPuff.value;
  u.uTailWagPhase.value = creature.skinUniforms.uTailWagPhase.value;
  u.uTailWagAmp.value = creature.skinUniforms.uTailWagAmp.value;

  renderer.render(scene, camera);
}

animate();

// Soundboard hotkeys 1 to 9 for instant clip playback
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (['1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(e.key)) {
    const clips = cuteAudioEngine.getClips();
    const clip = clips.find((c) => c.hotkey === e.key);
    if (clip) {
      cuteAudioEngine.playSoundboardClip(clip.id);
      creature.startSpeaking(1.8, 'happy');
      ui.showSpeechBubble(clip.nameSi ? `${clip.nameSi}\n${clip.nameEn}` : clip.nameEn, false);
      speechBubbleTimer = 2.8;
    }
  }
});
