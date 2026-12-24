// Minimalist, XSS-safe Glassmorphic DOM UI for GPU Fur Simulation
// Features:
// 1. Primary Scene Selection Menu as a top-floating glass pill bar
// 2. Collapsible Materials & Lighting Settings panel on the side
// 3. Native Google Sans font typography with full fallbacks
// 4. Strict pure safe DOM construction with input sanitization

import { ENVIRONMENT_PRESETS, sanitizeEnvId } from './environments.js';
import { createUIPanels } from './uiPanels.js';

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeHexColor(val, fallback) {
  if (typeof val === 'string' && HEX_COLOR_REGEX.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export const FUR_PRESETS = [
  {
    name: 'Sakura Mochi',
    baseColor: '#5e2bff',
    tipColor: '#ff9ec7',
    furLength: 0.31,
    furDensity: 0.75,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.35,
    curliness: 0.23
  },
  {
    name: 'Golden Fluff',
    baseColor: '#7c3f14',
    tipColor: '#fde68a',
    furLength: 0.38,
    furDensity: 0.92,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.64,
    curliness: 0.58
  },
  {
    name: 'Midnight Velvet',
    baseColor: '#131638',
    tipColor: '#67e8f9',
    furLength: 0.29,
    furDensity: 0.95,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.44,
    curliness: 0.15
  },
  {
    name: 'Matcha Puff',
    baseColor: '#1e4631',
    tipColor: '#bbf7d0',
    furLength: 0.36,
    furDensity: 0.86,
    roughness: 0.77,
    specular: 0.24,
    clumping: 0.62,
    curliness: 0.72
  }
];

export function createMinimalUI(container, state, onChange, engines = {}) {
  // =========================================================================
  // 1. PRIMARY SCENE SELECTION MENU (TOP GLASS PILL BAR)
  // =========================================================================
  let sceneNav = document.getElementById('scene-nav');
  if (!sceneNav) {
    sceneNav = document.createElement('nav');
    sceneNav.id = 'scene-nav';
    sceneNav.className = 'scene-nav-bar';
    sceneNav.setAttribute('aria-label', 'Scene Selection');
    document.body.appendChild(sceneNav);
  }
  sceneNav.replaceChildren();

  const sceneButtons = {};

  for (const env of ENVIRONMENT_PRESETS) {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'scene-pill';
    pill.setAttribute('data-env', env.id);
    pill.setAttribute('aria-label', `${env.name} · ${env.subtitle}`);
    const isCurrent = (state.environment || 'studio') === env.id;
    if (isCurrent) {
      pill.classList.add('active');
      pill.setAttribute('aria-selected', 'true');
    } else {
      pill.setAttribute('aria-selected', 'false');
    }

    const dot = document.createElement('span');
    dot.className = 'scene-pill-dot';

    const label = document.createElement('span');
    label.className = 'scene-pill-label';
    label.textContent = env.name;

    pill.appendChild(dot);
    pill.appendChild(label);

    pill.addEventListener('click', () => {
      const safeEnv = sanitizeEnvId(env.id, 'studio');
      state.environment = safeEnv;
      updateEnvSelectionUI(safeEnv);
      onChange('environment', safeEnv);
    });

    sceneButtons[env.id] = pill;
    sceneNav.appendChild(pill);
  }

  // Divider + 1-Click WebGL / GPU Fur Toggle Pill in Top Floating Bar
  const navDivider = document.createElement('span');
  navDivider.className = 'scene-nav-divider';
  navDivider.setAttribute('aria-hidden', 'true');
  sceneNav.appendChild(navDivider);

  const topGpuFurPill = document.createElement('button');
  topGpuFurPill.type = 'button';
  topGpuFurPill.className = 'scene-pill gpu-fur-pill';
  topGpuFurPill.setAttribute('aria-label', 'Toggle between default WebGL Fur and full GPU Fur');

  const topGpuDot = document.createElement('span');
  topGpuDot.className = 'scene-pill-dot';

  const topGpuLabel = document.createElement('span');
  topGpuLabel.className = 'scene-pill-label';

  topGpuFurPill.appendChild(topGpuDot);
  topGpuFurPill.appendChild(topGpuLabel);
  sceneNav.appendChild(topGpuFurPill);

  // Study / Study All / Sleep / Sleep Random in Top Floating Header Bar
  const navModeDivider = document.createElement('span');
  navModeDivider.className = 'scene-nav-divider';
  navModeDivider.setAttribute('aria-hidden', 'true');
  sceneNav.appendChild(navModeDivider);

  function createTopHeaderPill(text, ariaLabel, dotColor) {
    const p = document.createElement('button');
    p.type = 'button';
    p.className = 'scene-pill';
    p.setAttribute('aria-label', ariaLabel);
    p.setAttribute('aria-pressed', 'false');
    const d = document.createElement('span');
    d.className = 'scene-pill-dot';
    if (dotColor) d.style.background = dotColor;
    const l = document.createElement('span');
    l.className = 'scene-pill-label';
    l.textContent = text;
    p.appendChild(d);
    p.appendChild(l);
    sceneNav.appendChild(p);
    return { btn: p, label: l };
  }

  const topStudyPill = createTopHeaderPill('📚 Study', 'Toggle Study Mode', '#c084fc');
  const topWritePill = createTopHeaderPill('✍️ Write', 'Toggle Write Mode', '#f472b6');
  const topStudyAllPill = createTopHeaderPill('🎓 Study All', 'Study across all 36 positions on seat', '#f472b6');
  const topSleepPill = createTopHeaderPill('💤 Sleep', 'Toggle Sleep Mode', '#818cf8');
  const topSleepRandomPill = createTopHeaderPill('🎲 Sleep Random', 'Sleep randomly across all 20 positions', '#a855f7');
  const topShakePill = createTopHeaderPill('🤝 Shake Hand', 'Shake hands with Mochi', '#fb7185');

  const navLoginDivider = document.createElement('span');
  navLoginDivider.className = 'scene-nav-divider';
  navLoginDivider.setAttribute('aria-hidden', 'true');
  sceneNav.appendChild(navLoginDivider);

  // Glass Login & Profile Pill
  const userProfilePill = document.createElement('button');
  userProfilePill.type = 'button';
  userProfilePill.className = 'scene-pill';
  userProfilePill.setAttribute('aria-label', 'Glass Login & Profile');
  const userDot = document.createElement('span');
  userDot.className = 'scene-pill-dot';
  userDot.style.background = '#ff8fb1';
  userDot.style.boxShadow = '0 0 6px #ff8fb1';
  const userLabel = document.createElement('span');
  userLabel.className = 'scene-pill-label';
  const savedUser = engines.glassLogin ? engines.glassLogin.getUser() : null;
  userLabel.textContent = savedUser ? `👤 ${savedUser.name}` : '👤 Login';
  userProfilePill.appendChild(userDot);
  userProfilePill.appendChild(userLabel);
  userProfilePill.addEventListener('click', () => {
    if (engines.glassLogin) engines.glassLogin.openLogin();
  });
  sceneNav.appendChild(userProfilePill);

  // =========================================================================
  // 1B. BOTTOM INTERACTIVE ACTION DOCK (Dance, Sleep, Squeeze, 3D Hand, Head Cam, Sound)
  // =========================================================================
  let actionDock = document.getElementById('action-dock');
  if (!actionDock) {
    actionDock = document.createElement('div');
    actionDock.id = 'action-dock';
    actionDock.className = 'action-dock';
    actionDock.setAttribute('role', 'toolbar');
    actionDock.setAttribute('aria-label', 'Creature Actions');
    document.body.appendChild(actionDock);
  }
  actionDock.replaceChildren();

  function createDockBtn(id, labelText, ariaLabel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn';
    btn.setAttribute('data-action', id);
    btn.setAttribute('aria-label', ariaLabel);
    btn.setAttribute('aria-pressed', 'false');

    const dotSpan = document.createElement('span');
    dotSpan.className = 'dock-btn-dot';

    const txtSpan = document.createElement('span');
    txtSpan.className = 'dock-btn-label';
    txtSpan.textContent = labelText;

    btn.appendChild(dotSpan);
    btn.appendChild(txtSpan);
    actionDock.appendChild(btn);
    return { btn, txtSpan };
  }

  const studyDock = createDockBtn('study', 'Study', 'Mochi sits on a rounded seat and reads a book while you study');
  const writeDock = createDockBtn('write', 'Write', 'Mochi picks up a pen and writes notes in his open book');
  const flipDock = createDockBtn('flip', 'Flip Page', 'Trigger 3D curling page fold across reading book');
  const shakeDock = createDockBtn('handshake', 'Shake Hand', 'Mochi reaches out his paw to shake hands');
  const danceDock = createDockBtn('dance', 'Dance', 'Toggle cute dance mode');
  const sleepDock = createDockBtn('sleep', 'Sleep', 'Toggle tired human-like sleep mode (touch to wake up scared)');
  const squeezeDock = createDockBtn('squeeze', 'Hold Squeeze', 'Press and hold to squeeze Mochi-Puff');
  const headCamDock = createDockBtn('headcam', 'Video: Head Pet', 'Turn on live AR video with Mochi perched on your head');
  const micDock = createDockBtn('mic', 'Talk: OFF', 'Turn on microphone so Mochi listens and answers with cute words');
  const soundDock = createDockBtn('sound', 'Sound: OFF', 'Toggle cute sound effects');

  let studyActive = Boolean(state.isStudying);
  let writeActive = Boolean(engines.studySleepEngine && engines.studySleepEngine.isWritingMode && engines.studySleepEngine.isWritingMode());
  let studyAllActive = Boolean(engines.studySleepEngine && engines.studySleepEngine.isStudyAllMode && engines.studySleepEngine.isStudyAllMode());
  let handshakeActive = false;
  let danceActive = Boolean(state.isDancing);
  let sleepActive = Boolean(state.isSleeping);
  let sleepRandomActive = Boolean(engines.studySleepEngine && engines.studySleepEngine.isRandomSleepMode && engines.studySleepEngine.isRandomSleepMode());
  let squeezeActive = false;
  let headCamActive = state.environment === 'ar' && (state.headPerchMode !== false);
  let micActive = Boolean(state.micEnabled);
  let soundActive = Boolean(state.soundEnabled);

  let panelStudyBtn = null;
  let panelWriteBtn = null;
  let panelStudyAllBtn = null;
  let panelSleepBtn = null;
  let panelSleepRandomBtn = null;

  let speechBubble = document.getElementById('mochi-speech-bubble');
  if (!speechBubble) {
    speechBubble = document.createElement('div');
    speechBubble.id = 'mochi-speech-bubble';
    speechBubble.setAttribute('aria-live', 'polite');
    document.body.appendChild(speechBubble);
  }

  function syncDockButtons() {
    studyDock.btn.classList.toggle('active', studyActive);
    studyDock.btn.setAttribute('aria-pressed', String(studyActive));
    studyDock.txtSpan.textContent = studyActive ? 'Studying' : 'Study';

    writeDock.btn.classList.toggle('active', writeActive);
    writeDock.btn.setAttribute('aria-pressed', String(writeActive));
    writeDock.txtSpan.textContent = writeActive ? 'Writing' : 'Write';

    shakeDock.btn.classList.toggle('active', handshakeActive);
    shakeDock.btn.setAttribute('aria-pressed', String(handshakeActive));
    shakeDock.txtSpan.textContent = handshakeActive ? 'Shaking Paw!' : 'Shake Hand';

    danceDock.btn.classList.toggle('active', danceActive);
    danceDock.btn.setAttribute('aria-pressed', String(danceActive));
    danceDock.txtSpan.textContent = danceActive ? 'Dancing' : 'Dance';

    sleepDock.btn.classList.toggle('active', sleepActive);
    sleepDock.btn.setAttribute('aria-pressed', String(sleepActive));
    sleepDock.txtSpan.textContent = sleepActive ? 'Sleeping' : 'Sleep';

    squeezeDock.btn.classList.toggle('active', squeezeActive);
    squeezeDock.btn.setAttribute('aria-pressed', String(squeezeActive));
    squeezeDock.txtSpan.textContent = squeezeActive ? 'Squeezing!' : 'Hold Squeeze';

    headCamDock.btn.classList.toggle('active', headCamActive);
    headCamDock.btn.setAttribute('aria-pressed', String(headCamActive));
    headCamDock.txtSpan.textContent = headCamActive ? 'Head Cam: ON' : 'Video: Head Pet';

    micDock.btn.classList.toggle('active', micActive);
    micDock.btn.setAttribute('aria-pressed', String(micActive));
    micDock.txtSpan.textContent = micActive ? 'Talk: ON' : 'Talk: OFF';

    soundDock.btn.classList.toggle('active', soundActive);
    soundDock.btn.setAttribute('aria-pressed', String(soundActive));
    soundDock.txtSpan.textContent = soundActive ? 'Sound: ON' : 'Sound: OFF';

    // Sync Top Floating Header Pills
    topStudyPill.btn.classList.toggle('active', studyActive && !studyAllActive && !writeActive);
    topStudyPill.btn.setAttribute('aria-pressed', String(studyActive && !studyAllActive && !writeActive));
    topWritePill.btn.classList.toggle('active', writeActive);
    topWritePill.btn.setAttribute('aria-pressed', String(writeActive));
    topStudyAllPill.btn.classList.toggle('active', studyAllActive);
    topStudyAllPill.btn.setAttribute('aria-pressed', String(studyAllActive));
    topSleepPill.btn.classList.toggle('active', sleepActive && !sleepRandomActive);
    topSleepPill.btn.setAttribute('aria-pressed', String(sleepActive && !sleepRandomActive));
    topSleepRandomPill.btn.classList.toggle('active', sleepRandomActive);
    topSleepRandomPill.btn.setAttribute('aria-pressed', String(sleepRandomActive));
    topShakePill.btn.classList.toggle('active', handshakeActive);
    topShakePill.btn.setAttribute('aria-pressed', String(handshakeActive));

    // Sync Solid Settings Panel Header Quickbar Buttons
    if (panelStudyBtn) {
      panelStudyBtn.classList.toggle('active', studyActive && !studyAllActive && !writeActive);
      panelStudyBtn.setAttribute('aria-pressed', String(studyActive && !studyAllActive && !writeActive));
    }
    if (panelWriteBtn) {
      panelWriteBtn.classList.toggle('active', writeActive);
      panelWriteBtn.setAttribute('aria-pressed', String(writeActive));
    }
    if (panelStudyAllBtn) {
      panelStudyAllBtn.classList.toggle('active', studyAllActive);
      panelStudyAllBtn.setAttribute('aria-pressed', String(studyAllActive));
    }
    if (panelSleepBtn) {
      panelSleepBtn.classList.toggle('active', sleepActive && !sleepRandomActive);
      panelSleepBtn.setAttribute('aria-pressed', String(sleepActive && !sleepRandomActive));
    }
    if (panelSleepRandomBtn) {
      panelSleepRandomBtn.classList.toggle('active', sleepRandomActive);
      panelSleepRandomBtn.setAttribute('aria-pressed', String(sleepRandomActive));
    }
  }

  function handleStudyClick() {
    studyActive = !studyActive;
    studyAllActive = false;
    if (!studyActive) {
      writeActive = false;
    }
    if (studyActive) {
      danceActive = false;
      sleepActive = false;
      sleepRandomActive = false;
    }
    syncDockButtons();
    onChange('toggleStudy', studyActive);
  }

  function handleWriteClick() {
    writeActive = !writeActive;
    studyAllActive = false;
    if (writeActive) {
      studyActive = true;
      danceActive = false;
      sleepActive = false;
      sleepRandomActive = false;
    }
    syncDockButtons();
    onChange('toggleWrite', writeActive);
  }

  function handleStudyAllClick() {
    studyAllActive = !studyAllActive;
    studyActive = studyAllActive;
    writeActive = false;
    if (studyAllActive) {
      danceActive = false;
      sleepActive = false;
      sleepRandomActive = false;
    }
    syncDockButtons();
    onChange('toggleStudyAll', studyAllActive);
  }

  function handleSleepClick() {
    sleepActive = !sleepActive;
    sleepRandomActive = false;
    if (sleepActive) {
      danceActive = false;
      studyActive = false;
      writeActive = false;
      studyAllActive = false;
    }
    syncDockButtons();
    onChange('toggleSleep', sleepActive);
  }

  function handleSleepRandomClick() {
    sleepRandomActive = !sleepRandomActive;
    sleepActive = sleepRandomActive;
    if (sleepRandomActive) {
      danceActive = false;
      studyActive = false;
      writeActive = false;
      studyAllActive = false;
    }
    syncDockButtons();
    onChange('toggleSleepRandom', sleepRandomActive);
  }

  function handleShakeClick() {
    handshakeActive = !handshakeActive;
    if (handshakeActive) {
      studyActive = false;
      writeActive = false;
      studyAllActive = false;
      sleepActive = false;
      sleepRandomActive = false;
    }
    syncDockButtons();
    onChange('toggleHandshake', handshakeActive);
  }

  studyDock.btn.addEventListener('click', handleStudyClick);
  writeDock.btn.addEventListener('click', handleWriteClick);
  flipDock.btn.addEventListener('click', () => onChange('flipPage', true));
  shakeDock.btn.addEventListener('click', handleShakeClick);
  topStudyPill.btn.addEventListener('click', handleStudyClick);
  topWritePill.btn.addEventListener('click', handleWriteClick);
  topStudyAllPill.btn.addEventListener('click', handleStudyAllClick);
  topShakePill.btn.addEventListener('click', handleShakeClick);

  danceDock.btn.addEventListener('click', () => {
    danceActive = !danceActive;
    if (danceActive) {
      sleepActive = false;
      sleepRandomActive = false;
      studyActive = false;
      writeActive = false;
      studyAllActive = false;
    }
    syncDockButtons();
    onChange('toggleDance', danceActive);
  });

  sleepDock.btn.addEventListener('click', handleSleepClick);
  topSleepPill.btn.addEventListener('click', handleSleepClick);
  topSleepRandomPill.btn.addEventListener('click', handleSleepRandomClick);

  function startSqueezePress(e) {
    if (e && e.cancelable) e.preventDefault();
    squeezeActive = true;
    if (sleepActive) sleepActive = false;
    if (studyActive) studyActive = false;
    if (writeActive) writeActive = false;
    syncDockButtons();
    onChange('squeezeHold', true);
  }
  function endSqueezePress() {
    if (!squeezeActive) return;
    squeezeActive = false;
    syncDockButtons();
    onChange('squeezeHold', false);
  }
  squeezeDock.btn.addEventListener('pointerdown', startSqueezePress);
  squeezeDock.btn.addEventListener('pointerup', endSqueezePress);
  squeezeDock.btn.addEventListener('pointerleave', endSqueezePress);
  squeezeDock.btn.addEventListener('pointercancel', endSqueezePress);

  headCamDock.btn.addEventListener('click', () => {
    onChange('toggleHeadCam', !headCamActive);
  });

  micDock.btn.addEventListener('click', () => {
    onChange('toggleMic', !micActive);
  });

  soundDock.btn.addEventListener('click', () => {
    soundActive = !soundActive;
    syncDockButtons();
    onChange('toggleSound', soundActive);
  });

  syncDockButtons();

  // =========================================================================
  // 2. COLLAPSIBLE MATERIALS & LIGHTING SETTINGS PANEL (SIDE GLASS CARD ON DESKTOP, BOTTOM SHEET ON MOBILE)
  // =========================================================================
  container.replaceChildren();

  // Mobile Bottom Sheet Backdrop & Bottom Controls Trigger Button (hidden on desktop via CSS)
  let mobileBackdrop = document.getElementById('mobile-sheet-backdrop');
  if (!mobileBackdrop) {
    mobileBackdrop = document.createElement('div');
    mobileBackdrop.id = 'mobile-sheet-backdrop';
    mobileBackdrop.className = 'mobile-sheet-backdrop';
    mobileBackdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mobileBackdrop);
  }

  let mobileControlsBtn = document.getElementById('mobile-controls-btn');
  if (!mobileControlsBtn) {
    mobileControlsBtn = document.createElement('button');
    mobileControlsBtn.id = 'mobile-controls-btn';
    mobileControlsBtn.type = 'button';
    mobileControlsBtn.className = 'mobile-controls-btn';
    mobileControlsBtn.setAttribute('aria-label', 'Open simulation controls');
    mobileControlsBtn.setAttribute('aria-expanded', 'false');
    document.body.appendChild(mobileControlsBtn);
  }
  mobileControlsBtn.replaceChildren();

  const mobileBtnDot = document.createElement('span');
  mobileBtnDot.className = 'mobile-controls-btn-dot';

  const mobileBtnLabel = document.createElement('span');
  mobileBtnLabel.className = 'mobile-controls-btn-label';
  mobileBtnLabel.textContent = 'Controls';

  const mobileBtnSep = document.createElement('span');
  mobileBtnSep.className = 'mobile-controls-btn-sep';
  mobileBtnSep.setAttribute('aria-hidden', 'true');
  mobileBtnSep.textContent = '·';

  const mobileBtnScene = document.createElement('span');
  mobileBtnScene.className = 'mobile-controls-btn-scene';
  const currentPresetInit =
    ENVIRONMENT_PRESETS.find((e) => e.id === (state.environment || 'studio')) ||
    ENVIRONMENT_PRESETS[0];
  mobileBtnScene.textContent = currentPresetInit.name;

  mobileControlsBtn.appendChild(mobileBtnDot);
  mobileControlsBtn.appendChild(mobileBtnLabel);
  mobileControlsBtn.appendChild(mobileBtnSep);
  mobileControlsBtn.appendChild(mobileBtnScene);

  // Mobile sheet drag handle bar (hidden on desktop via CSS)
  const handleWrap = document.createElement('div');
  handleWrap.className = 'mobile-sheet-handle-wrap';
  handleWrap.setAttribute('aria-hidden', 'true');
  const handleBar = document.createElement('div');
  handleBar.className = 'mobile-sheet-handle';
  handleWrap.appendChild(handleBar);
  container.appendChild(handleWrap);

  // Glass Header Bar with Title and Collapse / Expand / Close toggle
  const header = document.createElement('div');
  header.className = 'ui-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'ui-title-wrap';

  const dot = document.createElement('span');
  dot.className = 'ui-dot';

  const title = document.createElement('span');
  title.className = 'ui-title';
  title.textContent = 'Materials & Lighting';

  titleWrap.appendChild(dot);
  titleWrap.appendChild(title);

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'ui-toggle-btn';

  function isMobileViewport() {
    return window.matchMedia('(max-width: 768px)').matches;
  }

  function syncToggleBtnLabel() {
    if (isMobileViewport()) {
      const isOpen = container.classList.contains('mobile-sheet-open');
      toggleBtn.textContent = isOpen ? 'Done' : 'Controls';
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      mobileControlsBtn.setAttribute('aria-expanded', String(isOpen));
    } else {
      const isCollapsed = container.classList.contains('collapsed');
      toggleBtn.textContent = isCollapsed ? 'Expand' : 'Collapse';
      toggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
    }
  }

  function setMobileSheetOpen(open) {
    const isOpen = Boolean(open);
    container.classList.toggle('mobile-sheet-open', isOpen);
    mobileBackdrop.classList.toggle('active', isOpen);
    document.body.classList.toggle('mobile-sheet-active', isOpen);
    syncToggleBtnLabel();
  }

  toggleBtn.setAttribute('aria-label', 'Toggle settings panel');
  syncToggleBtnLabel();

  mobileControlsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setMobileSheetOpen(true);
  });

  mobileBackdrop.addEventListener('click', (e) => {
    e.stopPropagation();
    setMobileSheetOpen(false);
  });

  handleWrap.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isMobileViewport()) {
      setMobileSheetOpen(false);
    }
  });

  // Support downward swipe gesture on the drag handle / header to dismiss the bottom sheet on mobile
  let touchStartY = null;
  function onSheetTouchStart(e) {
    if (!isMobileViewport()) return;
    if (e.touches && e.touches.length === 1) {
      touchStartY = e.touches[0].clientY;
    }
  }
  function onSheetTouchEnd(e) {
    if (touchStartY === null || !isMobileViewport()) return;
    if (e.changedTouches && e.changedTouches.length === 1) {
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      if (deltaY > 36) {
        setMobileSheetOpen(false);
      }
    }
    touchStartY = null;
  }
  handleWrap.addEventListener('touchstart', onSheetTouchStart, { passive: true });
  handleWrap.addEventListener('touchend', onSheetTouchEnd, { passive: true });
  header.addEventListener('touchstart', onSheetTouchStart, { passive: true });
  header.addEventListener('touchend', onSheetTouchEnd, { passive: true });

  window.addEventListener('resize', () => {
    if (!isMobileViewport() && container.classList.contains('mobile-sheet-open')) {
      setMobileSheetOpen(false);
    } else {
      syncToggleBtnLabel();
    }
  });

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isMobileViewport()) {
      const nextOpen = !container.classList.contains('mobile-sheet-open');
      setMobileSheetOpen(nextOpen);
      return;
    }
    const isCollapsed = container.classList.toggle('collapsed');
    toggleBtn.textContent = isCollapsed ? 'Expand' : 'Collapse';
    toggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
  });

  header.addEventListener('click', () => {
    if (isMobileViewport()) {
      return;
    }
    if (container.classList.contains('collapsed')) {
      container.classList.remove('collapsed');
      toggleBtn.textContent = 'Collapse';
      toggleBtn.setAttribute('aria-expanded', 'true');
    }
  });

  const headerTop = document.createElement('div');
  headerTop.className = 'ui-header-top';
  headerTop.appendChild(titleWrap);
  headerTop.appendChild(toggleBtn);
  header.appendChild(headerTop);

  // Study & Sleep Quick-Action Row inside Solid Settings Panel Header Bar
  const headerQuickbar = document.createElement('div');
  headerQuickbar.className = 'ui-header-quickbar';

  function makeQuickBtn(text, ariaLabel, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ui-quick-pill';
    b.textContent = text;
    b.setAttribute('aria-label', ariaLabel);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      handler();
    });
    headerQuickbar.appendChild(b);
    return b;
  }

  panelStudyBtn = makeQuickBtn('📚 Study', 'Toggle Study Mode', handleStudyClick);
  panelWriteBtn = makeQuickBtn('✍️ Write', 'Toggle Write Mode', handleWriteClick);
  panelStudyAllBtn = makeQuickBtn('🎓 All', 'Study all positions cycle', handleStudyAllClick);
  panelSleepBtn = makeQuickBtn('💤 Sleep', 'Toggle Sleep Mode', handleSleepClick);
  panelSleepRandomBtn = makeQuickBtn('🎲 Rand', 'Sleep randomly across 20 positions', handleSleepRandomClick);
  header.appendChild(headerQuickbar);

  syncDockButtons();
  container.appendChild(header);

  // Body container that collapses smoothly
  const body = document.createElement('div');
  body.className = 'ui-body';
  container.appendChild(body);

  // Glass Tabs Navigation (6 Full Glass Tabs, Settings & Fur visible first!)
  const tabsNav = document.createElement('nav');
  tabsNav.className = 'glass-tabs-nav';
  body.appendChild(tabsNav);

  const tabDefs = [
    { id: 'fur', label: '🎨 Settings & Fur (සැකසුම්)' },
    { id: 'study', label: '📚 පාඩම් (Study)' },
    { id: 'sleep', label: '💤 නින්ද (Sleep)' },
    { id: 'voice', label: '🎙️ කටහඬ (Voice)' },
    { id: 'words', label: '💬 වචන (Words)' },
    { id: 'options', label: '🌟 විකල්ප 270 (Options)' }
  ];

  const tabPanels = {
    fur: document.createElement('div'),
    study: document.createElement('div'),
    sleep: document.createElement('div'),
    voice: document.createElement('div'),
    words: document.createElement('div'),
    options: document.createElement('div')
  };

  const tabButtons = {};
  let currentActiveTab = 'fur';

  function switchTab(tabId) {
    currentActiveTab = tabId;
    Object.keys(tabButtons).forEach((k) => {
      tabButtons[k].classList.toggle('active', k === tabId);
    });
    Object.keys(tabPanels).forEach((k) => {
      tabPanels[k].style.display = k === tabId ? 'block' : 'none';
    });
  }

  tabDefs.forEach((td) => {
    const tBtn = document.createElement('button');
    tBtn.type = 'button';
    tBtn.className = `glass-tab-btn ${td.id === currentActiveTab ? 'active' : ''}`;
    tBtn.textContent = td.label;
    tBtn.addEventListener('click', () => switchTab(td.id));
    tabButtons[td.id] = tBtn;
    tabsNav.appendChild(tBtn);
  });

  Object.keys(tabPanels).forEach((k) => {
    tabPanels[k].className = `glass-tab-panel glass-tab-panel-${k}`;
    tabPanels[k].style.display = k === currentActiveTab ? 'block' : 'none';
    body.appendChild(tabPanels[k]);
  });

  // Populate dynamic panels
  const panels = createUIPanels({ state, onChange, engines });
  panels.buildSleepTab(tabPanels.sleep);
  panels.buildStudyTab(tabPanels.study);
  panels.buildVoiceTab(tabPanels.voice);
  panels.buildWordsTab(tabPanels.words);
  panels.buildOptionsTab(tabPanels.options);

  const sliderRefs = {};
  const colorRefs = {};
  const mobileSceneButtons = {};

  function addSection(titleText) {
    const sec = document.createElement('section');
    sec.className = 'ui-section';
    const h = document.createElement('div');
    h.className = 'ui-section-title';
    h.textContent = titleText;
    sec.appendChild(h);
    tabPanels.fur.appendChild(sec);
    return sec;
  }

  // --- Mobile-Only Section: Scene Selection inside the Bottom Sheet ---
  const mobileSceneSection = addSection('Scene Selection');
  mobileSceneSection.classList.add('mobile-scene-section');

  const mobileSceneGrid = document.createElement('div');
  mobileSceneGrid.className = 'preset-grid mobile-scene-grid';

  for (const env of ENVIRONMENT_PRESETS) {
    const mBtn = document.createElement('button');
    mBtn.type = 'button';
    mBtn.className = 'preset-btn mobile-scene-btn';
    mBtn.setAttribute('data-env', env.id);
    mBtn.setAttribute('aria-label', `${env.name} · ${env.subtitle}`);
    const isCur = (state.environment || 'studio') === env.id;
    if (isCur) {
      mBtn.classList.add('active');
      mBtn.setAttribute('aria-selected', 'true');
    } else {
      mBtn.setAttribute('aria-selected', 'false');
    }

    const mDot = document.createElement('span');
    mDot.className = 'scene-pill-dot';

    const mLabel = document.createElement('span');
    mLabel.className = 'preset-label';
    mLabel.textContent = env.name;

    mBtn.appendChild(mDot);
    mBtn.appendChild(mLabel);

    mBtn.addEventListener('click', () => {
      const safeEnv = sanitizeEnvId(env.id, 'studio');
      state.environment = safeEnv;
      updateEnvSelectionUI(safeEnv);
      onChange('environment', safeEnv);
    });

    mobileSceneButtons[env.id] = mBtn;
    mobileSceneGrid.appendChild(mBtn);
  }
  mobileSceneSection.appendChild(mobileSceneGrid);

  function addSlider(parent, key, labelText, min, max, step, formatFn) {
    const row = document.createElement('div');
    row.className = 'control-row';

    const labelRow = document.createElement('div');
    labelRow.className = 'control-label-row';

    const lbl = document.createElement('span');
    lbl.className = 'control-label';
    lbl.textContent = labelText;

    const valSpan = document.createElement('span');
    valSpan.className = 'control-val';
    valSpan.textContent = formatFn(state[key]);

    labelRow.appendChild(lbl);
    labelRow.appendChild(valSpan);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(state[key]);
    input.setAttribute('aria-label', labelText);

    input.addEventListener('input', () => {
      const sanitized = clampNumber(input.value, min, max, state[key]);
      state[key] = sanitized;
      valSpan.textContent = formatFn(sanitized);
      onChange(key, sanitized);
    });

    row.appendChild(labelRow);
    row.appendChild(input);
    parent.appendChild(row);

    sliderRefs[key] = { input, valSpan, formatFn };
  }

  // --- Section 1: Quick Presets ---
  const presetSection = addSection('Quick Presets');
  const presetGrid = document.createElement('div');
  presetGrid.className = 'preset-grid';

  for (const preset of FUR_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';

    const pDot = document.createElement('span');
    pDot.className = 'preset-dot';
    pDot.style.background = `linear-gradient(135deg, ${preset.tipColor} 0%, ${preset.baseColor} 100%)`;

    const pLabel = document.createElement('span');
    pLabel.className = 'preset-label';
    pLabel.textContent = preset.name;

    btn.appendChild(pDot);
    btn.appendChild(pLabel);

    btn.addEventListener('click', () => {
      Object.keys(preset).forEach((k) => {
        if (k === 'name') return;
        state[k] = preset[k];
        if (sliderRefs[k]) {
          sliderRefs[k].input.value = String(preset[k]);
          sliderRefs[k].valSpan.textContent = sliderRefs[k].formatFn(preset[k]);
        }
        if (colorRefs[k]) {
          colorRefs[k].value = preset[k];
        }
        onChange(k, preset[k]);
      });
    });
    presetGrid.appendChild(btn);
  }
  presetSection.appendChild(presetGrid);

  const resetAppearanceBtn = document.createElement('button');
  resetAppearanceBtn.type = 'button';
  resetAppearanceBtn.className = 'glass-btn glass-btn-secondary glass-reset-btn';
  resetAppearanceBtn.textContent = '↺ Reset Saved Appearance';
  resetAppearanceBtn.addEventListener('click', () => {
    onChange('resetAppearanceDefaults', true);
  });
  presetSection.appendChild(resetAppearanceBtn);

  // --- Section 2: Coat Materials (Geometry & Clumping) ---
  const geoSection = addSection('Coat Materials');

  const engineModeRow = document.createElement('div');
  engineModeRow.className = 'dpr-selector-row engine-mode-row';

  const gpuFurModeBtn = document.createElement('button');
  gpuFurModeBtn.type = 'button';
  gpuFurModeBtn.className = 'dpr-pill-btn engine-mode-btn';
  gpuFurModeBtn.textContent = 'WebGPU (Default)';
  gpuFurModeBtn.setAttribute('aria-label', 'Switch to default 36k 60FPS WebGPU Fur and GPGPU physics');

  const webglModeBtn = document.createElement('button');
  webglModeBtn.type = 'button';
  webglModeBtn.className = 'dpr-pill-btn engine-mode-btn';
  webglModeBtn.textContent = 'WebGL';
  webglModeBtn.setAttribute('aria-label', 'Switch to lightweight WebGL Fur fallback mode');

  engineModeRow.appendChild(gpuFurModeBtn);
  engineModeRow.appendChild(webglModeBtn);
  geoSection.appendChild(engineModeRow);

  addSlider(
    geoSection,
    'furLength',
    'Fur Length',
    0.06,
    0.62,
    0.01,
    (v) => `${(v * 2.0).toFixed(2)}" (${Math.round(v * 50.8)} mm)`
  );
  addSlider(
    geoSection,
    'furDensity',
    'Fur Density',
    0.12,
    1.0,
    0.01,
    (v) =>
      state.gpuFurEnabled
        ? `${Math.round(v * 100)}% (${Math.round(v * 36)}k)`
        : `${Math.round(v * 100)}% (WebGL)`
  );
  addSlider(
    geoSection,
    'curliness',
    'Curl / Waviness',
    0.0,
    1.0,
    0.01,
    (v) => `${Math.round(v * 100)}%`
  );
  addSlider(
    geoSection,
    'clumping',
    'Tuft Clumping',
    0.0,
    1.0,
    0.01,
    (v) => `${Math.round(v * 100)}%`
  );

  // --- Section 2B: Reading Hands (Size, Arm Length & Color) ---
  const handSection = addSection('Reading Hands');

  const handColorCell = document.createElement('label');
  handColorCell.className = 'color-cell';
  handColorCell.style.marginBottom = '9px';

  const handColorSpan = document.createElement('span');
  handColorSpan.textContent = 'Hand Color';

  const handColorPicker = document.createElement('input');
  handColorPicker.type = 'color';
  handColorPicker.value = sanitizeHexColor(state.handColor, '#16131d');
  handColorPicker.setAttribute('aria-label', 'Reading Hand Color');

  handColorPicker.addEventListener('input', () => {
    const safeColor = sanitizeHexColor(handColorPicker.value, state.handColor || '#16131d');
    state.handColor = safeColor;
    onChange('handColor', safeColor);
  });

  handColorCell.appendChild(handColorSpan);
  handColorCell.appendChild(handColorPicker);
  handSection.appendChild(handColorCell);
  colorRefs.handColor = handColorPicker;

  addSlider(
    handSection,
    'handSize',
    'Hand Size',
    0.55,
    2.0,
    0.05,
    (v) => `${Math.round(v * 100)}%`
  );
  addSlider(
    handSection,
    'handLength',
    'Hand / Arm Length',
    0.6,
    1.8,
    0.05,
    (v) => `${Math.round(v * 100)}%`
  );

  // --- Section 3: Physical Hair Shading ---
  const shadingSection = addSection('Physical Hair Shading');

  const colorGrid = document.createElement('div');
  colorGrid.className = 'color-grid';

  function addColorPicker(key, labelText) {
    const cell = document.createElement('label');
    cell.className = 'color-cell';

    const span = document.createElement('span');
    span.textContent = labelText;

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = sanitizeHexColor(state[key], '#ff9ec7');
    picker.setAttribute('aria-label', labelText);

    picker.addEventListener('input', () => {
      const safeColor = sanitizeHexColor(picker.value, state[key]);
      state[key] = safeColor;
      onChange(key, safeColor);
    });

    cell.appendChild(span);
    cell.appendChild(picker);
    colorGrid.appendChild(cell);
    colorRefs[key] = picker;
  }

  addColorPicker('baseColor', 'Root Color');
  addColorPicker('tipColor', 'Tip Color');
  shadingSection.appendChild(colorGrid);

  addSlider(
    shadingSection,
    'roughness',
    'Roughness',
    0.06,
    0.95,
    0.01,
    (v) => v.toFixed(2)
  );
  addSlider(
    shadingSection,
    'specular',
    'Specular',
    0.0,
    2.0,
    0.02,
    (v) => v.toFixed(2)
  );
  addSlider(
    shadingSection,
    'specularShift',
    'Anisotropic Sheen',
    -0.45,
    0.25,
    0.01,
    (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`
  );
  addSlider(
    shadingSection,
    'subsurfaceScatter',
    'Subsurface Glow',
    0.0,
    2.2,
    0.05,
    (v) => `${Math.round(v * 100)}%`
  );

  // --- Section 4: Studio Lighting & Wind ---
  const lightSection = addSection('Lighting & Wind');

  const keyColorCell = document.createElement('label');
  keyColorCell.className = 'color-cell';
  keyColorCell.style.marginBottom = '9px';

  const keyColorSpan = document.createElement('span');
  keyColorSpan.textContent = 'Key Light Color';

  const keyColorPicker = document.createElement('input');
  keyColorPicker.type = 'color';
  keyColorPicker.value = sanitizeHexColor(state.keyColor, '#fff7ed');
  keyColorPicker.setAttribute('aria-label', 'Key Light Color');

  keyColorPicker.addEventListener('input', () => {
    const safeColor = sanitizeHexColor(keyColorPicker.value, state.keyColor || '#fff7ed');
    state.keyColor = safeColor;
    onChange('keyColor', safeColor);
  });

  keyColorCell.appendChild(keyColorSpan);
  keyColorCell.appendChild(keyColorPicker);
  lightSection.appendChild(keyColorCell);
  colorRefs.keyColor = keyColorPicker;

  addSlider(
    lightSection,
    'lightAngle',
    'Key Light Angle',
    -180,
    180,
    1,
    (v) => `${Math.round(v)}°`
  );
  addSlider(
    lightSection,
    'lightIntensity',
    'Key Intensity',
    0.2,
    2.5,
    0.05,
    (v) => v.toFixed(2)
  );
  addSlider(
    lightSection,
    'rimIntensity',
    'Rim Scatter',
    0.0,
    2.5,
    0.05,
    (v) => v.toFixed(2)
  );
  addSlider(
    lightSection,
    'ambientIntensity',
    'Ambient Fill',
    0.1,
    1.4,
    0.05,
    (v) => `${Math.round(v * 100)}%`
  );
  addSlider(
    lightSection,
    'exposure',
    'Exposure',
    0.6,
    1.8,
    0.02,
    (v) => v.toFixed(2)
  );
  addSlider(
    lightSection,
    'windStrength',
    'Wind Breeze',
    0.0,
    2.5,
    0.05,
    (v) => v.toFixed(2)
  );

  // --- Section 5: Recording & Performance (Visible for user control) ---
  const perfSection = addSection('Recording & Performance');

  let recordModeActive = false;
  const recordBtn = document.createElement('button');
  recordBtn.type = 'button';
  recordBtn.className = 'action-btn perf-toggle-btn';
  recordBtn.textContent = '⏺ Record Mode (60 FPS): OFF';
  recordBtn.setAttribute('aria-label', 'Toggle 60 FPS recording optimization');

  recordBtn.addEventListener('click', () => {
    recordModeActive = !recordModeActive;
    recordBtn.textContent = recordModeActive ? '⏺ Record Mode: 60 FPS ON' : '⏺ Record Mode (60 FPS): OFF';
    recordBtn.classList.toggle('active', recordModeActive);
    onChange('toggleRecordMode', recordModeActive);
  });
  perfSection.appendChild(recordBtn);

  const dprRow = document.createElement('div');
  dprRow.className = 'dpr-selector-row';

  const dprOptions = [
    { label: '1x (Fast/Record)', val: '1x' },
    { label: '1.5x', val: '1.5x' },
    { label: '2x (Retina)', val: '2x' }
  ];
  const dprButtons = {};

  dprOptions.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dpr-pill-btn';
    btn.textContent = opt.label;
    if (opt.val === '2x') btn.classList.add('active');
    btn.addEventListener('click', () => {
      Object.values(dprButtons).forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onChange('setDPR', opt.val);
    });
    dprButtons[opt.val] = btn;
    dprRow.appendChild(btn);
  });
  perfSection.appendChild(dprRow);

  let autoGuardActive = true;
  const autoGuardBtn = document.createElement('button');
  autoGuardBtn.type = 'button';
  autoGuardBtn.className = 'action-btn active';
  autoGuardBtn.textContent = '🛡 Auto-Protect 60 FPS: ON';
  autoGuardBtn.addEventListener('click', () => {
    autoGuardActive = !autoGuardActive;
    autoGuardBtn.textContent = autoGuardActive ? '🛡 Auto-Protect 60 FPS: ON' : '🛡 Auto-Protect 60 FPS: OFF';
    autoGuardBtn.classList.toggle('active', autoGuardActive);
    onChange('toggleAutoFPSGuard', autoGuardActive);
  });
  perfSection.appendChild(autoGuardBtn);

  // --- Section 6: AR Camera Controls (Active only in AR Mode) ---
  const arSection = addSection('AR Camera Controls');
  arSection.className = 'ui-section ar-section';
  arSection.style.display = (state.environment === 'ar') ? 'block' : 'none';

  const arControlsWrap = document.createElement('div');
  arControlsWrap.className = 'ar-controls-wrap';

  const arStatusRow = document.createElement('div');
  arStatusRow.className = 'ar-status-row';

  const arStatusDot = document.createElement('span');
  arStatusDot.className = 'ar-status-dot';

  const arStatusText = document.createElement('span');
  arStatusText.className = 'ar-status-text';
  arStatusText.textContent = 'Ready for AR Camera';

  arStatusRow.appendChild(arStatusDot);
  arStatusRow.appendChild(arStatusText);
  arControlsWrap.appendChild(arStatusRow);

  const arPlaneRow = document.createElement('div');
  arPlaneRow.className = 'ar-plane-row';

  const arPlaneInfo = document.createElement('div');
  arPlaneInfo.className = 'ar-plane-info';

  const arPlaneDot = document.createElement('span');
  arPlaneDot.className = 'ar-plane-dot';

  const arPlaneText = document.createElement('span');
  arPlaneText.className = 'ar-plane-text';
  arPlaneText.textContent = 'Estimating plane from video...';

  arPlaneInfo.appendChild(arPlaneDot);
  arPlaneInfo.appendChild(arPlaneText);

  const arPlaneBadge = document.createElement('span');
  arPlaneBadge.className = 'ar-plane-badge';
  arPlaneBadge.textContent = '0 pts';

  arPlaneRow.appendChild(arPlaneInfo);
  arPlaneRow.appendChild(arPlaneBadge);
  arControlsWrap.appendChild(arPlaneRow);

  const arLightRow = document.createElement('div');
  arLightRow.className = 'ar-plane-row';

  const arLightInfo = document.createElement('div');
  arLightInfo.className = 'ar-plane-info';

  const arLightDot = document.createElement('span');
  arLightDot.className = 'ar-plane-dot';
  arLightDot.style.background = '#fffdf7';
  arLightDot.style.boxShadow = '0 0 6px rgba(253, 224, 71, 0.8)';

  const arLightText = document.createElement('span');
  arLightText.className = 'ar-plane-text';
  arLightText.textContent = 'Light Est: 5200K · 100% · -32°';

  arLightInfo.appendChild(arLightDot);
  arLightInfo.appendChild(arLightText);

  const arLightBadge = document.createElement('span');
  arLightBadge.className = 'ar-plane-badge';
  arLightBadge.textContent = '#fffdf7';

  arLightRow.appendChild(arLightInfo);
  arLightRow.appendChild(arLightBadge);
  arControlsWrap.appendChild(arLightRow);

  const arActionRow = document.createElement('div');
  arActionRow.className = 'action-row';

  let tapPlaceActive = true;
  const tapPlaceBtn = document.createElement('button');
  tapPlaceBtn.type = 'button';
  tapPlaceBtn.className = 'action-btn active';
  tapPlaceBtn.textContent = 'Tap to Place: ON';
  tapPlaceBtn.addEventListener('click', () => {
    tapPlaceActive = !tapPlaceActive;
    tapPlaceBtn.textContent = tapPlaceActive ? 'Tap to Place: ON' : 'Tap to Place: OFF';
    tapPlaceBtn.classList.toggle('active', tapPlaceActive);
    onChange('arToggleTapPlace', tapPlaceActive);
  });

  let lightEstActive = true;
  const lightEstBtn = document.createElement('button');
  lightEstBtn.type = 'button';
  lightEstBtn.className = 'action-btn active';
  lightEstBtn.textContent = 'Light Est: ON';
  lightEstBtn.addEventListener('click', () => {
    lightEstActive = !lightEstActive;
    lightEstBtn.textContent = lightEstActive ? 'Light Est: ON' : 'Light Est: OFF';
    lightEstBtn.classList.toggle('active', lightEstActive);
    onChange('arToggleLightEst', lightEstActive);
  });

  const resetPosBtn = document.createElement('button');
  resetPosBtn.type = 'button';
  resetPosBtn.className = 'action-btn';
  resetPosBtn.textContent = 'Reset';
  resetPosBtn.addEventListener('click', () => {
    onChange('arResetPosition', true);
  });

  arActionRow.appendChild(tapPlaceBtn);
  arActionRow.appendChild(lightEstBtn);
  arActionRow.appendChild(resetPosBtn);
  arControlsWrap.appendChild(arActionRow);

  const arBtnRow = document.createElement('div');
  arBtnRow.className = 'action-row';

  const mirrorBtn = document.createElement('button');
  mirrorBtn.type = 'button';
  mirrorBtn.className = 'action-btn';
  mirrorBtn.textContent = 'Mirror: ON';
  mirrorBtn.addEventListener('click', () => {
    onChange('arToggleMirror', true);
  });

  const flipBtn = document.createElement('button');
  flipBtn.type = 'button';
  flipBtn.className = 'action-btn';
  flipBtn.textContent = 'Flip / Retry Cam';
  flipBtn.addEventListener('click', () => {
    onChange('arFlipCamera', true);
  });

  arBtnRow.appendChild(mirrorBtn);
  arBtnRow.appendChild(flipBtn);
  arControlsWrap.appendChild(arBtnRow);

  const arModeRow = document.createElement('div');
  arModeRow.className = 'action-row';

  let headPerchActive = state.headPerchMode !== false;
  const headPerchBtn = document.createElement('button');
  headPerchBtn.type = 'button';
  headPerchBtn.className = headPerchActive ? 'action-btn active' : 'action-btn';
  headPerchBtn.textContent = headPerchActive ? 'Anchor: On Head' : 'Anchor: Surface';
  headPerchBtn.addEventListener('click', () => {
    headPerchActive = !headPerchActive;
    headPerchBtn.textContent = headPerchActive ? 'Anchor: On Head' : 'Anchor: Surface';
    headPerchBtn.classList.toggle('active', headPerchActive);
    onChange('arToggleHeadPerch', headPerchActive);
  });

  arModeRow.appendChild(headPerchBtn);
  arControlsWrap.appendChild(arModeRow);
  arSection.appendChild(arControlsWrap);

  function updateGPUFurModeUI(isGpuFur) {
    const enabled = Boolean(isGpuFur);
    state.gpuFurEnabled = enabled;

    topGpuFurPill.classList.toggle('active', enabled);
    topGpuFurPill.setAttribute('aria-pressed', String(enabled));
    topGpuLabel.textContent = enabled ? 'WebGPU Fur: ON' : 'WebGL Mode: ON';

    webglModeBtn.classList.toggle('active', !enabled);
    webglModeBtn.setAttribute('aria-pressed', String(!enabled));
    gpuFurModeBtn.classList.toggle('active', enabled);
    gpuFurModeBtn.setAttribute('aria-pressed', String(enabled));

    if (sliderRefs.furDensity) {
      sliderRefs.furDensity.valSpan.textContent = sliderRefs.furDensity.formatFn(state.furDensity);
    }
  }

  topGpuFurPill.addEventListener('click', () => {
    const next = !state.gpuFurEnabled;
    updateGPUFurModeUI(next);
    onChange('toggleGPUFur', next);
  });

  webglModeBtn.addEventListener('click', () => {
    if (state.gpuFurEnabled) {
      updateGPUFurModeUI(false);
      onChange('toggleGPUFur', false);
    }
  });

  gpuFurModeBtn.addEventListener('click', () => {
    if (!state.gpuFurEnabled) {
      updateGPUFurModeUI(true);
      onChange('toggleGPUFur', true);
    }
  });

  updateGPUFurModeUI(Boolean(state.gpuFurEnabled));

  function updateEnvSelectionUI(activeId) {
    const safeId = sanitizeEnvId(activeId, 'studio');
    Object.keys(sceneButtons).forEach((id) => {
      const isSel = id === safeId;
      sceneButtons[id].classList.toggle('active', isSel);
      sceneButtons[id].setAttribute('aria-selected', String(isSel));
    });
    Object.keys(mobileSceneButtons).forEach((id) => {
      const isSel = id === safeId;
      mobileSceneButtons[id].classList.toggle('active', isSel);
      mobileSceneButtons[id].setAttribute('aria-selected', String(isSel));
    });
    const matchedPreset = ENVIRONMENT_PRESETS.find((e) => e.id === safeId);
    if (matchedPreset && mobileBtnScene) {
      mobileBtnScene.textContent = matchedPreset.name;
    }
    if (arSection) {
      arSection.style.display = safeId === 'ar' ? 'block' : 'none';
    }
  }

  return {
    syncUI() {
      Object.keys(sliderRefs).forEach((k) => {
        sliderRefs[k].input.value = String(state[k]);
        sliderRefs[k].valSpan.textContent = sliderRefs[k].formatFn(state[k]);
      });
      Object.keys(colorRefs).forEach((k) => {
        colorRefs[k].value = state[k];
      });
      updateEnvSelectionUI(state.environment || 'studio');
      updateGPUFurModeUI(Boolean(state.gpuFurEnabled));
    },
    setUserName(name) {
      const safeName = String(name || '').trim();
      userLabel.textContent = safeName ? `👤 ${safeName}` : '👤 පිවිසුම (Login)';
    },
    setGPUFurEnabled(enabled) {
      updateGPUFurModeUI(Boolean(enabled));
    },
    setActiveEnvironment(envId) {
      const safeEnv = sanitizeEnvId(envId, 'studio');
      state.environment = safeEnv;
      updateEnvSelectionUI(safeEnv);
    },
    setARStatus(statusText, isLive) {
      arStatusText.textContent = String(statusText || '');
      arStatusDot.classList.toggle('live', Boolean(isLive));
    },
    setARPlaneStatus(surfaceType, planeY, confidence, featureCount) {
      const confPct = Math.round((confidence || 0.9) * 100);
      arPlaneText.textContent = `${surfaceType} (${confPct}% conf)`;
      arPlaneBadge.textContent = `${featureCount || 0} pts`;
    },
    setARLightStatus(lightInfo) {
      if (!lightInfo) return;
      const safeHex = sanitizeHexColor(lightInfo.keyColor, '#fffdf7');
      if (lightInfo.isManualReset) {
        arLightDot.style.background = '#94a3b8';
        arLightDot.style.boxShadow = 'none';
        arLightText.textContent = 'Light Est: OFF (Manual Studio Light)';
        arLightBadge.textContent = 'MANUAL';
      } else {
        arLightDot.style.background = safeHex;
        arLightDot.style.boxShadow = `0 0 8px ${safeHex}`;
        arLightText.textContent = `Webcam Light: ${lightInfo.kelvin || 5200}K · ${lightInfo.luminancePct || 100}% · ${Math.round(lightInfo.lightAngle || 0)}°`;
        arLightBadge.textContent = safeHex;
      }
      if (colorRefs.keyColor) {
        colorRefs.keyColor.value = safeHex;
      }
      ['lightAngle', 'lightIntensity', 'rimIntensity'].forEach((k) => {
        if (sliderRefs[k] && state[k] !== undefined) {
          sliderRefs[k].input.value = String(state[k]);
          sliderRefs[k].valSpan.textContent = sliderRefs[k].formatFn(state[k]);
        }
      });
    },
    setLightEstActive(isActive) {
      lightEstActive = Boolean(isActive);
      lightEstBtn.textContent = lightEstActive ? 'Light Est: ON' : 'Light Est: OFF';
      lightEstBtn.classList.toggle('active', lightEstActive);
    },
    setSurfaceTrackedStatus(isLocked, confidence) {
      if (isLocked) {
        arPlaneDot.style.background = '#4ade80';
        arPlaneDot.style.boxShadow = '0 0 6px rgba(74, 222, 128, 0.8)';
        arPlaneBadge.textContent = `${confidence}% lock`;
        arPlaneBadge.style.color = '#86efac';
        arPlaneBadge.style.borderColor = '#4ade80';
      } else {
        arPlaneDot.style.background = '#38bdf8';
        arPlaneDot.style.boxShadow = '0 0 6px rgba(56, 189, 248, 0.7)';
        arPlaneBadge.style.color = '#7dd3fc';
        arPlaneBadge.style.borderColor = 'rgba(56, 189, 248, 0.35)';
      }
    },
    setTapPlaceActive(isActive) {
      tapPlaceActive = Boolean(isActive);
      tapPlaceBtn.textContent = tapPlaceActive ? 'Tap to Place: ON' : 'Tap to Place: OFF';
      tapPlaceBtn.classList.toggle('active', tapPlaceActive);
    },
    setMirrorLabel(isMirrored) {
      mirrorBtn.textContent = isMirrored ? 'Mirror: ON' : 'Mirror: OFF';
    },
    setStudyActive(val) {
      studyActive = Boolean(val);
      if (studyActive) {
        danceActive = false;
        sleepActive = false;
        sleepRandomActive = false;
      } else {
        studyAllActive = false;
        writeActive = false;
      }
      syncDockButtons();
      if (panels.syncStudyState) panels.syncStudyState();
    },
    setWriteActive(val) {
      writeActive = Boolean(val);
      if (writeActive) {
        studyActive = true;
        danceActive = false;
        sleepActive = false;
        sleepRandomActive = false;
      }
      syncDockButtons();
      if (panels.syncStudyState) panels.syncStudyState();
    },
    setStudyAllActive(val) {
      studyAllActive = Boolean(val);
      if (studyAllActive) {
        studyActive = true;
        writeActive = false;
        danceActive = false;
        sleepActive = false;
        sleepRandomActive = false;
      }
      syncDockButtons();
      if (panels.syncStudyState) panels.syncStudyState();
    },
    setDanceActive(val) {
      danceActive = Boolean(val);
      if (danceActive) {
        sleepActive = false;
        sleepRandomActive = false;
        studyActive = false;
        writeActive = false;
        studyAllActive = false;
      }
      syncDockButtons();
    },
    setSleepActive(val) {
      sleepActive = Boolean(val);
      if (sleepActive) {
        danceActive = false;
        studyActive = false;
        writeActive = false;
        studyAllActive = false;
      } else {
        sleepRandomActive = false;
      }
      syncDockButtons();
      if (panels.syncStudyState) panels.syncStudyState();
    },
    setSleepRandomActive(val) {
      sleepRandomActive = Boolean(val);
      if (sleepRandomActive) {
        sleepActive = true;
        danceActive = false;
        studyActive = false;
        writeActive = false;
        studyAllActive = false;
      }
      syncDockButtons();
      if (panels.syncStudyState) panels.syncStudyState();
    },
    setHUDMode(mode) {
      if (mode) {
        document.body.setAttribute('data-hud-mode', String(mode));
      } else {
        document.body.removeAttribute('data-hud-mode');
      }
      let restoreBtn = document.getElementById('hud-restore-pill');
      if (mode === 'hidden') {
        if (!restoreBtn) {
          restoreBtn = document.createElement('button');
          restoreBtn.id = 'hud-restore-pill';
          restoreBtn.type = 'button';
          restoreBtn.className = 'hud-restore-pill';
          restoreBtn.textContent = '✨ Show Controls';
          restoreBtn.addEventListener('click', () => {
            document.body.removeAttribute('data-hud-mode');
            restoreBtn.style.display = 'none';
          });
          document.body.appendChild(restoreBtn);
        }
        restoreBtn.style.display = 'inline-flex';
      } else if (restoreBtn) {
        restoreBtn.style.display = 'none';
      }
    },
    setSqueezeActive(val) {
      squeezeActive = Boolean(val);
      syncDockButtons();
    },
    setHandshakeActive(val) {
      handshakeActive = Boolean(val);
      syncDockButtons();
    },
    isHandshakeActive() {
      return handshakeActive;
    },
    setHeadCamActive(val) {
      headCamActive = Boolean(val);
      syncDockButtons();
    },
    setSoundActive(val) {
      soundActive = Boolean(val);
      syncDockButtons();
    },
    setMicActive(val) {
      micActive = Boolean(val);
      syncDockButtons();
    },
    showSpeechBubble(text, isListening = false) {
      speechBubble.textContent = String(text || '');
      speechBubble.classList.toggle('listening', Boolean(isListening));
      speechBubble.classList.add('visible');
    },
    hideSpeechBubble() {
      speechBubble.classList.remove('visible');
      speechBubble.classList.remove('listening');
    },
    updateSpeechBubblePosition(screenX, screenY) {
      const clampedX = Math.max(96, Math.min(window.innerWidth - 96, screenX));
      const clampedY = Math.max(96, Math.min(window.innerHeight - 135, screenY));
      speechBubble.style.left = `${Math.round(clampedX)}px`;
      speechBubble.style.top = `${Math.round(clampedY)}px`;
    },
    setHeadPerchMode(val) {
      headPerchActive = Boolean(val);
      headPerchBtn.textContent = headPerchActive ? 'Anchor: On Head' : 'Anchor: Surface';
      headPerchBtn.classList.toggle('active', headPerchActive);
      headCamActive = state.environment === 'ar' && headPerchActive;
      syncDockButtons();
    }
  };
}
