// studySleepEngine.js — Behavior and timing engine for Mochi-Puff:
// - Auto-sleep after study timeout (default 10 min, user configurable 1-60 min)
// - Dynamic wake-up & study & falling asleep cycles
// - 20 Sleep Positions & 20 Sleep Styles manager (neutral / OFF on startup)
// - 12 Study Styles, 12 Reading Positions, 12 Writing Positions forwarding to 3D rig

import {
  SLEEP_POSITIONS,
  SLEEP_STYLES,
  STUDY_STYLES,
  READING_POSITIONS,
  WRITING_POSITIONS
} from './optionsData.js';

export function createStudySleepEngine({ creature, moodEffects, furSystem, keyLight, rimLight, hemiLight }) {
  // Config
  let autoSleepTimeoutMinutes = 10.0; // Default 10 minutes
  let autoSleepEnabled = true;
  let periodicWakeEnabled = true;

  // State (all built-in positions/styles start unselected / neutral)
  let studyElapsedTime = 0.0;
  let isStudyTimerRunning = false;
  let currentStudyStage = 'idle'; // 'idle' | 'reading' | 'drowsy' | 'falling' | 'asleep' | 'waking'
  let fallStageTimer = 0.0;

  let currentSleepPositionId = null;
  let currentSleepStyleId = null;
  let currentStudyStyleId = null;
  let currentReadingPositionId = null;
  let currentWritingPositionId = null;

  // Wake / Sleep loop timer + Study All & Random Sleep auto-cyclers + Timer Presets
  let periodicWakeTimer = 0.0;
  let wakeDurationRemaining = 0.0;
  let onStateChangeCallback = null;

  let isStudyAllMode = false;
  let studyAllStepIndex = 0;
  let studyAllElapsed = 0.0;
  let isWritingMode = false;

  let isRandomSleepMode = false;
  let randomSleepElapsed = 0.0;

  let activeTimerPreset = null;
  let timerPresetRemaining = 0.0;
  let onTimerCueCallback = null;

  // Saved baseline light/fur colors before temporary sleep-style tinting
  let savedBaselineLights = null;

  function captureBaselineLights() {
    if (savedBaselineLights) return;
    savedBaselineLights = {
      keyColor: keyLight ? keyLight.color.getHex() : 0xfff7ed,
      hemiGround: hemiLight ? hemiLight.groundColor.getHex() : 0x1e1b4b,
      tipColor: (furSystem && furSystem.sharedUniforms && furSystem.sharedUniforms.uTipColor)
        ? furSystem.sharedUniforms.uTipColor.value.getHex()
        : 0xff9ec7
    };
  }

  function restoreBaselineLights() {
    if (!savedBaselineLights) return;
    if (keyLight) keyLight.color.setHex(savedBaselineLights.keyColor);
    if (hemiLight) hemiLight.groundColor.setHex(savedBaselineLights.hemiGround);
    if (furSystem && furSystem.sharedUniforms && furSystem.sharedUniforms.uTipColor) {
      furSystem.sharedUniforms.uTipColor.value.setHex(savedBaselineLights.tipColor);
    }
    savedBaselineLights = null;
  }

  function clearSavedBaselineLights() {
    savedBaselineLights = null;
  }

  function notifyChange() {
    if (onStateChangeCallback) onStateChangeCallback();
  }

  function setAutoSleepTimeout(minutes) {
    autoSleepTimeoutMinutes = Math.max(0.5, Math.min(60.0, Number(minutes) || 10.0));
    notifyChange();
  }

  function getAutoSleepTimeout() {
    return autoSleepTimeoutMinutes;
  }

  function setAutoSleepEnabled(val) {
    autoSleepEnabled = Boolean(val);
  }

  function setPeriodicWakeEnabled(val) {
    periodicWakeEnabled = Boolean(val);
  }

  function syncStudyConfigToCreature() {
    if (!creature || !creature.setStudyPoseConfig) return;
    const studyStyle = currentStudyStyleId
      ? STUDY_STYLES.find((s) => s.id === currentStudyStyleId) || null
      : null;
    const readingPos = currentReadingPositionId
      ? READING_POSITIONS.find((r) => r.id === currentReadingPositionId) || null
      : null;
    const writingPos = currentWritingPositionId
      ? WRITING_POSITIONS.find((w) => w.id === currentWritingPositionId) || null
      : null;
    creature.setStudyPoseConfig({ studyStyle, readingPos, writingPos });
  }

  function applyStudyAllStep(idx) {
    const sIdx = idx % STUDY_STYLES.length;
    const rIdx = idx % READING_POSITIONS.length;
    const wIdx = idx % WRITING_POSITIONS.length;
    currentStudyStyleId = STUDY_STYLES[sIdx].id;
    currentReadingPositionId = READING_POSITIONS[rIdx].id;
    currentWritingPositionId = WRITING_POSITIONS[wIdx].id;
    syncStudyConfigToCreature();
    const shouldWrite = idx % 2 === 1;
    isWritingMode = shouldWrite;
    if (creature && creature.setWriting) {
      creature.setWriting(shouldWrite);
    }
  }

  function startStudySession() {
    isRandomSleepMode = false;
    restoreBaselineLights();
    isStudyTimerRunning = true;
    studyElapsedTime = 0.0;
    fallStageTimer = 0.0;
    currentStudyStage = 'reading';
    periodicWakeTimer = 0.0;
    wakeDurationRemaining = 0.0;
    syncStudyConfigToCreature();
    creature.setStudying(true);
    if (creature.setWriting) {
      creature.setWriting(isWritingMode);
    }
    if (creature.setExternalStudyStage) {
      creature.setExternalStudyStage('reading');
    }
    notifyChange();
  }

  function stopStudySession() {
    isStudyTimerRunning = false;
    isStudyAllMode = false;
    isWritingMode = false;
    currentStudyStage = 'idle';
    fallStageTimer = 0.0;
    if (creature.setWriting) creature.setWriting(false);
    creature.setStudying(false);
    restoreBaselineLights();
    notifyChange();
  }

  function startStudyAllPositions() {
    isRandomSleepMode = false;
    isStudyAllMode = true;
    studyAllElapsed = 0.0;
    applyStudyAllStep(studyAllStepIndex);
    studyAllStepIndex = (studyAllStepIndex + 1) % STUDY_STYLES.length;
    restoreBaselineLights();
    isStudyTimerRunning = true;
    studyElapsedTime = 0.0;
    fallStageTimer = 0.0;
    currentStudyStage = 'reading';
    periodicWakeTimer = 0.0;
    wakeDurationRemaining = 0.0;
    creature.setStudying(true);
    if (creature.setWriting) {
      creature.setWriting(isWritingMode);
    }
    if (creature.setExternalStudyStage) {
      creature.setExternalStudyStage('reading');
    }
    notifyChange();
  }

  function stopStudyAllPositions() {
    isStudyAllMode = false;
    isWritingMode = false;
    if (creature.setWriting) creature.setWriting(false);
    notifyChange();
  }

  function setWritingMode(enabled) {
    const next = Boolean(enabled);
    isWritingMode = next;
    if (next) {
      isRandomSleepMode = false;
      isStudyAllMode = false;
      restoreBaselineLights();
      if (!isStudyTimerRunning || currentStudyStage === 'asleep' || currentStudyStage === 'falling' || currentStudyStage === 'idle') {
        isStudyTimerRunning = true;
        studyElapsedTime = 0.0;
        fallStageTimer = 0.0;
        currentStudyStage = 'reading';
        periodicWakeTimer = 0.0;
        wakeDurationRemaining = 0.0;
        creature.setStudying(true);
        if (creature.setExternalStudyStage) {
          creature.setExternalStudyStage('reading');
        }
      }
      syncStudyConfigToCreature();
      if (creature.setWriting) creature.setWriting(true);
    } else {
      if (creature.setWriting) creature.setWriting(false);
    }
    notifyChange();
  }

  function pickRandomSleepPosition() {
    if (!SLEEP_POSITIONS.length) return null;
    let pool = SLEEP_POSITIONS;
    if (SLEEP_POSITIONS.length > 1 && currentSleepPositionId) {
      pool = SLEEP_POSITIONS.filter((p) => p.id !== currentSleepPositionId);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    currentSleepPositionId = chosen.id;
    if (creature.setSleepPoseConfig) {
      creature.setSleepPoseConfig(chosen);
    }
    return chosen;
  }

  function startRandomSleep() {
    isStudyAllMode = false;
    isStudyTimerRunning = false;
    isRandomSleepMode = true;
    randomSleepElapsed = 0.0;
    const chosen = pickRandomSleepPosition();
    currentStudyStage = 'asleep';
    creature.setStudying(false);
    creature.setSleeping(true);
    creature.animState.sleepWeight = 1.0;
    if (currentSleepStyleId) {
      applySleepStyle(currentSleepStyleId);
    }
    notifyChange();
    return chosen;
  }

  function stopRandomSleep() {
    isRandomSleepMode = false;
    notifyChange();
  }

  function setSleepPosition(positionId) {
    if (!positionId) {
      currentSleepPositionId = null;
      if (creature.setSleepPoseConfig) {
        creature.setSleepPoseConfig(null);
      }
      notifyChange();
      return null;
    }
    const pos = SLEEP_POSITIONS.find((p) => p.id === positionId) || null;
    currentSleepPositionId = pos ? pos.id : null;
    if (creature.setSleepPoseConfig) {
      creature.setSleepPoseConfig(pos);
    }
    notifyChange();
    return pos;
  }

  function applySleepStyle(styleId) {
    if (!styleId) {
      currentSleepStyleId = null;
      if (moodEffects && moodEffects.updateZzzAppearance) {
        moodEffects.updateZzzAppearance('#bae6fd', 'rgba(125, 211, 252, 0.85)', 1.0);
      }
      restoreBaselineLights();
      notifyChange();
      return null;
    }

    const style = SLEEP_STYLES.find((s) => s.id === styleId) || null;
    if (!style) return null;
    currentSleepStyleId = style.id;

    // Update 3D Floating "Zzz" color and glow in moodEffects
    if (moodEffects && moodEffects.updateZzzAppearance) {
      moodEffects.updateZzzAppearance(style.zColor, style.glowColor, style.zScale);
    }

    // Apply subtle lighting tint while asleep (or previewing a sleep style)
    if (creature.isSleeping() || currentStudyStage === 'asleep' || currentStudyStage === 'falling') {
      captureBaselineLights();
      if (keyLight && style.lightColor) {
        keyLight.color.set(style.lightColor);
      }
      if (hemiLight && style.ambientLight) {
        hemiLight.groundColor.set(style.ambientLight);
      }
      if (furSystem && furSystem.sharedUniforms && furSystem.sharedUniforms.uTipColor) {
        furSystem.sharedUniforms.uTipColor.value.set(style.zColor);
      }
    }

    notifyChange();
    return style;
  }

  function setStudyStyle(styleId) {
    currentStudyStyleId = styleId || null;
    syncStudyConfigToCreature();
    notifyChange();
  }

  function setReadingPosition(posId) {
    currentReadingPositionId = posId || null;
    syncStudyConfigToCreature();
    notifyChange();
  }

  function setWritingPosition(posId) {
    currentWritingPositionId = posId || null;
    syncStudyConfigToCreature();
    if (currentWritingPositionId) {
      setWritingMode(true);
    } else {
      isWritingMode = false;
      if (creature.setWriting) creature.setWriting(false);
      notifyChange();
    }
  }

  function startTimerPreset(preset) {
    if (!preset) {
      activeTimerPreset = null;
      timerPresetRemaining = 0.0;
      notifyChange();
      return;
    }
    activeTimerPreset = preset;
    const mins = preset.value && preset.value.mins ? Number(preset.value.mins) : 25;
    timerPresetRemaining = Math.max(5, mins * 60.0);
    notifyChange();
  }

  function clearTimerPreset() {
    activeTimerPreset = null;
    timerPresetRemaining = 0.0;
    notifyChange();
  }

  function triggerInstantSleep(positionId = null) {
    if (positionId) {
      setSleepPosition(positionId);
    }
    isStudyAllMode = false;
    isStudyTimerRunning = false;
    isWritingMode = false;
    currentStudyStage = 'asleep';
    if (creature.setWriting) creature.setWriting(false);
    creature.setSleeping(true);
    creature.animState.sleepWeight = 1.0;
    if (currentSleepStyleId) {
      applySleepStyle(currentSleepStyleId);
    }
    notifyChange();
  }

  function triggerWakeUp(scared = false) {
    isRandomSleepMode = false;
    restoreBaselineLights();
    if (scared) {
      isStudyAllMode = false;
      isStudyTimerRunning = false;
      currentStudyStage = 'idle';
      creature.triggerTouch({ isBoop: true });
    } else {
      currentStudyStage = isStudyTimerRunning ? 'waking' : 'reading';
      creature.setSleeping(false);
      creature.setStudying(true);
      if (creature.setExternalStudyStage) {
        creature.setExternalStudyStage('reading');
      }
      creature.animState.sleepWeight = 0.0;
      wakeDurationRemaining = 25.0 + Math.random() * 20.0;
    }
    notifyChange();
  }

  function update(dt) {
    // Active built-in timer preset countdown (Pomodoro / Focus / Break alerts)
    if (activeTimerPreset && timerPresetRemaining > 0) {
      timerPresetRemaining = Math.max(0.0, timerPresetRemaining - dt);
      if (timerPresetRemaining <= 0.0) {
        const finished = activeTimerPreset;
        activeTimerPreset = null;
        if (onTimerCueCallback) onTimerCueCallback(finished);
        notifyChange();
      }
    }

    // Random Sleep Pose Cycling across all 20 positions
    if (isRandomSleepMode) {
      if (!creature.isSleeping() || creature.animState.scaredTimer > 0.05) {
        isRandomSleepMode = false;
        notifyChange();
      } else {
        randomSleepElapsed += dt;
        if (randomSleepElapsed >= 6.5) {
          randomSleepElapsed = 0.0;
          pickRandomSleepPosition();
          notifyChange();
        }
      }
    }

    if (!isStudyTimerRunning) return;

    // If startled awake externally (poke/squeeze), exit study timer cleanly
    if (creature.animState.scaredTimer > 0.05 && currentStudyStage !== 'idle') {
      isStudyTimerRunning = false;
      isStudyAllMode = false;
      currentStudyStage = 'idle';
      restoreBaselineLights();
      notifyChange();
      return;
    }

    // Study All Positions mode: smoothly cycle all 12 Study Styles, 12 Reading Positions & 12 Writing Positions
    if (isStudyAllMode) {
      studyAllElapsed += dt;
      if (studyAllElapsed >= 4.2) {
        studyAllElapsed = 0.0;
        applyStudyAllStep(studyAllStepIndex);
        studyAllStepIndex = (studyAllStepIndex + 1) % STUDY_STYLES.length;
        notifyChange();
      }
      if (currentStudyStage !== 'reading') {
        currentStudyStage = 'reading';
        creature.setStudying(true);
        if (creature.setExternalStudyStage) creature.setExternalStudyStage('reading');
        notifyChange();
      }
      return;
    }

    if (!autoSleepEnabled) {
      if (currentStudyStage !== 'reading') {
        currentStudyStage = 'reading';
        creature.setStudying(true);
        if (creature.setExternalStudyStage) creature.setExternalStudyStage('reading');
        notifyChange();
      }
      return;
    }

    studyElapsedTime += dt;
    const timeoutSeconds = autoSleepTimeoutMinutes * 60.0;

    // Stage 1: Reading normally until 85% of timeout
    if (studyElapsedTime < timeoutSeconds * 0.85) {
      if (currentStudyStage !== 'reading' && currentStudyStage !== 'waking') {
        currentStudyStage = 'reading';
        creature.setStudying(true);
        if (creature.setExternalStudyStage) creature.setExternalStudyStage('reading');
        restoreBaselineLights();
        notifyChange();
      }
    }
    // Stage 2: Drowsy nodding off (85% to 100% of timeout)
    else if (studyElapsedTime < timeoutSeconds) {
      if (currentStudyStage !== 'drowsy') {
        currentStudyStage = 'drowsy';
        if (creature.setExternalStudyStage) creature.setExternalStudyStage('drowsy');
        notifyChange();
      }
    }
    // Stage 3: Auto-Sleep timeout reached! Fall asleep (with optional periodic wake-up & study cycle)
    else {
      if (currentStudyStage === 'drowsy' || currentStudyStage === 'reading') {
        currentStudyStage = 'falling';
        fallStageTimer = 0.0;
        if (creature.setExternalStudyStage) creature.setExternalStudyStage('falling');
        notifyChange();
      } else if (currentStudyStage === 'falling') {
        fallStageTimer += dt;
        if (fallStageTimer >= 0.68) {
          currentStudyStage = 'asleep';
          periodicWakeTimer = 0.0;
          if (creature.setExternalStudyStage) creature.setExternalStudyStage('asleep_off_seat');
          if (currentSleepStyleId) {
            applySleepStyle(currentSleepStyleId);
          }
          notifyChange();
        }
      } else if (currentStudyStage === 'asleep') {
        if (periodicWakeEnabled) {
          periodicWakeTimer += dt;
          if (periodicWakeTimer >= 36.0) {
            // Wake back up to sit on seat and study briefly before dozing off again!
            periodicWakeTimer = 0.0;
            currentStudyStage = 'waking';
            wakeDurationRemaining = 18.0 + Math.random() * 12.0;
            restoreBaselineLights();
            creature.setStudying(true);
            if (creature.setExternalStudyStage) creature.setExternalStudyStage('reading');
            creature.startSpeaking(1.3, 'sleepy');
            if (moodEffects && moodEffects.playCuteVoicePhrase) {
              moodEffects.playCuteVoicePhrase(5, 'sleepy');
            }
            notifyChange();
          }
        }
      } else if (currentStudyStage === 'waking') {
        wakeDurationRemaining -= dt;
        if (wakeDurationRemaining <= 0) {
          currentStudyStage = 'falling';
          fallStageTimer = 0.0;
          if (creature.setExternalStudyStage) creature.setExternalStudyStage('falling');
          notifyChange();
        }
      }
    }
  }

  function getTimerProgress() {
    if (activeTimerPreset) {
      const total = Math.max(5, ((activeTimerPreset.value && activeTimerPreset.value.mins) || 25) * 60);
      const mins = Math.floor(timerPresetRemaining / 60);
      const secs = Math.floor(timerPresetRemaining % 60);
      return {
        elapsed: total - timerPresetRemaining,
        total,
        remaining: timerPresetRemaining,
        formattedRemaining: `${mins}:${secs < 10 ? '0' : ''}${secs}`,
        percentage: Math.min(100, Math.round(((total - timerPresetRemaining) / total) * 100)),
        stage: currentStudyStage,
        presetLabel: activeTimerPreset.en
      };
    }
    const timeoutSeconds = autoSleepTimeoutMinutes * 60.0;
    const remaining = Math.max(0, timeoutSeconds - studyElapsedTime);
    const mins = Math.floor(remaining / 60);
    const secs = Math.floor(remaining % 60);
    return {
      elapsed: studyElapsedTime,
      total: timeoutSeconds,
      remaining,
      formattedRemaining: `${mins}:${secs < 10 ? '0' : ''}${secs}`,
      percentage: Math.min(100, Math.round((studyElapsedTime / timeoutSeconds) * 100)),
      stage: currentStudyStage,
      presetLabel: null
    };
  }

  function onStateChange(cb) {
    onStateChangeCallback = cb;
  }

  function onTimerCue(cb) {
    onTimerCueCallback = cb;
  }

  return {
    startStudySession,
    stopStudySession,
    startStudyAllPositions,
    stopStudyAllPositions,
    isStudyAllMode: () => isStudyAllMode,
    setWritingMode,
    isWritingMode: () => isWritingMode,
    startRandomSleep,
    stopRandomSleep,
    pickRandomSleepPosition,
    isRandomSleepMode: () => isRandomSleepMode,
    isStudyTimerRunning: () => isStudyTimerRunning,
    setAutoSleepTimeout,
    getAutoSleepTimeout,
    setAutoSleepEnabled,
    setPeriodicWakeEnabled,
    startTimerPreset,
    clearTimerPreset,
    getActiveTimerPreset: () => activeTimerPreset,
    onTimerCue,
    getTimerProgress,
    setSleepPosition,
    applySleepStyle,
    setStudyStyle,
    setReadingPosition,
    setWritingPosition,
    triggerInstantSleep,
    triggerWakeUp,
    clearSavedBaselineLights,
    restoreBaselineLights,
    getCurrentSleepPositionId: () => currentSleepPositionId,
    getCurrentSleepStyleId: () => currentSleepStyleId,
    getCurrentStudyStyleId: () => currentStudyStyleId,
    getCurrentReadingPositionId: () => currentReadingPositionId,
    getCurrentWritingPositionId: () => currentWritingPositionId,
    getCurrentStudyStage: () => currentStudyStage,
    isReadingDozingZzz: () => Boolean(currentReadingPositionId === 'dozing_reading' && creature.isStudying()),
    update,
    onStateChange
  };
}
