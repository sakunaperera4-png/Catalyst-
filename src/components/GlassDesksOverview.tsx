import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Columns2,
  Layers,
  Maximize2,
  Plus,
  X,
} from 'lucide-react';
import type { ActiveMacApp } from './MacShellBar';
import { CroppedAppIcon } from './CroppedAppIcon';

export type SplitRatio = 'single' | '50-50' | '65-35';

export interface VirtualDesk {
  id: string;
  name: string;
  splitRatio: SplitRatio;
  primaryApp: ActiveMacApp;
  secondaryApp: ActiveMacApp | null;
}

interface AppMetaCard {
  id: ActiveMacApp;
  name: string;
  subtitle: string;
}

interface GlassDesksOverviewProps {
  desks: VirtualDesk[];
  activeDeskId: string;
  openApps: ActiveMacApp[];
  recentApps: ActiveMacApp[];
  appSubtitles: Record<ActiveMacApp, string>;
  onSelectDesk: (deskId: string) => void;
  onAddDesk: () => void;
  onRemoveDesk: (deskId: string) => void;
  onSetSplitLayout: (ratio: SplitRatio) => void;
  onSwapSplitPanes: () => void;
  onOpenAppFull: (app: ActiveMacApp) => void;
  onSnapAppLeft: (app: ActiveMacApp) => void;
  onSnapAppRight: (app: ActiveMacApp) => void;
  onCloseApp: (app: ActiveMacApp) => void;
  onCloseOverview: () => void;
}

