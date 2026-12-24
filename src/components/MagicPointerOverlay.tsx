import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Columns2,
  PanelRightOpen,
  Pause,
  Play,
  Settings,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import type { MagicPointerConfig } from '../data/osEffects';

interface MagicPointerOverlayProps {
  config: MagicPointerConfig;
  isPlaying: boolean;
  onSaveSelectionToNotes: (title: string, body: string) => void;
  onTogglePlay: () => void;
  onToggleSplit: () => void;
  onOpenWidgets: () => void;
  onOpenSettings: () => void;
}

interface TrailPoint {
  x: number;
  y: number;
  born: number;
}

interface ContextActionChip {
  x: number;
  y: number;
  selectedText: string;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'f').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [56, 189, 248];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const MagicPointerOverlay: React.FC<MagicPointerOverlayProps> = ({
  config,
  isPlaying,
  onSaveSelectionToNotes,
  onTogglePlay,
  onToggleSplit,
  onOpenWidgets,
  onOpenSettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<TrailPoint[]>([]);
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -200,
    y: -200,
    active: false,
  });
  const [actionChip, setActionChip] = useState<ContextActionChip | null>(null);

  useEffect(() => {
    if (!config.enabled) {
      setActionChip(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      pointerPosRef.current = { x: e.clientX, y: e.clientY, active: true };
      if (config.trailEnabled) {
        pointsRef.current.push({ x: e.clientX, y: e.clientY, born: now });
        if (pointsRef.current.length > 24) pointsRef.current.shift();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (!config.smartActionsEnabled) return;
      const sel = window.getSelection()?.toString().trim() || '';
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea')) return;
      e.preventDefault();
      const clampedX = Math.min(window.innerWidth - 310, Math.max(12, e.clientX));
      const clampedY = Math.min(window.innerHeight - 130, Math.max(44, e.clientY));
      setActionChip({
        x: clampedX,
        y: clampedY,
        selectedText: sel,
      });
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-magic-pointer-menu="1"]')) return;
      setActionChip(null);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mousedown', onMouseDown);

    const [r, g, b] = hexToRgbTuple(config.accentColor || '#38bdf8');
    let rafId = 0;
    let lastDraw = 0;
    let wasEmpty = false;

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      if (document.hidden) return;
      if (now - lastDraw < 22) return;
      lastDraw = now;

      pointsRef.current = pointsRef.current.filter((p) => now - p.born < 380);
      const hasTrail = config.trailEnabled && pointsRef.current.length > 1;
      const hasGlow = config.glowEnabled && pointerPosRef.current.active;

      if (!hasTrail && !hasGlow) {
        if (!wasEmpty) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          wasEmpty = true;
        }
        return;
      }
      wasEmpty = false;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1) Smooth lightweight Magic Pointer Ribbon Trail (no shadowBlur for 60fps smoothness)
      if (hasTrail) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < pointsRef.current.length; i++) {
          const p0 = pointsRef.current[i - 1];
          const p1 = pointsRef.current[i];
          const life = 1 - (now - p1.born) / 380;
          if (life <= 0) continue;
          ctx.beginPath();
          ctx.moveTo(p0.x * dpr, p0.y * dpr);
          ctx.lineTo(p1.x * dpr, p1.y * dpr);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${life * 0.5})`;
          ctx.lineWidth = Math.max(1.5, life * 7.5 * dpr);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2) Luminous Pointer Halo Glow
      if (hasGlow) {
        const px = pointerPosRef.current.x * dpr;
        const py = pointerPosRef.current.y * dpr;
        const radius = 30 * dpr;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.28)`);
        grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.09)`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousedown', onMouseDown);
      window.cancelAnimationFrame(rafId);
    };
  }, [config.enabled, config.trailEnabled, config.glowEnabled, config.smartActionsEnabled, config.accentColor]);

  if (!config.enabled) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-screen h-screen z-[42]"
      />

      {/* Googlebook Magic Pointer Right-Click Quick Action Chips */}
      <AnimatePresence>
        {actionChip && (
          <motion.div
            data-magic-pointer-menu="1"
            initial={{ opacity: 0, scale: 0.92, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 4 }}
            transition={{ duration: 0.14 }}
            style={{ left: actionChip.x, top: actionChip.y }}
            className="fixed z-[70] semii-carved-card rounded-2xl p-2 text-white shadow-2xl border border-white/25 max-w-[300px] space-y-1.5"
          >
            <div className="flex items-center gap-1.5 px-1.5 text-[10.5px] font-bold text-sky-200">
              <Sparkles className="w-3 h-3" />
              <span>Magic Pointer Actions</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {actionChip.selectedText && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveSelectionToNotes(
                      'Clipped Selection',
                      actionChip.selectedText
                    );
                    setActionChip(null);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-emerald-400/25 hover:bg-emerald-400/40 border border-emerald-300/40 text-[11px] font-semibold flex items-center gap-1"
                >
                  <StickyNote className="w-3 h-3" />
                  <span>Save to Notes</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onTogglePlay();
                  setActionChip(null);
                }}
                className="px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] font-semibold flex items-center gap-1"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleSplit();
                  setActionChip(null);
                }}
                className="px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] font-semibold flex items-center gap-1"
              >
                <Columns2 className="w-3 h-3" />
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenWidgets();
                  setActionChip(null);
                }}
                className="px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] font-semibold flex items-center gap-1"
              >
                <PanelRightOpen className="w-3 h-3" />
                <span>Widgets</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenSettings();
                  setActionChip(null);
                }}
                className="px-2.5 py-1 rounded-xl bg-white/12 hover:bg-white/22 border border-white/15 text-[11px] font-semibold flex items-center gap-1"
              >
                <Settings className="w-3 h-3" />
                <span>Settings</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
