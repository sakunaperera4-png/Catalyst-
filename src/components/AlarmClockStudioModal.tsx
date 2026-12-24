import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlarmClock,
  BellOff,
  Clock,
  Music2,
  Plus,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  deleteCustomAlarmAudio,
  formatTime24To12,
  listCustomAlarmAudios,
  saveCustomAlarmAudio,
  type CatalystAlarm,
  type CustomAlarmAudioMeta,
} from '../data/alarms';
import type { Track } from '../data/musicData';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

interface AlarmClockStudioModalProps {
  open: boolean;
  alarms: CatalystAlarm[];
  tracks: Track[];
  onSaveAlarms: (alarms: CatalystAlarm[]) => void;
  onTestAlarm: (alarm: CatalystAlarm) => void;
  onClose: () => void;
}

export const AlarmClockStudioModal: React.FC<AlarmClockStudioModalProps> = ({
  open,
  alarms,
  tracks,
  onSaveAlarms,
  onTestAlarm,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(() => alarms[0]?.id || '');
  const [customAudios, setCustomAudios] = useState<CustomAlarmAudioMeta[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    listCustomAlarmAudios().then(setCustomAudios).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!alarms.some((a) => a.id === selectedId) && alarms[0]) {
      setSelectedId(alarms[0].id);
    }
  }, [alarms, selectedId]);

  if (!open) return null;

  const selected = alarms.find((a) => a.id === selectedId) || alarms[0] || null;

  const updateSelected = (patch: Partial<CatalystAlarm>) => {
    if (!selected) return;
    onSaveAlarms(alarms.map((a) => (a.id === selected.id ? { ...a, ...patch } : a)));
  };

  const addNewAlarm = () => {
    const newAlarm: CatalystAlarm = {
      id: `alarm-${Date.now()}`,
      time24: '06:45',
      label: 'New Song Alarm',
      enabled: true,
      repeatDays: [1, 2, 3, 4, 5],
      snoozeMin: 9,
      fadeInSec: 15,
      maxRingMinutes: 15,
      songSource: tracks[0] ? 'library' : 'chime',
      songId: tracks[0]?.id,
      songTitle: tracks[0]?.title || 'Catalyst Aurora Long Chime',
      startOffsetSec: 0,
      loopFullSong: true,
    };
    onSaveAlarms([newAlarm, ...alarms]);
    setSelectedId(newAlarm.id);
  };

  const deleteAlarm = (id: string) => {
    const next = alarms.filter((a) => a.id !== id);
    onSaveAlarms(next);
    if (selectedId === id && next[0]) setSelectedId(next[0].id);
  };

  const handleUploadLongSong = async (file: File) => {
    try {
      const meta = await saveCustomAlarmAudio(file);
      const list = await listCustomAlarmAudios();
      setCustomAudios(list);
      updateSelected({
        songSource: 'custom-file',
        customAudioId: meta.id,
        customAudioName: meta.name,
        songTitle: meta.name.replace(/\.[^/.]+$/, ''),
        loopFullSong: true,
      });
    } catch {
      // ignore upload error
    }
  };

  const handleDeleteCustomAudio = async (id: string) => {
    await deleteCustomAlarmAudio(id);
    const list = await listCustomAlarmAudios();
    setCustomAudios(list);
    if (selected?.customAudioId === id) {
      updateSelected({
        songSource: 'chime',
        customAudioId: undefined,
        customAudioName: undefined,
        songTitle: 'Catalyst Aurora Long Chime',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-transparent flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        onClick={(e) => e.stopPropagation()}
        className="semii-carved-card w-full max-w-4xl max-h-[88vh] rounded-[28px] overflow-hidden flex flex-col text-white shadow-[0_32px_90px_rgba(0,0,0,0.72)]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center text-amber-200">
              <AlarmClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-[17px] font-extrabold tracking-tight">
                Catalyst Alarm Clocks &amp; Long-Song Studio
              </h2>
              <p className="text-[11.5px] text-white/65">
                Wake up to full-length songs, custom audio uploads, gradual fade-in &amp; snooze control
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={addNewAlarm}
              className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[12px] font-bold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>New Alarm</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Alarm Studio"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[290px_1fr] overflow-hidden">
          {/* Left Alarm List */}
          <div className="border-b md:border-b-0 md:border-r border-white/12 p-3 space-y-2 overflow-y-auto soundbeats-scroll">
            {alarms.length === 0 && (
              <div className="rounded-2xl bg-white/6 border border-white/12 p-5 text-center text-[12px] text-white/65">
                No alarms yet. Click New Alarm to schedule one.
              </div>
            )}
            {alarms.map((alarm) => {
              const { display, period } = formatTime24To12(alarm.time24);
              const active = selected?.id === alarm.id;
              return (
                <div
                  key={alarm.id}
                  onClick={() => setSelectedId(alarm.id)}
                  className={`rounded-2xl p-3 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-400/18 border-emerald-300/55'
                      : 'bg-white/6 border-white/12 hover:bg-white/12'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-display font-extrabold tabular-nums">
                        {display}
                      </span>
                      <span className="text-[11px] font-bold text-white/70">{period}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={alarm.enabled}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        onSaveAlarms(
                          alarms.map((a) =>
                            a.id === alarm.id ? { ...a, enabled: e.target.checked } : a
                          )
                        );
                      }}
                      className="w-4 h-4 accent-emerald-400 cursor-pointer"
                    />
                  </div>
                  <div className="text-[12px] font-semibold text-white truncate mt-1">
                    {alarm.label}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1 text-[10.5px] text-white/60">
                    <span className="truncate flex items-center gap-1">
                      <Music2 className="w-3 h-3 text-emerald-300 shrink-0" />
                      <span className="truncate">{alarm.songTitle}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteAlarm(alarm.id);
                      }}
                      aria-label={`Delete ${alarm.label}`}
                      className="p-1 rounded hover:bg-rose-500/25 text-white/50 hover:text-rose-200"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Alarm Customizer */}
          <div className="p-4 sm:p-5 overflow-y-auto soundbeats-scroll space-y-4">
            {selected ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="rounded-2xl bg-white/8 border border-white/14 p-3 space-y-1.5">
                    <span className="text-[11px] font-bold text-white/70 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Alarm Time</span>
                    </span>
                    <input
                      type="time"
                      value={selected.time24}
                      onChange={(e) => updateSelected({ time24: e.target.value })}
                      className="w-full h-10 rounded-xl bg-slate-950/60 border border-white/20 px-3 text-lg font-display font-bold text-white outline-none focus:border-emerald-300"
                    />
                  </label>
                  <label className="rounded-2xl bg-white/8 border border-white/14 p-3 space-y-1.5">
                    <span className="text-[11px] font-bold text-white/70">Alarm Label</span>
                    <input
                      type="text"
                      value={selected.label}
                      onChange={(e) => updateSelected({ label: e.target.value })}
                      placeholder="Morning Focus..."
                      className="w-full h-10 rounded-xl bg-slate-950/60 border border-white/20 px-3 text-[13px] font-semibold text-white outline-none focus:border-emerald-300"
                    />
                  </label>
                </div>

                {/* Repeat Days */}
                <div className="rounded-2xl bg-white/8 border border-white/14 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold">Repeat Schedule</span>
                    <button
                      type="button"
                      onClick={() => updateSelected({ repeatDays: [0, 1, 2, 3, 4, 5, 6] })}
                      className="text-[11px] text-emerald-300 hover:underline font-semibold"
                    >
                      Every day
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((day, idx) => {
                      const active = selected.repeatDays.includes(idx);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? selected.repeatDays.filter((d) => d !== idx)
                              : [...selected.repeatDays, idx].sort((a, b) => a - b);
                            updateSelected({ repeatDays: next });
                          }}
                          className={`py-2 rounded-xl text-[11.5px] font-bold border transition-colors ${
                            active
                              ? 'bg-emerald-400 text-emerald-950 border-transparent'
                              : 'bg-white/6 border-white/12 text-white/70 hover:bg-white/12'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Long-Song Sound Selector */}
                <div className="rounded-2xl bg-white/8 border border-white/14 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[12.5px] font-bold flex items-center gap-1.5">
                        <Music2 className="w-4 h-4 text-emerald-300" />
                        <span>Full Long Song &amp; Audio Source</span>
                      </div>
                      <div className="text-[11px] text-white/60">
                        Active: <span className="text-emerald-200 font-semibold">{selected.songTitle}</span>
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadLongSong(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-[11.5px] font-bold flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Long Song (.mp3/.wav)</span>
                    </button>
                  </div>

                  {/* Library + Uploaded Songs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto soundbeats-scroll pr-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelected({
                          songSource: 'chime',
                          songId: undefined,
                          customAudioId: undefined,
                          songTitle: 'Catalyst Aurora Long Chime',
                        })
                      }
                      className={`px-3 py-2 rounded-xl border text-left text-[11.5px] ${
                        selected.songSource === 'chime'
                          ? 'bg-emerald-400/20 border-emerald-300/60 font-bold'
                          : 'bg-white/6 border-white/12 text-white/80 hover:bg-white/12'
                      }`}
                    >
                      <div className="truncate">Catalyst Aurora Long Chime</div>
                      <div className="text-[10px] text-white/55">Built-in Harmonic Pad</div>
                    </button>

                    {customAudios.map((ca) => {
                      const isSel =
                        selected.songSource === 'custom-file' && selected.customAudioId === ca.id;
                      return (
                        <div
                          key={ca.id}
                          onClick={() =>
                            updateSelected({
                              songSource: 'custom-file',
                              customAudioId: ca.id,
                              customAudioName: ca.name,
                              songTitle: ca.name.replace(/\.[^/.]+$/, ''),
                            })
                          }
                          className={`px-3 py-2 rounded-xl border text-left text-[11.5px] cursor-pointer flex items-center justify-between gap-1.5 ${
                            isSel
                              ? 'bg-emerald-400/20 border-emerald-300/60 font-bold'
                              : 'bg-white/6 border-white/12 text-white/80 hover:bg-white/12'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate">{ca.name}</div>
                            <div className="text-[10px] text-amber-200/85">
                              Custom Long Song ({(ca.sizeBytes / (1024 * 1024)).toFixed(1)} MB)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomAudio(ca.id);
                            }}
                            className="p-1 rounded hover:bg-rose-500/30 text-white/60 hover:text-rose-200 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}

                    {tracks.map((tr) => {
                      const isSel = selected.songSource === 'library' && selected.songId === tr.id;
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() =>
                            updateSelected({
                              songSource: 'library',
                              songId: tr.id,
                              songTitle: `${tr.title} — ${tr.artist}`,
                            })
                          }
                          className={`px-3 py-2 rounded-xl border text-left text-[11.5px] ${
                            isSel
                              ? 'bg-emerald-400/20 border-emerald-300/60 font-bold'
                              : 'bg-white/6 border-white/12 text-white/80 hover:bg-white/12'
                          }`}
                        >
                          <div className="truncate">{tr.title}</div>
                          <div className="text-[10px] text-white/55 truncate">
                            {tr.artist} · {tr.durationLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Playback Timing & Fade Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10 text-[11px]">
                    <label className="space-y-1">
                      <div className="flex justify-between">
                        <span>Fade-In Volume</span>
                        <span className="font-mono text-emerald-300">{selected.fadeInSec}s</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        step={5}
                        value={selected.fadeInSec}
                        onChange={(e) => updateSelected({ fadeInSec: Number(e.target.value) })}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between">
                        <span>Max Song Ring</span>
                        <span className="font-mono text-sky-300">{selected.maxRingMinutes} min</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={30}
                        value={selected.maxRingMinutes}
                        onChange={(e) => updateSelected({ maxRingMinutes: Number(e.target.value) })}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between">
                        <span>Start Offset</span>
                        <span className="font-mono text-amber-300">{selected.startOffsetSec}s</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={120}
                        step={5}
                        value={selected.startOffsetSec}
                        onChange={(e) => updateSelected({ startOffsetSec: Number(e.target.value) })}
                        className="w-full accent-amber-300 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11.5px]">
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/6 border border-white/10 cursor-pointer">
                      <span>Loop Full Long Song Until Dismissed</span>
                      <input
                        type="checkbox"
                        checked={selected.loopFullSong}
                        onChange={(e) => updateSelected({ loopFullSong: e.target.checked })}
                        className="w-4 h-4 accent-emerald-400"
                      />
                    </label>
                    <label className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/6 border border-white/10">
                      <span>Snooze Length</span>
                      <select
                        value={selected.snoozeMin}
                        onChange={(e) => updateSelected({ snoozeMin: Number(e.target.value) })}
                        className="rounded-lg bg-slate-900 border border-white/20 px-2 py-0.5 text-white"
                      >
                        <option value={5}>5 min</option>
                        <option value={9}>9 min</option>
                        <option value={15}>15 min</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onTestAlarm(selected)}
                    className="px-4 py-2 rounded-xl bg-white/14 hover:bg-white/24 border border-white/22 text-[12px] font-bold flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-300" />
                    <span>Test Long-Song Alarm Now</span>
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

interface RingingAlarmOverlayProps {
  alarm: CatalystAlarm | null;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const RingingAlarmOverlay: React.FC<RingingAlarmOverlayProps> = ({
  alarm,
  onSnooze,
  onDismiss,
}) => {
  return (
    <AnimatePresence>
      {alarm && (
        <motion.div
          initial={{ opacity: 0, y: -18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className="fixed top-14 left-1/2 -translate-x-1/2 z-[90] w-[360px] max-w-[92vw] rounded-[28px] bg-slate-950/92 backdrop-blur-3xl border border-rose-300/45 p-5 text-white shadow-[0_26px_80px_rgba(0,0,0,0.78)] space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/25 border border-rose-300/45 flex items-center justify-center text-rose-200 animate-bounce shrink-0">
              <AlarmClock className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                Alarm Ringing
              </div>
              <div className="text-lg font-display font-extrabold truncate">{alarm.label}</div>
              <div className="text-[11.5px] text-white/70 truncate flex items-center gap-1">
                <Music2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="truncate">{alarm.songTitle}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onSnooze}
              className="py-2.5 rounded-2xl bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/45 text-amber-100 text-[12.5px] font-bold"
            >
              Snooze {alarm.snoozeMin}m
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="py-2.5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-lg"
            >
              <BellOff className="w-4 h-4" />
              <span>Dismiss</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