export const GlassDesksOverview: React.FC<GlassDesksOverviewProps> = ({
  desks,
  activeDeskId,
  openApps,
  recentApps,
  appSubtitles,
  onSelectDesk,
  onAddDesk,
  onRemoveDesk,
  onSetSplitLayout,
  onSwapSplitPanes,
  onOpenAppFull,
  onSnapAppLeft,
  onSnapAppRight,
  onCloseApp,
  onCloseOverview,
}) => {
  const activeDesk = desks.find((d) => d.id === activeDeskId) || desks[0];

  const allApps: AppMetaCard[] = [
    { id: 'music', name: 'Catalyst Music', subtitle: appSubtitles.music },
    { id: 'video', name: 'Catalyst Video', subtitle: appSubtitles.video },
    { id: 'photos', name: 'Catalyst Photos', subtitle: appSubtitles.photos || 'Camera & Gallery' },
    { id: 'pdf', name: 'Catalyst Docs', subtitle: appSubtitles.pdf },
    { id: 'browser', name: 'Catalyst Web', subtitle: appSubtitles.browser },
    { id: 'zen-ring', name: 'Zen Focus Ring', subtitle: appSubtitles['zen-ring'] || 'Inline Pomodoro & Zen Stage' },
    { id: 'study', name: '24×7 Study OS', subtitle: appSubtitles.study },
    { id: 'calculator', name: 'Glass Calculator', subtitle: appSubtitles.calculator },
    { id: 'notes', name: 'Quick Notes', subtitle: appSubtitles.notes },
    { id: 'precision-clock', name: 'Precision Dial', subtitle: appSubtitles['precision-clock'] || 'World Clock & Timer' },
    { id: 'settings', name: 'OS Settings', subtitle: appSubtitles.settings },
  ];

  const orderedApps = [
    ...recentApps.map((id) => allApps.find((a) => a.id === id)).filter((a): a is AppMetaCard => Boolean(a)),
    ...allApps.filter((a) => !recentApps.includes(a.id)),
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-transparent backdrop-blur-md flex flex-col p-4 sm:p-6 overflow-y-auto soundbeats-scroll"
      onClick={onCloseOverview}
    >
      <div
        className="w-full max-w-[1260px] mx-auto my-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Row: Task View & Virtual Desks Bar */}
        <div className="semii-carved-card rounded-[26px] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 text-white mr-2">
              <Layers className="w-4 h-4 text-sky-300" />
              <span className="font-display text-sm font-bold tracking-tight">
                Task View · Multitask &amp; Virtual Desks
              </span>
            </div>
            {desks.map((desk) => {
              const isCurrent = desk.id === activeDesk.id;
              return (
                <div
                  key={desk.id}
                  onClick={() => onSelectDesk(desk.id)}
                  className={`group flex items-center gap-2 px-3.5 py-2 rounded-2xl border cursor-pointer transition-all ${
                    isCurrent
                      ? 'bg-white/24 border-sky-300/75 text-white shadow-lg'
                      : 'bg-white/8 hover:bg-white/15 border-white/12 text-white/75'
                  }`}
                >
                  <span className="text-[12.5px] font-semibold">{desk.name}</span>
                  <span className="text-[10.5px] text-white/65">
                    {desk.splitRatio === 'single' ? 'Single' : desk.splitRatio}
                  </span>
                  {desks.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveDesk(desk.id);
                      }}
                      className="opacity-60 hover:opacity-100 text-white/70 hover:text-rose-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={onAddDesk}
              className="px-3 py-2 rounded-2xl bg-white/12 hover:bg-white/22 border border-white/15 text-[12px] font-semibold text-white flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Desk</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCloseOverview}
            className="px-4 py-1.5 rounded-full bg-white text-slate-950 text-[12px] font-bold hover:bg-sky-50"
          >
            Done
          </button>
        </div>

        {/* Windows-Like Multitask Gesture & Snap Assist Bar */}
        <div className="semii-carved-card rounded-[22px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[12.5px] text-white/90">
              <Columns2 className="w-4 h-4 text-sky-300" />
              <span className="font-semibold">Snap Assist ({activeDesk.name}):</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-white/65">
              <span>3-Finger Swipe Up / Bottom Pill / Alt+Tab → Task View</span>
              <span>·</span>
              <span>3-Finger Left/Right or Ctrl+Alt+←/→ → Switch Virtual Desks</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'single', label: 'Single Window' },
                { id: '50-50', label: '50 / 50 Split' },
                { id: '65-35', label: '65 / 35 Split' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetSplitLayout(opt.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-colors ${
                  activeDesk.splitRatio === opt.id
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-white/10 hover:bg-white/18 text-white/85'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {activeDesk.splitRatio !== 'single' && (
              <button
                type="button"
                onClick={onSwapSplitPanes}
                className="px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-[12px] font-medium text-white flex items-center gap-1.5"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Swap Panes</span>
              </button>
            )}
          </div>
        </div>

        {/* Carved Frosted Glass Cards for Recent & Open Apps */}
        <div>
          <h3 className="font-display text-sm font-bold text-white/85 mb-3 px-1">
            Open Windows &amp; Snap Assist Targets
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {orderedApps.map((app) => {
              const isOpen = openApps.includes(app.id);
              const isLeft = activeDesk.primaryApp === app.id;
              const isRight =
                activeDesk.splitRatio !== 'single' && activeDesk.secondaryApp === app.id;
              return (
                <div
                  key={app.id}
                  className={`semii-carved-card rounded-[24px] p-4 flex flex-col justify-between gap-4 transition-all ${
                    isLeft || isRight ? 'ring-1 ring-emerald-300/70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CroppedAppIcon
                        iconKey={app.id}
                        alt={app.name}
                        className="w-11 h-11 rounded-[14px] shadow-lg"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[14.5px] font-bold text-white truncate">
                          {app.name}
                        </div>
                        <div className="text-[11.5px] text-white/65 truncate">
                          {app.subtitle}
                        </div>
                      </div>
                    </div>

                    {isOpen && (
                      <button
                        type="button"
                        onClick={() => onCloseApp(app.id)}
                        title={`Close ${app.name}`}
                        className="w-7 h-7 rounded-full bg-white/10 hover:bg-rose-500/40 text-white/75 hover:text-white flex items-center justify-center shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Carved Mini Preview Frame + Quick Snap Actions */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/12">
                    <span className="text-[11px] text-white/60">
                      {isLeft && activeDesk.splitRatio !== 'single'
                        ? 'Left Pane'
                        : isRight
                        ? 'Right Pane'
                        : isOpen
                        ? 'Open'
                        : 'Closed'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSnapAppLeft(app.id);
                          onCloseOverview();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/24 text-[11px] font-medium text-white"
                      >
                        Snap Left
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSnapAppRight(app.id);
                          onCloseOverview();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/24 text-[11px] font-medium text-white"
                      >
                        Snap Right
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAppFull(app.id);
                          onCloseOverview();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>Open</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
