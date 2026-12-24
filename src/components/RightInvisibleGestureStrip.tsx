import React, { useRef, useState } from 'react';
import { Sun, Volume2 } from 'lucide-react';

interface RightInvisibleGestureStripProps {
  visible: boolean;
  volume: number;
  onChangeVolume: (v: number) => void;
  brightnessDim: number;
  onChangeBrightnessDim: (v: number) => void;
  onOpenRightPanel: () => void;
  onOpenTaskView: () => void;
}

export const RightInvisibleGestureStrip: React.FC<RightInvisibleGestureStripProps> = ({
  visible,
  volume,
  onChangeVolume,
  brightnessDim,
  onChangeBrightnessDim,
  onOpenRightPanel,
  onOpenTaskView,
}) => {
  const [hovered, setHovered] = useState(false);
  const [hud, setHud] = useState<{ type: 'brightness' | 'volume'; pct: number } | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startVol: number;
    startDim: number;
    zone: 'upper' | 'lower';
    triggeredSwipe: boolean;
  } | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  if (!visible) return null;

  const showHud = (type: 'brightness' | 'volume', pct: number) => {
    setHud({ type, pct });
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHud(null), 1200);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const zone = e.clientY < window.innerHeight / 2 ? 'upper' : 'lower';
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startVol: volume,
      startDim: brightnessDim,
      zone,
      triggeredSwipe: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.triggeredSwipe && dx < -36 && Math.abs(dy) < 55) {
      drag.triggeredSwipe = true;
      onOpenRightPanel();
      return;
    }

    if (Math.abs(dy) > 10) {
      if (drag.zone === 'upper') {
        const nextDim = Math.max(0, Math.min(65, Math.round(drag.startDim + dy * 0.28)));
        onChangeBrightnessDim(nextDim);
        showHud('brightness', Math.round(((65 - nextDim) / 65) * 100));
      } else {
        const nextVol = Math.max(0, Math.min(1, drag.startVol - dy / 220));
        onChangeVolume(nextVol);
        showHud('volume', Math.round(nextVol * 100));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {/* Invisible 16px Right-Edge Interactive Gesture Strip */}
      <div
        role="region"
        aria-label="Right Invisible Gesture Section"
        title="Right Edge Gestures: Swipe left for Alerts · Drag top half for Brightness · Drag bottom half for Volume · Double-click for Task View"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onDoubleClick={onOpenTaskView}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="fixed right-0 top-10 bottom-10 w-4 z-30 cursor-ns-resize select-none touch-none flex items-center justify-end pr-0.5"
      >
        <div
          className={`w-1 rounded-full transition-all duration-200 ${
            hovered
              ? 'h-28 bg-white/45 shadow-[0_0_12px_rgba(255,255,255,0.45)] opacity-100'
              : 'h-16 bg-white/10 opacity-0'
          }`}
        />
      </div>

      {/* Live Brightness / Volume Gesture Feedback HUD */}
      {hud && (
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-50 px-3.5 py-2.5 rounded-2xl bg-slate-950/90 backdrop-blur-2xl border border-white/25 text-white shadow-2xl flex items-center gap-2.5 pointer-events-none">
          {hud.type === 'brightness' ? (
            <Sun className="w-4 h-4 text-amber-300" />
          ) : (
            <Volume2 className="w-4 h-4 text-emerald-300" />
          )}
          <div className="text-[12px] font-bold tabular-nums">
            {hud.type === 'brightness' ? 'Brightness' : 'Volume'} {hud.pct}%
          </div>
        </div>
      )}
    </>
  );
};
