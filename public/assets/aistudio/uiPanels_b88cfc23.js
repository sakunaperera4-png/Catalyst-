// uiPanels.js — Full Glass UI Tab Panels for Mochi-Puff:
// 1. Sleep & Styles (20 Sleep Positions, 20 Sleep Styles, 3D Zzz, 10-min study sleep timer)
// 2. Study & Reading (12 Study Styles, 12 Reading Positions, 12 Writing Positions, hands & seat)
// 3. Cute Voice Changer & Soundboard (Real-time Web Audio pitch/formant/flutter, recorder, clips 1-9)
// 4. Cute Phrases & Words (105 phrases with search, mood filter, shaking mouth lip-sync)
// 5. All 270 Built-In Options (9 Categories x 30 Options each, Sinhala headlines, default OFF)

import {
  SLEEP_POSITIONS,
  SLEEP_STYLES,
  STUDY_STYLES,
  READING_POSITIONS,
  WRITING_POSITIONS,
  BUILT_IN_CATEGORIES,
  CUTE_VOICE_PHRASES,
  VOICE_CHANGER_PRESETS
} from './optionsData.js';

export function createUIPanels({ state, onChange, engines = {} }) {
  const { cuteAudioEngine, studySleepEngine } = engines;

  // Track active states for the 270 options (all default OFF per user instruction)
  const activeOptionsMap = new Map();

  // Live synced element references across tabs
  let posGridRef = null;
  let styleGridRef = null;
  let studyGridRef = null;
  let readGridRef = null;
  let writeGridRef = null;
  let studyBtnRef = null;
  let writeBtnRef = null;
  let studyAllBtnRef = null;
  let sleepRandomBtnRef = null;
  let sleepTimerBadgeRef = null;
  let studyTimerBadgeRef = null;
  let timeoutRangeRef = null;
  let timeoutValSpanRef = null;

  function formatStageLabel(stage) {
    switch (stage) {
      case 'reading': return 'Reading (කියවමින්)';
      case 'drowsy': return 'Getting Sleepy (නිදිමතයි)';
      case 'falling': return 'Dozing Off (නිදි කිරා වැටේ)';
      case 'asleep': return 'Asleep (නිදා සිටී)';
      case 'waking': return 'Woke Up Studying (අවදි වී පාඩම්)';
      default: return 'Standby (සූදානම්)';
    }
  }

  function syncTimerBadges() {
    if (!studySleepEngine) return;
    const prog = studySleepEngine.getTimerProgress();
    const isRunning = studySleepEngine.isStudyTimerRunning();
    const presetTag = prog.presetLabel ? ` · ${prog.presetLabel}` : '';
    const text = isRunning
      ? `⏱️ ${prog.formattedRemaining} left · ${formatStageLabel(prog.stage)}${presetTag}`
      : `⏱️ ${studySleepEngine.getAutoSleepTimeout()} min auto-sleep · ${formatStageLabel(prog.stage)}`;

    if (sleepTimerBadgeRef) sleepTimerBadgeRef.textContent = text;
    if (studyTimerBadgeRef) studyTimerBadgeRef.textContent = text;
  }

  function syncStudyState() {
    const isStudyAll = Boolean(studySleepEngine && studySleepEngine.isStudyAllMode && studySleepEngine.isStudyAllMode());
    const isWrite = Boolean(studySleepEngine && studySleepEngine.isWritingMode && studySleepEngine.isWritingMode());
    const isSleepRand = Boolean(studySleepEngine && studySleepEngine.isRandomSleepMode && studySleepEngine.isRandomSleepMode());
    if (studyBtnRef) {
      studyBtnRef.className = `glass-btn ${state.isStudying && !isStudyAll && !isWrite ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      studyBtnRef.textContent = state.isStudying && !isStudyAll ? '📚 Study Active (පාඩම්)' : '▶ Study (පාඩම)';
    }
    if (writeBtnRef) {
      writeBtnRef.className = `glass-btn ${isWrite ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      writeBtnRef.textContent = isWrite ? '✍️ Writing: ON (ලියමින්)' : '✍️ Write (ලියන්න)';
    }
    if (studyAllBtnRef) {
      studyAllBtnRef.className = `glass-btn ${isStudyAll ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      studyAllBtnRef.textContent = isStudyAll ? '🎓 Study All: ON' : '🎓 Study All';
    }
    if (sleepRandomBtnRef) {
      sleepRandomBtnRef.className = `glass-btn ${isSleepRand ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      sleepRandomBtnRef.textContent = isSleepRand ? '🎲 Random Sleep: ON' : '🎲 Sleep Random';
    }
    if (studySleepEngine) {
      const mins = studySleepEngine.getAutoSleepTimeout();
      if (timeoutRangeRef) timeoutRangeRef.value = String(mins);
      if (timeoutValSpanRef) timeoutValSpanRef.textContent = `${mins} min (මිනිත්තු ${mins})`;

      const activePosId = studySleepEngine.getCurrentSleepPositionId();
      if (posGridRef) {
        posGridRef.querySelectorAll('.glass-chip-card').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-pos-id') === activePosId);
        });
      }

      const activeStyleId = studySleepEngine.getCurrentSleepStyleId();
      if (styleGridRef) {
        styleGridRef.querySelectorAll('.glass-chip-card').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-style-id') === activeStyleId);
        });
      }

      const activeStudyId = studySleepEngine.getCurrentStudyStyleId();
      if (studyGridRef) {
        studyGridRef.querySelectorAll('.glass-chip-card').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-study-id') === activeStudyId);
        });
      }

      const activeReadId = studySleepEngine.getCurrentReadingPositionId();
      if (readGridRef) {
        readGridRef.querySelectorAll('.glass-chip-card').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-read-id') === activeReadId);
        });
      }

      const activeWriteId = studySleepEngine.getCurrentWritingPositionId();
      if (writeGridRef) {
        writeGridRef.querySelectorAll('.glass-chip-card').forEach((c) => {
          c.classList.toggle('active', c.getAttribute('data-write-id') === activeWriteId);
        });
      }
    }
    syncTimerBadges();
  }

  if (studySleepEngine && studySleepEngine.onStateChange) {
    studySleepEngine.onStateChange(syncStudyState);
  }

  // Lightweight 1Hz countdown refresh while a study session is active
  setInterval(() => {
    if (studySleepEngine && studySleepEngine.isStudyTimerRunning()) {
      syncTimerBadges();
    }
  }, 1000);

  // --- TAB 1: 💤 නින්ද සහ විලාස (Sleep & 20 Styles) ---
  function buildSleepTab(panel) {
    panel.replaceChildren();

    // Section 1: Study Sleep Engine & Auto-Sleep Timer
    const timerCard = document.createElement('div');
    timerCard.className = 'glass-chip-card';
    timerCard.style.marginBottom = '12px';
    timerCard.style.background = 'linear-gradient(135deg, rgba(192, 132, 252, 0.15) 0%, rgba(20, 24, 38, 0.7) 100%)';

    const timerTitle = document.createElement('div');
    timerTitle.className = 'glass-chip-title-si';
    timerTitle.textContent = '⏱️ ස්වයංක්‍රීය නින්ද සහ පාඩම් කාලය (Auto-Sleep Timer)';

    const timerDesc = document.createElement('div');
    timerDesc.className = 'glass-chip-title-en';
    timerDesc.textContent = 'Mochi studies with you, then falls asleep after timeout (Default 10 min)';

    const statusBadge = document.createElement('div');
    statusBadge.className = 'study-timer-badge';
    sleepTimerBadgeRef = statusBadge;

    // Timer slider
    const sliderRow = document.createElement('div');
    sliderRow.className = 'control-row';
    sliderRow.style.marginTop = '10px';

    const labelRow = document.createElement('div');
    labelRow.className = 'control-label-row';

    const lbl = document.createElement('span');
    lbl.className = 'control-label';
    lbl.textContent = 'Auto-Sleep Timeout:';

    const valSpan = document.createElement('span');
    valSpan.className = 'control-val';
    const initMin = studySleepEngine ? studySleepEngine.getAutoSleepTimeout() : 10;
    valSpan.textContent = `${initMin} min (මිනිත්තු ${initMin})`;
    timeoutValSpanRef = valSpan;

    labelRow.appendChild(lbl);
    labelRow.appendChild(valSpan);

    const rangeInput = document.createElement('input');
    rangeInput.type = 'range';
    rangeInput.min = '1';
    rangeInput.max = '60';
    rangeInput.step = '1';
    rangeInput.value = String(initMin);
    timeoutRangeRef = rangeInput;

    rangeInput.addEventListener('input', () => {
      const mins = Number(rangeInput.value);
      valSpan.textContent = `${mins} min (මිනිත්තු ${mins})`;
      if (studySleepEngine) {
        studySleepEngine.setAutoSleepTimeout(mins);
      }
    });

    sliderRow.appendChild(labelRow);
    sliderRow.appendChild(rangeInput);

    // Quick Test Buttons
    const btnRow = document.createElement('div');
    btnRow.style.display = 'grid';
    btnRow.style.gridTemplateColumns = '1fr 1fr';
    btnRow.style.gap = '8px';
    btnRow.style.marginTop = '10px';

    const sleepNowBtn = document.createElement('button');
    sleepNowBtn.type = 'button';
    sleepNowBtn.className = 'glass-btn glass-btn-secondary';
    sleepNowBtn.style.padding = '8px 10px';
    sleepNowBtn.style.fontSize = '11.5px';
    sleepNowBtn.textContent = '😴 Sleep Now (නින්දට)';
    sleepNowBtn.addEventListener('click', () => {
      onChange('toggleSleep', true);
      if (studySleepEngine) studySleepEngine.triggerInstantSleep();
    });

    const sleepRandomBtn = document.createElement('button');
    sleepRandomBtn.type = 'button';
    const isSleepRandInit = Boolean(studySleepEngine && studySleepEngine.isRandomSleepMode && studySleepEngine.isRandomSleepMode());
    sleepRandomBtn.className = `glass-btn ${isSleepRandInit ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    sleepRandomBtn.style.padding = '8px 10px';
    sleepRandomBtn.style.fontSize = '11.5px';
    sleepRandomBtn.textContent = isSleepRandInit ? '🎲 Random Sleep: ON' : '🎲 Sleep Random';
    sleepRandomBtnRef = sleepRandomBtn;
    sleepRandomBtn.addEventListener('click', () => {
      const next = !(studySleepEngine && studySleepEngine.isRandomSleepMode && studySleepEngine.isRandomSleepMode());
      onChange('toggleSleepRandom', next);
    });

    const wakeUpBtn = document.createElement('button');
    wakeUpBtn.type = 'button';
    wakeUpBtn.className = 'glass-btn glass-btn-secondary';
    wakeUpBtn.style.padding = '8px 10px';
    wakeUpBtn.style.fontSize = '11.5px';
    wakeUpBtn.textContent = '⚡ Wake Up (අවදි වන්න)';
    wakeUpBtn.addEventListener('click', () => {
      onChange('toggleSleep', false);
      if (studySleepEngine) studySleepEngine.triggerWakeUp(false);
    });

    const wakeScaredBtn = document.createElement('button');
    wakeScaredBtn.type = 'button';
    wakeScaredBtn.className = 'glass-btn glass-btn-secondary';
    wakeScaredBtn.style.padding = '8px 10px';
    wakeScaredBtn.style.fontSize = '11.5px';
    wakeScaredBtn.textContent = '😱 Startle Awake! (බියෙන්)';
    wakeScaredBtn.addEventListener('click', () => {
      onChange('squeezeHold', true);
      setTimeout(() => onChange('squeezeHold', false), 200);
    });

    btnRow.appendChild(sleepNowBtn);
    btnRow.appendChild(sleepRandomBtn);
    btnRow.appendChild(wakeUpBtn);
    btnRow.appendChild(wakeScaredBtn);

    timerCard.appendChild(timerTitle);
    timerCard.appendChild(timerDesc);
    timerCard.appendChild(statusBadge);
    timerCard.appendChild(sliderRow);
    timerCard.appendChild(btnRow);
    panel.appendChild(timerCard);

    // Section 2: 20 Sleep Positions (English + Sinhala, default OFF)
    const posSecTitle = document.createElement('div');
    posSecTitle.className = 'ui-section-title';
    posSecTitle.textContent = '💤 20 Sleep Positions (නිදාගැනීමේ ඉරියව් 20)';
    posSecTitle.style.marginTop = '14px';
    panel.appendChild(posSecTitle);

    const posGrid = document.createElement('div');
    posGrid.className = 'glass-grid-2col';
    posGridRef = posGrid;

    const activePosId = studySleepEngine ? studySleepEngine.getCurrentSleepPositionId() : null;

    SLEEP_POSITIONS.forEach((pos, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `glass-chip-card ${pos.id === activePosId ? 'active' : ''}`;
      card.setAttribute('data-pos-id', pos.id);

      const titleSi = document.createElement('div');
      titleSi.className = 'glass-chip-title-si';
      titleSi.textContent = `${idx + 1}. ${pos.si}`;

      const titleEn = document.createElement('div');
      titleEn.className = 'glass-chip-title-en';
      titleEn.textContent = `${pos.en} · ${pos.onSeat ? 'On Seat' : 'Floor'}`;

      card.appendChild(titleSi);
      card.appendChild(titleEn);

      card.addEventListener('click', () => {
        const current = studySleepEngine ? studySleepEngine.getCurrentSleepPositionId() : null;
        const nextId = current === pos.id ? null : pos.id;
        posGrid.querySelectorAll('.glass-chip-card').forEach((c) => c.classList.remove('active'));
        if (nextId) {
          card.classList.add('active');
          if (studySleepEngine) studySleepEngine.setSleepPosition(nextId);
          onChange('toggleSleep', true);
          if (cuteAudioEngine) cuteAudioEngine.playChime('boop');
        } else {
          if (studySleepEngine) studySleepEngine.setSleepPosition(null);
          if (cuteAudioEngine) cuteAudioEngine.playChime('squeeze');
        }
      });

      posGrid.appendChild(card);
    });
    panel.appendChild(posGrid);

    // Section 3: 20 Sleep Styles (English + Sinhala, default OFF)
    const styleSecTitle = document.createElement('div');
    styleSecTitle.className = 'ui-section-title';
    styleSecTitle.textContent = '✨ 20 Sleep Styles (නිදාගැනීමේ විලාස 20 — 3D Zzz & Light)';
    styleSecTitle.style.marginTop = '18px';
    panel.appendChild(styleSecTitle);

    const styleGrid = document.createElement('div');
    styleGrid.className = 'glass-grid-2col';
    styleGridRef = styleGrid;

    const activeStyleId = studySleepEngine ? studySleepEngine.getCurrentSleepStyleId() : null;

    SLEEP_STYLES.forEach((st, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `glass-chip-card ${st.id === activeStyleId ? 'active' : ''}`;
      card.setAttribute('data-style-id', st.id);

      const titleSi = document.createElement('div');
      titleSi.className = 'glass-chip-title-si';

      const dot = document.createElement('span');
      dot.className = 'glass-style-badge';
      dot.style.background = st.zColor;
      dot.style.boxShadow = `0 0 6px ${st.zColor}`;

      const nameText = document.createTextNode(`${idx + 1}. ${st.si}`);
      titleSi.appendChild(dot);
      titleSi.appendChild(nameText);

      const titleEn = document.createElement('div');
      titleEn.className = 'glass-chip-title-en';
      titleEn.textContent = st.en;

      card.appendChild(titleSi);
      card.appendChild(titleEn);

      card.addEventListener('click', () => {
        const current = studySleepEngine ? studySleepEngine.getCurrentSleepStyleId() : null;
        const nextId = current === st.id ? null : st.id;
        styleGrid.querySelectorAll('.glass-chip-card').forEach((c) => c.classList.remove('active'));
        if (nextId) {
          card.classList.add('active');
          if (studySleepEngine) studySleepEngine.applySleepStyle(nextId);
          if (cuteAudioEngine) cuteAudioEngine.playChime('study_break');
        } else {
          if (studySleepEngine) studySleepEngine.applySleepStyle(null);
          if (cuteAudioEngine) cuteAudioEngine.playChime('squeeze');
        }
      });

      styleGrid.appendChild(card);
    });
    panel.appendChild(styleGrid);

    syncTimerBadges();
  }

  // --- TAB 2: 📚 පාඩම් සහ කියවීම (Study & Reading) ---
  function buildStudyTab(panel) {
    panel.replaceChildren();

    // Study toggle & session progress
    const studyHeader = document.createElement('div');
    studyHeader.className = 'glass-chip-card';
    studyHeader.style.marginBottom = '14px';

    const titleSi = document.createElement('div');
    titleSi.className = 'glass-chip-title-si';
    titleSi.textContent = '📖 පාඩම් සැසිය (Study & Reading Mode)';

    const titleEn = document.createElement('div');
    titleEn.className = 'glass-chip-title-en';
    titleEn.textContent = 'Mochi sits on rounded cushion holding open 3D book with 3 wire fingers';

    const studyTimerBadge = document.createElement('div');
    studyTimerBadge.className = 'study-timer-badge';
    studyTimerBadgeRef = studyTimerBadge;

    const toggleRow = document.createElement('div');
    toggleRow.style.display = 'grid';
    toggleRow.style.gridTemplateColumns = '1fr 1fr';
    toggleRow.style.gap = '7px';
    toggleRow.style.marginTop = '10px';

    const isStudyAllInit = Boolean(studySleepEngine && studySleepEngine.isStudyAllMode && studySleepEngine.isStudyAllMode());
    const isWriteInit = Boolean(studySleepEngine && studySleepEngine.isWritingMode && studySleepEngine.isWritingMode());

    const studyBtn = document.createElement('button');
    studyBtn.type = 'button';
    studyBtn.className = `glass-btn ${state.isStudying && !isStudyAllInit && !isWriteInit ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    studyBtn.style.padding = '8px 8px';
    studyBtn.style.fontSize = '11px';
    studyBtn.textContent = state.isStudying && !isStudyAllInit ? '📚 Study Active (පාඩම්)' : '▶ Study (පාඩම)';
    studyBtnRef = studyBtn;

    studyBtn.addEventListener('click', () => {
      const next = !state.isStudying || (studySleepEngine && studySleepEngine.isStudyAllMode && studySleepEngine.isStudyAllMode());
      onChange('toggleStudy', next);
    });

    const writeBtn = document.createElement('button');
    writeBtn.type = 'button';
    writeBtn.className = `glass-btn ${isWriteInit ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    writeBtn.style.padding = '8px 8px';
    writeBtn.style.fontSize = '11px';
    writeBtn.textContent = isWriteInit ? '✍️ Writing: ON (ලියමින්)' : '✍️ Write (ලියන්න)';
    writeBtnRef = writeBtn;

    writeBtn.addEventListener('click', () => {
      const curWrite = Boolean(studySleepEngine && studySleepEngine.isWritingMode && studySleepEngine.isWritingMode());
      onChange('toggleWrite', !curWrite);
    });

    const studyAllBtn = document.createElement('button');
    studyAllBtn.type = 'button';
    studyAllBtn.className = `glass-btn ${isStudyAllInit ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    studyAllBtn.style.padding = '8px 8px';
    studyAllBtn.style.fontSize = '11px';
    studyAllBtn.style.gridColumn = '1 / -1';
    studyAllBtn.textContent = isStudyAllInit ? '🎓 Study All Positions: ON' : '🎓 Study All Positions (සියලු ඉරියව්)';
    studyAllBtnRef = studyAllBtn;

    studyAllBtn.addEventListener('click', () => {
      const next = !(studySleepEngine && studySleepEngine.isStudyAllMode && studySleepEngine.isStudyAllMode());
      onChange('toggleStudyAll', next);
    });

    const flipPageBtn = document.createElement('button');
    flipPageBtn.type = 'button';
    flipPageBtn.className = 'glass-btn glass-btn-secondary';
    flipPageBtn.style.padding = '8px 8px';
    flipPageBtn.style.fontSize = '11px';
    flipPageBtn.style.gridColumn = '1 / -1';
    flipPageBtn.textContent = '📖 Flip Page · 3D Fold Physics (පිටු පෙරළන්න)';
    flipPageBtn.addEventListener('click', () => {
      onChange('flipPage', true);
    });

    toggleRow.appendChild(studyBtn);
    toggleRow.appendChild(writeBtn);
    toggleRow.appendChild(studyAllBtn);
    toggleRow.appendChild(flipPageBtn);
    studyHeader.appendChild(titleSi);
    studyHeader.appendChild(titleEn);
    studyHeader.appendChild(studyTimerBadge);
    studyHeader.appendChild(toggleRow);
    panel.appendChild(studyHeader);

    // Helper for Study/Reading/Writing card creation (default OFF + toggleable + wired to 3D rig)
    function createPoseCard(item, idx, attrName, getActiveId, setPoseId) {
      const card = document.createElement('button');
      card.type = 'button';
      const activeId = getActiveId();
      card.className = `glass-chip-card ${item.id === activeId ? 'active' : ''}`;
      card.setAttribute(attrName, item.id);

      const siDiv = document.createElement('div');
      siDiv.className = 'glass-chip-title-si';
      siDiv.textContent = `${idx + 1}. ${item.si}`;

      const enDiv = document.createElement('div');
      enDiv.className = 'glass-chip-title-en';
      enDiv.textContent = item.en;

      card.appendChild(siDiv);
      card.appendChild(enDiv);

      card.addEventListener('click', () => {
        const current = getActiveId();
        const nextId = current === item.id ? null : item.id;
        setPoseId(nextId);
        if (attrName === 'data-write-id') {
          onChange('toggleWrite', Boolean(nextId));
        } else if (nextId && !state.isStudying) {
          onChange('toggleStudy', true);
        }
        if (cuteAudioEngine) {
          cuteAudioEngine.playChime(nextId ? 'boop' : 'squeeze');
        }
      });
      return card;
    }

    // 12 Study Styles
    const sec1 = document.createElement('div');
    sec1.className = 'ui-section-title';
    sec1.textContent = '🎓 12 Study Styles (පාඩම් විලාස 12)';
    panel.appendChild(sec1);

    const grid1 = document.createElement('div');
    grid1.className = 'glass-grid-2col';
    studyGridRef = grid1;
    STUDY_STYLES.forEach((st, idx) => {
      const card = createPoseCard(
        st,
        idx,
        'data-study-id',
        () => (studySleepEngine ? studySleepEngine.getCurrentStudyStyleId() : null),
        (id) => studySleepEngine && studySleepEngine.setStudyStyle(id)
      );
      grid1.appendChild(card);
    });
    panel.appendChild(grid1);

    // 12 Reading Positions
    const sec2 = document.createElement('div');
    sec2.className = 'ui-section-title';
    sec2.style.marginTop = '16px';
    sec2.textContent = '📖 12 Reading Positions (කියවීමේ ඉරියව් 12)';
    panel.appendChild(sec2);

    const grid2 = document.createElement('div');
    grid2.className = 'glass-grid-2col';
    readGridRef = grid2;
    READING_POSITIONS.forEach((rp, idx) => {
      const card = createPoseCard(
        rp,
        idx,
        'data-read-id',
        () => (studySleepEngine ? studySleepEngine.getCurrentReadingPositionId() : null),
        (id) => studySleepEngine && studySleepEngine.setReadingPosition(id)
      );
      grid2.appendChild(card);
    });
    panel.appendChild(grid2);

    // 12 Writing Positions
    const sec3 = document.createElement('div');
    sec3.className = 'ui-section-title';
    sec3.style.marginTop = '16px';
    sec3.textContent = '✍️ 12 Writing Positions (ලිවීමේ ඉරියව් 12)';
    panel.appendChild(sec3);

    const grid3 = document.createElement('div');
    grid3.className = 'glass-grid-2col';
    writeGridRef = grid3;
    WRITING_POSITIONS.forEach((wp, idx) => {
      const card = createPoseCard(
        wp,
        idx,
        'data-write-id',
        () => (studySleepEngine ? studySleepEngine.getCurrentWritingPositionId() : null),
        (id) => studySleepEngine && studySleepEngine.setWritingPosition(id)
      );
      grid3.appendChild(card);
    });
    panel.appendChild(grid3);

    syncTimerBadges();
  }

  // --- TAB 3: 🎙️ කටහඬ වෙනස් කිරීම සහ Soundboard (Voice Changer & Soundboard) ---
  function buildVoiceTab(panel) {
    panel.replaceChildren();

    // 1. Live Voice Changer Controls
    const vcCard = document.createElement('div');
    vcCard.className = 'glass-chip-card';
    vcCard.style.marginBottom = '14px';

    const vcTitle = document.createElement('div');
    vcTitle.className = 'glass-chip-title-si';
    vcTitle.textContent = '🎙️ Real-Time Cute Voice Changer (කටහඬ වෙනස් කිරීම)';

    const vcDesc = document.createElement('div');
    vcDesc.className = 'glass-chip-title-en';
    vcDesc.textContent = 'Web Audio pitch shift, formant tuning & mouth shaking lip-sync';

    // Buttons: Toggle Voice Changer + Toggle Monitor
    const btnRow = document.createElement('div');
    btnRow.style.display = 'grid';
    btnRow.style.gridTemplateColumns = '1fr 1fr';
    btnRow.style.gap = '8px';
    btnRow.style.marginTop = '10px';

    const toggleVcBtn = document.createElement('button');
    toggleVcBtn.type = 'button';
    const vcActive = cuteAudioEngine ? cuteAudioEngine.isVoiceChangerActive() : false;
    toggleVcBtn.className = `glass-btn ${vcActive ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    toggleVcBtn.style.padding = '8px 8px';
    toggleVcBtn.style.fontSize = '11px';
    toggleVcBtn.textContent = vcActive ? '🎤 Voice Changer: ON (සක්‍රිය)' : '🎤 Voice Changer: OFF (අක්‍රිය)';

    const toggleMonBtn = document.createElement('button');
    toggleMonBtn.type = 'button';
    const monActive = cuteAudioEngine ? cuteAudioEngine.isMonitorEnabled() : false;
    toggleMonBtn.className = `glass-btn ${monActive ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    toggleMonBtn.style.padding = '8px 8px';
    toggleMonBtn.style.fontSize = '11px';
    toggleMonBtn.textContent = monActive ? '🎧 Hear Yourself: ON (ඇසෙනවා)' : '🎧 මගේ හඬ නැවත ඇසීම: OFF';

    toggleVcBtn.addEventListener('click', async () => {
      if (!cuteAudioEngine) return;
      if (cuteAudioEngine.isVoiceChangerActive()) {
        cuteAudioEngine.stopVoiceChanger();
        toggleVcBtn.className = 'glass-btn glass-btn-secondary';
        toggleVcBtn.textContent = '🎤 Voice Changer: OFF (අක්‍රිය)';
      } else {
        const ok = await cuteAudioEngine.startVoiceChanger();
        if (ok) {
          toggleVcBtn.className = 'glass-btn glass-btn-primary';
          toggleVcBtn.textContent = '🎤 Voice Changer: ON (සක්‍රිය)';
        }
      }
    });

    toggleMonBtn.addEventListener('click', () => {
      if (!cuteAudioEngine) return;
      const next = !cuteAudioEngine.isMonitorEnabled();
      cuteAudioEngine.setMonitorEnabled(next);
      toggleMonBtn.className = `glass-btn ${next ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      toggleMonBtn.textContent = next ? '🎧 Hear Yourself: ON (ඇසෙනවා)' : '🎧 මගේ හඬ නැවත ඇසීම: OFF';
    });

    btnRow.appendChild(toggleVcBtn);
    btnRow.appendChild(toggleMonBtn);

    // Live Voice Level Meter (pure DOM nodes, preserving #vc-level-pct & #vc-level-fill)
    const meterWrap = document.createElement('div');
    meterWrap.style.marginTop = '12px';

    const meterHeader = document.createElement('div');
    meterHeader.style.fontSize = '11px';
    meterHeader.style.color = 'rgba(240,244,255,0.7)';
    meterHeader.style.display = 'flex';
    meterHeader.style.justifyContent = 'space-between';

    const meterLbl = document.createElement('span');
    meterLbl.textContent = 'Live Lip-Sync Meter (සජීවී මුඛ චලන)';

    const meterPct = document.createElement('span');
    meterPct.id = 'vc-level-pct';
    meterPct.textContent = '0%';

    meterHeader.appendChild(meterLbl);
    meterHeader.appendChild(meterPct);

    const meterTrack = document.createElement('div');
    meterTrack.className = 'voice-level-meter';

    const meterFill = document.createElement('div');
    meterFill.id = 'vc-level-fill';
    meterFill.className = 'voice-level-fill';
    meterTrack.appendChild(meterFill);

    meterWrap.appendChild(meterHeader);
    meterWrap.appendChild(meterTrack);

    vcCard.appendChild(vcTitle);
    vcCard.appendChild(vcDesc);
    vcCard.appendChild(btnRow);
    vcCard.appendChild(meterWrap);
    panel.appendChild(vcCard);

    // Sliders: Pitch, Formant, Flutter
    const slidersSec = document.createElement('div');
    slidersSec.className = 'ui-section-title';
    slidersSec.textContent = '🎚️ Voice Tuning Sliders (හඬ සැකසුම්)';
    panel.appendChild(slidersSec);

    let presetsGridRef = null;
    function syncActivePresetHighlight() {
      if (!presetsGridRef || !cuteAudioEngine) return;
      const pid = cuteAudioEngine.getPresetId();
      presetsGridRef.querySelectorAll('.glass-chip-card').forEach((cardEl) => {
        cardEl.classList.toggle('active', cardEl.getAttribute('data-vc-preset') === pid);
      });
    }

    function createVoiceSliderRow(labelText, min, max, step, initVal, formatFn, onSlide) {
      const row = document.createElement('div');
      row.className = 'control-row';

      const lRow = document.createElement('div');
      lRow.className = 'control-label-row';

      const lbl = document.createElement('span');
      lbl.className = 'control-label';
      lbl.textContent = labelText;

      const valEl = document.createElement('span');
      valEl.className = 'control-val';
      valEl.textContent = formatFn(initVal);

      lRow.appendChild(lbl);
      lRow.appendChild(valEl);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(initVal);

      input.addEventListener('input', () => {
        const v = Number(input.value);
        valEl.textContent = formatFn(v);
        onSlide(v);
        syncActivePresetHighlight();
      });

      row.appendChild(lRow);
      row.appendChild(input);
      panel.appendChild(row);
      return { input, valEl, formatFn };
    }

    const pitchCtrl = createVoiceSliderRow(
      'Pitch Shift (හඬේ උස් පහත් බව)',
      0.5,
      2.5,
      0.05,
      cuteAudioEngine ? cuteAudioEngine.getPitch() : 1.6,
      (v) => `${v.toFixed(2)}x`,
      (v) => cuteAudioEngine && cuteAudioEngine.setPitch(v, true)
    );

    const formantCtrl = createVoiceSliderRow(
      'Formant / Brightness (හඬේ සිහින් හා හුරුබුහුටි බව)',
      0.6,
      2.2,
      0.05,
      cuteAudioEngine ? cuteAudioEngine.getFormant() : 1.4,
      (v) => v.toFixed(2),
      (v) => cuteAudioEngine && cuteAudioEngine.setFormant(v, true)
    );

    const flutterCtrl = createVoiceSliderRow(
      'Chirp / Flutter (කුරුලු පැටවෙකුගේ මෙන් සියුම් කම්පනය)',
      0.0,
      1.0,
      0.02,
      cuteAudioEngine ? cuteAudioEngine.getFlutter() : 0.15,
      (v) => `${Math.round(v * 100)}%`,
      (v) => cuteAudioEngine && cuteAudioEngine.setFlutter(v, true)
    );

    // 8 Cute Voice Presets (default OFF, click again to clear)
    const presetsSec = document.createElement('div');
    presetsSec.className = 'ui-section-title';
    presetsSec.style.marginTop = '16px';
    presetsSec.textContent = '🎭 8 Cute Voice Presets (හුරුබුහුටි හඬ විලාස 8)';
    panel.appendChild(presetsSec);

    const presetsGrid = document.createElement('div');
    presetsGrid.className = 'glass-grid-2col';
    presetsGridRef = presetsGrid;
    const activePresetId = cuteAudioEngine ? cuteAudioEngine.getPresetId() : null;

    VOICE_CHANGER_PRESETS.forEach((p) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `glass-chip-card ${p.id === activePresetId ? 'active' : ''}`;
      card.setAttribute('data-vc-preset', p.id);

      const siDiv = document.createElement('div');
      siDiv.className = 'glass-chip-title-si';
      siDiv.textContent = p.nameSi;

      const enDiv = document.createElement('div');
      enDiv.className = 'glass-chip-title-en';
      enDiv.textContent = p.nameEn;

      card.appendChild(siDiv);
      card.appendChild(enDiv);

      card.addEventListener('click', () => {
        const current = cuteAudioEngine ? cuteAudioEngine.getPresetId() : null;
        const nextId = current === p.id ? null : p.id;
        presetsGrid.querySelectorAll('.glass-chip-card').forEach((c) => c.classList.remove('active'));
        if (nextId) {
          card.classList.add('active');
        }
        if (cuteAudioEngine) {
          cuteAudioEngine.applyPreset(nextId);
          pitchCtrl.input.value = String(cuteAudioEngine.getPitch());
          pitchCtrl.valEl.textContent = pitchCtrl.formatFn(cuteAudioEngine.getPitch());
          formantCtrl.input.value = String(cuteAudioEngine.getFormant());
          formantCtrl.valEl.textContent = formantCtrl.formatFn(cuteAudioEngine.getFormant());
          flutterCtrl.input.value = String(cuteAudioEngine.getFlutter());
          flutterCtrl.valEl.textContent = flutterCtrl.formatFn(cuteAudioEngine.getFlutter());
          cuteAudioEngine.playChime(nextId ? 'boop' : 'squeeze');
        }
      });
      presetsGrid.appendChild(card);
    });
    panel.appendChild(presetsGrid);

    // Voice Recorder & Saved Soundboard
    const sbSec = document.createElement('div');
    sbSec.className = 'ui-section-title';
    sbSec.style.marginTop = '18px';
    sbSec.textContent = '🎹 සුරැකි හඬ එකතුව සහ පටිගත කිරීම (Soundboard & Recorder · Keys 1–9)';
    panel.appendChild(sbSec);

    // Custom Clip Name + Effect vs Raw toggle
    const recConfigRow = document.createElement('div');
    recConfigRow.className = 'glass-inline-controls';

    const clipNameInput = document.createElement('input');
    clipNameInput.type = 'text';
    clipNameInput.className = 'glass-input-field glass-mini-input';
    clipNameInput.placeholder = 'හඬට නමක් දෙන්න / Clip name...';

    const recModeBtn = document.createElement('button');
    recModeBtn.type = 'button';
    const withFxInit = cuteAudioEngine ? cuteAudioEngine.isRecordWithEffect() : true;
    recModeBtn.className = `glass-btn ${withFxInit ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
    recModeBtn.style.padding = '8px 10px';
    recModeBtn.style.fontSize = '11px';
    recModeBtn.style.flex = '0 0 auto';
    recModeBtn.textContent = withFxInit ? '🎛 Record Effect: ON (පෙරහන)' : '🎤 Record Raw Mic (සාමාන්‍ය)';

    recModeBtn.addEventListener('click', () => {
      if (!cuteAudioEngine) return;
      const next = !cuteAudioEngine.isRecordWithEffect();
      cuteAudioEngine.setRecordWithEffect(next);
      recModeBtn.className = `glass-btn ${next ? 'glass-btn-primary' : 'glass-btn-secondary'}`;
      recModeBtn.textContent = next ? '🎛 Record Effect: ON (පෙරහන)' : '🎤 Record Raw Mic (සාමාන්‍ය)';
    });

    recConfigRow.appendChild(clipNameInput);
    recConfigRow.appendChild(recModeBtn);
    panel.appendChild(recConfigRow);

    // Record Start/Stop button row
    const recRow = document.createElement('div');
    recRow.style.display = 'flex';
    recRow.style.gap = '8px';
    recRow.style.marginBottom = '12px';

    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'glass-btn glass-btn-secondary';
    recBtn.style.fontSize = '12px';
    recBtn.textContent = '⏺ හඬ පටිගත කරන්න (Start Recording)';

    recBtn.addEventListener('click', async () => {
      if (!cuteAudioEngine) return;
      if (cuteAudioEngine.isRecording()) {
        recBtn.textContent = 'Processing...';
        await cuteAudioEngine.stopRecording(clipNameInput.value.trim());
        clipNameInput.value = '';
        recBtn.className = 'glass-btn glass-btn-secondary';
        recBtn.textContent = '⏺ හඬ පටිගත කරන්න (Start Recording)';
        renderSoundboardList();
      } else {
        const useEffect = cuteAudioEngine.isRecordWithEffect();
        const ok = await cuteAudioEngine.startRecording(useEffect);
        if (ok) {
          recBtn.className = 'glass-btn glass-btn-primary';
          recBtn.textContent = '⏹ නවතන්න සහ සුරකින්න (Stop & Save)';
        }
      }
    });

    recRow.appendChild(recBtn);
    panel.appendChild(recRow);

    // List of clips
    const sbList = document.createElement('div');
    sbList.id = 'soundboard-list-wrap';
    panel.appendChild(sbList);

    function renderSoundboardList() {
      sbList.replaceChildren();
      if (!cuteAudioEngine) return;
      const clips = cuteAudioEngine.getClips();

      clips.forEach((clip) => {
        const row = document.createElement('div');
        row.className = 'soundboard-item-row';

        const left = document.createElement('div');
        left.style.display = 'flex';
        left.style.alignItems = 'center';
        left.style.minWidth = '0';

        if (clip.hotkey) {
          const badge = document.createElement('span');
          badge.className = 'soundboard-key-badge';
          badge.textContent = clip.hotkey;
          badge.title = `ඉක්මන් යතුර "${clip.hotkey}" · Hotkey "${clip.hotkey}"`;
          left.appendChild(badge);
        }

        const info = document.createElement('div');
        info.style.minWidth = '0';
        const infoSi = document.createElement('div');
        infoSi.style.fontSize = '12px';
        infoSi.style.fontWeight = '600';
        infoSi.style.color = '#ffffff';
        infoSi.textContent = clip.nameSi || clip.nameEn;

        const infoEn = document.createElement('div');
        infoEn.style.fontSize = '10px';
        infoEn.style.color = 'rgba(240,244,255,0.6)';
        infoEn.textContent = clip.nameEn;

        info.appendChild(infoSi);
        info.appendChild(infoEn);
        left.appendChild(info);

        const actions = document.createElement('div');
        actions.className = 'soundboard-actions';

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'soundboard-btn-icon';
        playBtn.title = 'වාදනය කරන්න (Play with Lip-Sync)';
        playBtn.textContent = '▶ Play';
        playBtn.addEventListener('click', () => {
          cuteAudioEngine.playSoundboardClip(clip.id, () => {
            playBtn.classList.remove('active');
          });
          playBtn.classList.add('active');
        });

        const loopBtn = document.createElement('button');
        loopBtn.type = 'button';
        loopBtn.className = `soundboard-btn-icon ${clip.loop ? 'active' : ''}`;
        loopBtn.title = 'නැවත නැවත වාදනය (Loop)';
        loopBtn.textContent = '🔁 Loop';
        loopBtn.addEventListener('click', () => {
          const isLoop = cuteAudioEngine.toggleClipLoop(clip.id);
          loopBtn.classList.toggle('active', isLoop);
        });

        actions.appendChild(playBtn);
        actions.appendChild(loopBtn);

        if (clip.type === 'recording' || clip.dataUrl || clip.hasRecordedAudio) {
          const wavBtn = document.createElement('button');
          wavBtn.type = 'button';
          wavBtn.className = 'soundboard-btn-icon';
          wavBtn.title = 'හඬ ගොනුව බාගත කරන්න (.wav)';
          wavBtn.textContent = '⬇ .wav';
          wavBtn.addEventListener('click', () => {
            cuteAudioEngine.downloadClipAsWav(clip.id);
          });
          actions.appendChild(wavBtn);

          if (clip.dataUrl) {
            const dlBtn = document.createElement('a');
            dlBtn.href = clip.dataUrl;
            dlBtn.download = `${(clip.nameEn || 'mochi_voice').replace(/\s+/g, '_')}.webm`;
            dlBtn.className = 'soundboard-btn-icon';
            dlBtn.title = 'හඬ ගොනුව බාගත කරන්න (.webm)';
            dlBtn.textContent = '⬇ .webm';
            actions.appendChild(dlBtn);
          }

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'soundboard-btn-icon';
          delBtn.title = 'මකා දමන්න (Delete)';
          delBtn.textContent = '✕';
          delBtn.addEventListener('click', () => {
            cuteAudioEngine.deleteClip(clip.id);
            renderSoundboardList();
          });
          actions.appendChild(delBtn);
        }

        row.appendChild(left);
        row.appendChild(actions);
        sbList.appendChild(row);
      });
    }

    if (cuteAudioEngine && cuteAudioEngine.onClipsLoaded) {
      cuteAudioEngine.onClipsLoaded(renderSoundboardList);
    }
    renderSoundboardList();
  }

  // --- TAB 4: 💬 වචන සහ හුරුබුහුටි කතා (100+ Cute Phrases & Words) ---
  function buildWordsTab(panel) {
    panel.replaceChildren();

    // Good Morning reaction banner
    const gmCard = document.createElement('div');
    gmCard.className = 'glass-chip-card';
    gmCard.style.marginBottom = '12px';
    gmCard.style.background = 'linear-gradient(135deg, rgba(254, 215, 170, 0.2) 0%, rgba(20, 24, 38, 0.7) 100%)';

    const gmSi = document.createElement('div');
    gmSi.className = 'glass-chip-title-si';
    gmSi.textContent = '☀️ "Good Morning" → "Gum moring~!" හුරුබුහුටි ප්‍රතිචාරය';

    const gmEn = document.createElement('div');
    gmEn.className = 'glass-chip-title-en';
    gmEn.textContent = 'When you say "good morning", Mochi greets with "Gum moring~!" and shaking mouth!';

    const gmTestBtn = document.createElement('button');
    gmTestBtn.type = 'button';
    gmTestBtn.className = 'glass-btn glass-btn-primary';
    gmTestBtn.style.marginTop = '10px';
    gmTestBtn.style.padding = '8px 14px';
    gmTestBtn.style.fontSize = '12px';
    gmTestBtn.textContent = '▶ Say "Gum moring~!" Now (අසන්න)';
    gmTestBtn.addEventListener('click', () => {
      if (cuteAudioEngine) {
        cuteAudioEngine.playProceduralPhrase(1);
      }
      onChange('showSpeechPhrase', CUTE_VOICE_PHRASES[0]);
    });

    gmCard.appendChild(gmSi);
    gmCard.appendChild(gmEn);
    gmCard.appendChild(gmTestBtn);
    panel.appendChild(gmCard);

    // Search bar
    const searchBox = document.createElement('div');
    searchBox.className = 'glass-search-box';

    const searchIcon = document.createElement('span');
    searchIcon.className = 'glass-search-icon';
    searchIcon.textContent = '🔍';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'glass-search-input';
    searchInput.placeholder = 'Search 105 phrases by word, mood, or සිංහල...';

    searchBox.appendChild(searchIcon);
    searchBox.appendChild(searchInput);
    panel.appendChild(searchBox);

    // Mood filter pills
    const moodFilterRow = document.createElement('div');
    moodFilterRow.style.display = 'flex';
    moodFilterRow.style.gap = '6px';
    moodFilterRow.style.overflowX = 'auto';
    moodFilterRow.style.marginBottom = '12px';
    moodFilterRow.style.scrollbarWidth = 'none';

    const moods = ['all', 'happy', 'sleepy', 'study', 'love', 'scared', 'sinhala'];
    const moodLabels = {
      all: 'All (සියල්ල)',
      happy: 'Happy (සතුටු)',
      sleepy: 'Sleepy (නිදිමත)',
      study: 'Study (පාඩම්)',
      love: 'Love (ආදරය)',
      scared: 'Scared (බිය වූ)',
      sinhala: 'සිංහල'
    };
    let activeMood = 'all';

    moods.forEach((m) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `glass-tab-btn ${m === activeMood ? 'active' : ''}`;
      pill.textContent = moodLabels[m];
      pill.addEventListener('click', () => {
        activeMood = m;
        moodFilterRow.querySelectorAll('.glass-tab-btn').forEach((b) => b.classList.remove('active'));
        pill.classList.add('active');
        renderPhrasesList();
      });
      moodFilterRow.appendChild(pill);
    });
    panel.appendChild(moodFilterRow);

    // Phrases container
    const phrasesContainer = document.createElement('div');
    phrasesContainer.style.display = 'flex';
    phrasesContainer.style.flexDirection = 'column';
    phrasesContainer.style.gap = '6px';
    panel.appendChild(phrasesContainer);

    function renderPhrasesList() {
      phrasesContainer.replaceChildren();
      const q = searchInput.value.toLowerCase().trim();

      const filtered = CUTE_VOICE_PHRASES.filter((p) => {
        if (activeMood === 'sinhala' && !p.trigger.includes('sinhala') && !p.si.includes('මිතුරේ') && p.id < 56) {
          return false;
        }
        if (activeMood !== 'all' && activeMood !== 'sinhala') {
          if (activeMood === 'happy' && p.mood !== 'happy') return false;
          if (activeMood === 'sleepy' && p.mood !== 'sleepy') return false;
          if (activeMood === 'scared' && p.mood !== 'scared') return false;
          if (activeMood === 'study' && !p.trigger.includes('study') && !p.trigger.includes('read') && !p.trigger.includes('book')) return false;
          if (activeMood === 'love' && !p.trigger.includes('love') && !p.trigger.includes('cute') && !p.trigger.includes('hug')) return false;
        }
        if (!q) return true;
        return p.text.toLowerCase().includes(q) || p.si.toLowerCase().includes(q) || p.trigger.toLowerCase().includes(q);
      });

      filtered.forEach((p) => {
        const row = document.createElement('div');
        row.className = 'soundboard-item-row';
        row.style.cursor = 'pointer';

        const info = document.createElement('div');

        const pSi = document.createElement('div');
        pSi.style.fontSize = '12px';
        pSi.style.fontWeight = '600';
        pSi.style.color = '#ffffff';
        pSi.textContent = p.si;

        const pText = document.createElement('div');
        pText.style.fontSize = '11px';
        pText.style.color = 'rgba(240,244,255,0.7)';
        pText.textContent = p.text;

        const pMeta = document.createElement('div');
        pMeta.style.fontSize = '9.5px';
        pMeta.style.color = 'rgba(255,143,177,0.85)';
        pMeta.style.marginTop = '2px';
        pMeta.textContent = `Keyword: "${p.trigger}" · Mood: ${p.mood}`;

        info.appendChild(pSi);
        info.appendChild(pText);
        info.appendChild(pMeta);

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'soundboard-btn-icon';
        playBtn.textContent = '🔊 Talk';

        row.addEventListener('click', () => {
          if (cuteAudioEngine) {
            cuteAudioEngine.playProceduralPhrase(p.id);
          }
          onChange('showSpeechPhrase', p);
        });

        row.appendChild(info);
        row.appendChild(playBtn);
        phrasesContainer.appendChild(row);
      });
    }

    searchInput.addEventListener('input', renderPhrasesList);
    renderPhrasesList();
  }

  // --- TAB 5: 🌟 සියලු Built-In විකල්ප 270 (All 270 Built-In Options) ---
  function buildOptionsTab(panel) {
    panel.replaceChildren();

    // User constraint note banner: "make thm buid in option not turn on, use full glassui"
    const infoCard = document.createElement('div');
    infoCard.className = 'glass-chip-card';
    infoCard.style.marginBottom = '12px';

    const infoSi = document.createElement('div');
    infoSi.className = 'glass-chip-title-si';
    infoSi.textContent = '🌟 9 Built-In Categories · 30 Options Each (270 Total)';

    const infoEn = document.createElement('div');
    infoEn.className = 'glass-chip-title-en';
    infoEn.textContent = 'All built-in options default to OFF/neutral. Search & toggle any option below!';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'glass-btn glass-btn-secondary glass-reset-btn';
    resetBtn.textContent = '🔄 Reset All Options to OFF (සියල්ල නිවා දමන්න)';
    resetBtn.addEventListener('click', () => {
      activeOptionsMap.clear();
      onChange('resetBuiltInOptions', true);
      renderCategories();
      if (cuteAudioEngine) cuteAudioEngine.playChime('squeeze');
    });

    infoCard.appendChild(infoSi);
    infoCard.appendChild(infoEn);
    infoCard.appendChild(resetBtn);
    panel.appendChild(infoCard);

    // Search bar across all 270 options
    const searchBox = document.createElement('div');
    searchBox.className = 'glass-search-box';

    const searchIcon = document.createElement('span');
    searchIcon.className = 'glass-search-icon';
    searchIcon.textContent = '🔍';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'glass-search-input';
    searchInput.placeholder = 'Search across all 270 built-in options in English or සිංහල...';

    searchBox.appendChild(searchIcon);
    searchBox.appendChild(searchInput);
    panel.appendChild(searchBox);

    const accordionsContainer = document.createElement('div');
    panel.appendChild(accordionsContainer);

    function renderCategories() {
      accordionsContainer.replaceChildren();
      const q = searchInput.value.toLowerCase().trim();

      BUILT_IN_CATEGORIES.forEach((cat, cIdx) => {
        const matchingOptions = cat.options.filter((opt) => {
          if (!q) return true;
          return opt.en.toLowerCase().includes(q) || opt.si.toLowerCase().includes(q) || opt.desc.toLowerCase().includes(q);
        });

        if (q && matchingOptions.length === 0) return;

        const acc = document.createElement('div');
        acc.className = 'glass-accordion';

        const header = document.createElement('div');
        header.className = 'glass-accordion-header';

        const title = document.createElement('div');
        title.className = 'glass-accordion-title';

        const iconSpan = document.createElement('span');
        iconSpan.textContent = cat.icon;
        const nameSpan = document.createElement('span');
        nameSpan.textContent = `${cat.si} (${cat.en})`;
        title.appendChild(iconSpan);
        title.appendChild(nameSpan);

        const activeCountInCat = matchingOptions.reduce((sum, opt) => sum + (activeOptionsMap.get(opt.id) ? 1 : 0), 0);
        const countBadge = document.createElement('span');
        countBadge.className = 'glass-accordion-count';
        countBadge.textContent = activeCountInCat > 0
          ? `${activeCountInCat}/${matchingOptions.length} ON`
          : `${matchingOptions.length} Options`;

        header.appendChild(title);
        header.appendChild(countBadge);

        const body = document.createElement('div');
        body.className = 'glass-accordion-body';
        // Auto-expand if searching, or keep first open
        body.style.display = q || cIdx === 0 ? 'grid' : 'none';

        header.addEventListener('click', () => {
          body.style.display = body.style.display === 'none' ? 'grid' : 'none';
        });

        matchingOptions.forEach((opt) => {
          const pill = document.createElement('button');
          pill.type = 'button';
          const isActive = activeOptionsMap.get(opt.id) || false;
          pill.className = `glass-opt-pill ${isActive ? 'active' : ''}`;
          pill.setAttribute('data-opt-id', opt.id);

          const label = document.createElement('div');
          label.style.textAlign = 'left';

          const optSi = document.createElement('div');
          optSi.style.fontWeight = '600';
          optSi.style.color = '#ffffff';
          optSi.textContent = `${opt.index}. ${opt.si}`;

          const optEn = document.createElement('div');
          optEn.style.fontSize = '10px';
          optEn.style.color = 'rgba(240,244,255,0.65)';
          optEn.textContent = opt.si === opt.en ? opt.desc : `${opt.en} · ${opt.desc}`;

          label.appendChild(optSi);
          label.appendChild(optEn);

          const dot = document.createElement('span');
          dot.className = 'glass-opt-pill-status';

          pill.appendChild(label);
          pill.appendChild(dot);

          pill.addEventListener('click', () => {
            const next = !activeOptionsMap.get(opt.id);
            const isSingleSelect = cat.selectionMode === 'single' || cat.key === 'fur_styles';
            if (next && isSingleSelect) {
              cat.options.forEach((sib) => {
                if (sib.id !== opt.id) activeOptionsMap.delete(sib.id);
              });
              body.querySelectorAll('.glass-opt-pill').forEach((pEl) => {
                if (pEl.getAttribute('data-opt-id') !== opt.id) {
                  pEl.classList.remove('active');
                }
              });
            }
            activeOptionsMap.set(opt.id, next);
            pill.classList.toggle('active', next);

            const nowActive = matchingOptions.reduce((sum, o) => sum + (activeOptionsMap.get(o.id) ? 1 : 0), 0);
            countBadge.textContent = nowActive > 0
              ? `${nowActive}/${matchingOptions.length} ON`
              : `${matchingOptions.length} Options`;

            onChange('toggleBuiltInOption', { option: opt, active: next });
            if (cuteAudioEngine) {
              cuteAudioEngine.playChime(next ? 'boop' : 'squeeze');
            }
          });

          body.appendChild(pill);
        });

        acc.appendChild(header);
        acc.appendChild(body);
        accordionsContainer.appendChild(acc);
      });
    }

    searchInput.addEventListener('input', renderCategories);
    renderCategories();
  }

  return {
    buildSleepTab,
    buildStudyTab,
    buildVoiceTab,
    buildWordsTab,
    buildOptionsTab,
    syncStudyState,
    getActiveOption: (id) => activeOptionsMap.get(id) || false
  };
}
