import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActiveMacApp } from './MacShellBar';
import { CroppedAppIcon } from './CroppedAppIcon';

export const APP_CYCLE_ORDER: ActiveMacApp[] = [
  'music',
  'video',
  'photos',
  'pdf',
  'browser',
  'study',
  'zen-ring',
  'calculator',
  'notes',
  'precision-clock',
  'settings',
];

const APP_SHORT_LABELS: Record<ActiveMacApp, string> = {
  music: 'Music',
  video: 'Video',
  photos: 'Photos',
  pdf: 'PDF',
  browser: 'Browser',
  study: 'Study',
  'zen-ring': 'Zen Ring',
  calculator: 'Calc',
  notes: 'Notes',
  'precision-clock': 'Dial',
  settings: 'Settings',
};

interface CornerAppSwitcherProps {
  currentApp: ActiveMacApp | null;
  onSwapApp: (nextApp: ActiveMacApp) => void;
}

export const CornerAppSwitcher: React.FC<CornerAppSwitcherProps> = ({
  currentApp,
  onSwapApp,
}) => {
  const idx = currentApp ? APP_CYCLE_ORDER.indexOf(currentApp) : 0;
  const safeIdx = idx >= 0 ? idx : 0;
  const prevApp = APP_CYCLE_ORDER[(safeIdx - 1 + APP_CYCLE_ORDER.length) % APP_CYCLE_ORDER.length];
  const nextApp = APP_CYCLE_ORDER[(safeIdx + 1) % APP_CYCLE_ORDER.length];

  const [dragOffsetLeft, setDragOffsetLeft] = useState({ x: 0, y: 0 });
  const [dragOffsetRight, setDragOffsetRight] = useState({ x: 0, y: 0 });
  const startLeftRef = useRef<{ x: number; y: number; swapped: boolean } | null>(null);
  const startRightRef = useRef<{ x: number; y: number; swapped: boolean } | null>(null);

  return (
    <>
      {/* Bottom-Left Corner: Swipe inward or tap to swap to Previous App */}
      <motion.button
        type="button"
        title={`Corner Swap -> ${APP_SHORT_LABELS[prevApp]}`}
        aria-label={`Swap from left corner to ${APP_SHORT_LABELS[prevApp]}`}
        animate={{ x: dragOffsetLeft.x, y: dragOffsetLeft.y }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          startLeftRef.current = { x: e.clientX, y: e.clientY, swapped: false };
        }}
        onPointerMove={(e) => {
          const st = startLeftRef.current;
          if (!st) return;
          const dx = Math.max(0, Math.min(48, e.clientX - st.x));
          const dy = Math.min(0, Math.max(-48, e.clientY - st.y));
          setDragOffsetLeft({ x: dx, y: dy });
          if (!st.swapped && (dx > 22 || -dy > 22)) {
            st.swapped = true;
            onSwapApp(prevApp);
          }
        }}
        onPointerUp={() => {
          const st = startLeftRef.current;
          startLeftRef.current = null;
          setDragOffsetLeft({ x: 0, y: 0 });
          if (st && !st.swapped) {
            onSwapApp(prevApp);
          }
        }}
        onPointerCancel={() => {
          startLeftRef.current = null;
          setDragOffsetLeft({ x: 0, y: 0 });
        }}
        className="fixed bottom-2.5 left-2.5 z-30 group flex items-center gap-1.5 p-1.5 rounded-[16px] bg-white/12 hover:bg-white/22 backdrop-blur-2xl border border-white/20 shadow-lg opacity-70 hover:opacity-100 transition-opacity touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-white/85" />
        <CroppedAppIcon
          iconKey={prevApp}
          alt={APP_SHORT_LABELS[prevApp]}
          className="w-7 h-7 rounded-[9px] shadow"
        />
      </motion.button>

      {/* Bottom-Right Corner: Swipe inward or tap to swap to Next App */}
      <motion.button
        type="button"
        title={`Corner Swap -> ${APP_SHORT_LABELS[nextApp]}`}
        aria-label={`Swap from right corner to ${APP_SHORT_LABELS[nextApp]}`}
        animate={{ x: dragOffsetRight.x, y: dragOffsetRight.y }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          startRightRef.current = { x: e.clientX, y: e.clientY, swapped: false };
        }}
        onPointerMove={(e) => {
          const st = startRightRef.current;
          if (!st) return;
          const dx = Math.min(0, Math.max(-48, e.clientX - st.x));
          const dy = Math.min(0, Math.max(-48, e.clientY - st.y));
          setDragOffsetRight({ x: dx, y: dy });
          if (!st.swapped && (-dx > 22 || -dy > 22)) {
            st.swapped = true;
            onSwapApp(nextApp);
          }
        }}
        onPointerUp={() => {
          const st = startRightRef.current;
          startRightRef.current = null;
          setDragOffsetRight({ x: 0, y: 0 });
          if (st && !st.swapped) {
            onSwapApp(nextApp);
          }
        }}
        onPointerCancel={() => {
          startRightRef.current = null;
          setDragOffsetRight({ x: 0, y: 0 });
        }}
        className="fixed bottom-2.5 right-2.5 z-30 group flex items-center gap-1.5 p-1.5 rounded-[16px] bg-white/12 hover:bg-white/22 backdrop-blur-2xl border border-white/20 shadow-lg opacity-70 hover:opacity-100 transition-opacity touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <CroppedAppIcon
          iconKey={nextApp}
          alt={APP_SHORT_LABELS[nextApp]}
          className="w-7 h-7 rounded-[9px] shadow"
        />
        <ChevronRight className="w-3.5 h-3.5 text-white/85" />
      </motion.button>
    </>
  );
};
