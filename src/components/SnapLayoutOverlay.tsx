import React from 'react';
import { LayoutGrid, X } from 'lucide-react';

export type WindowSnapZone =
  | 'default'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'maximize';

export function getSnapZoneClass(zone: WindowSnapZone): string {
  switch (zone) {
    case 'left':
      return 'fixed top-10 left-2 bottom-[78px] w-[calc(50%-0.75rem)] z-20';
    case 'right':
      return 'fixed top-10 right-2 bottom-[78px] w-[calc(50%-0.75rem)] z-20';
    case 'top':
      return 'fixed top-10 left-2 right-2 h-[calc(50%-3.2rem)] z-20';
    case 'bottom':
      return 'fixed bottom-[78px] left-2 right-2 h-[calc(50%-3.2rem)] z-20';
    case 'top-left':
      return 'fixed top-10 left-2 w-[calc(50%-0.75rem)] h-[calc(50%-3.2rem)] z-20';
    case 'top-right':
      return 'fixed top-10 right-2 w-[calc(50%-0.75rem)] h-[calc(50%-3.2rem)] z-20';
    case 'bottom-left':
      return 'fixed bottom-[78px] left-2 w-[calc(50%-0.75rem)] h-[calc(50%-3.2rem)] z-20';
    case 'bottom-right':
      return 'fixed bottom-[78px] right-2 w-[calc(50%-0.75rem)] h-[calc(50%-3.2rem)] z-20';
    case 'maximize':
      return 'fixed top-10 left-2 right-2 bottom-[78px] z-20';
    default:
      return '';
  }
}

interface SnapLayoutOverlayProps {
  activeZone: WindowSnapZone;
  activeAppLabel: string;
  onSelectZone: (zone: WindowSnapZone) => void;
  onClose: () => void;
}

const ZONE_CARDS: Array<{
  zone: WindowSnapZone;
  label: string;
  preview: React.ReactNode;
}> = [
  {
    zone: 'left',
    label: 'Left Half',
    preview: (
      <div className="grid grid-cols-2 gap-1 w-full h-full">
        <div className="rounded bg-emerald-400/80" />
        <div className="rounded bg-white/15" />
      </div>
    ),
  },
  {
    zone: 'right',
    label: 'Right Half',
    preview: (
      <div className="grid grid-cols-2 gap-1 w-full h-full">
        <div className="rounded bg-white/15" />
        <div className="rounded bg-emerald-400/80" />
      </div>
    ),
  },
  {
    zone: 'top',
    label: 'Top Half',
    preview: (
      <div className="grid grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-sky-400/80" />
        <div className="rounded bg-white/15" />
      </div>
    ),
  },
  {
    zone: 'bottom',
    label: 'Bottom Half',
    preview: (
      <div className="grid grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-white/15" />
        <div className="rounded bg-sky-400/80" />
      </div>
    ),
  },
  {
    zone: 'top-left',
    label: 'Top-Left Quarter',
    preview: (
      <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-indigo-400/85" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
      </div>
    ),
  },
  {
    zone: 'top-right',
    label: 'Top-Right Quarter',
    preview: (
      <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-white/15" />
        <div className="rounded bg-indigo-400/85" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
      </div>
    ),
  },
  {
    zone: 'bottom-left',
    label: 'Bottom-Left Quarter',
    preview: (
      <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-indigo-400/85" />
        <div className="rounded bg-white/15" />
      </div>
    ),
  },
  {
    zone: 'bottom-right',
    label: 'Bottom-Right Quarter',
    preview: (
      <div className="grid grid-cols-2 grid-rows-2 gap-1 w-full h-full">
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-white/15" />
        <div className="rounded bg-indigo-400/85" />
      </div>
    ),
  },
  {
    zone: 'maximize',
    label: 'Maximize',
    preview: <div className="w-full h-full rounded bg-amber-300/80" />,
  },
  {
    zone: 'default',
    label: 'Reset Float',
    preview: (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-4/5 h-3/4 rounded border-2 border-white/60 bg-white/20" />
      </div>
    ),
  },
];

export const SnapLayoutOverlay: React.FC<SnapLayoutOverlayProps> = ({
  activeZone,
  activeAppLabel,
  onSelectZone,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-[73] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="semii-carved-card w-full max-w-xl rounded-[24px] p-4 text-white shadow-2xl border border-white/22 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-sky-300" />
            <div>
              <h2 className="text-[13.5px] font-bold leading-tight">Snap Layouts &amp; Quarter Tiling</h2>
              <p className="text-[10.5px] text-white/55">
                Position <span className="text-white font-semibold capitalize">{activeAppLabel}</span> · Hotkey Alt+Z
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Snap Layouts"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {ZONE_CARDS.map((card) => {
            const active = activeZone === card.zone;
            return (
              <button
                key={card.zone}
                type="button"
                onClick={() => {
                  onSelectZone(card.zone);
                  onClose();
                }}
                className={`p-2 rounded-2xl border flex flex-col items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-white/16 border-emerald-300/70'
                    : 'bg-white/[0.06] border-white/12 hover:bg-white/[0.12]'
                }`}
              >
                <div className="w-full h-11 p-1 rounded-xl bg-black/30">{card.preview}</div>
                <span className="text-[10px] font-semibold text-white/85 text-center leading-tight">
                  {card.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
