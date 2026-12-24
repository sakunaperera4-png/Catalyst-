import React, { useEffect, useRef } from 'react';
import {
  getMochiPaletteById,
  type MochiCreatureState,
} from '../../data/mochiCreatureData';
import {
  mountMochiZenGardenOrb,
  type MochiEngineHandle,
} from './MochiCreatureEngine';

interface ZenGardenOrbProps {
  mochiState: MochiCreatureState;
  dayAccentHex: string;
  size?: number | 'fill';
  enableOrbit?: boolean;
  className?: string;
  onEngineReady?: (handle: MochiEngineHandle | null) => void;
}

/**
 * Pure 3D Zen Garden Ball hosting the pocket magic creature ("Mochi-Puff").
 * Intentionally renders ZERO buttons over the canvas — pure interactive 3D viewport.
 * Note: Never places CSS backdrop-filter directly over the active WebGL canvas.
 */
export const ZenGardenOrb: React.FC<ZenGardenOrbProps> = ({
  mochiState,
  dayAccentHex,
  size = 188,
  enableOrbit = false,
  className = '',
  onEngineReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MochiEngineHandle | null>(null);
  const initialStateRef = useRef(mochiState);
  const initialAccentRef = useRef(dayAccentHex);
  const initialOrbitRef = useRef(enableOrbit);
  const onEngineReadyRef = useRef(onEngineReady);
  onEngineReadyRef.current = onEngineReady;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handle = mountMochiZenGardenOrb(el, {
      palette: getMochiPaletteById(initialStateRef.current.activeColorId),
      educationTier: initialStateRef.current.educationTier,
      level: initialStateRef.current.level,
      graduated: initialStateRef.current.graduated,
      stethoscopeEquipped: initialStateRef.current.stethoscopeEquipped,
      dayAccentHex: initialAccentRef.current,
      activityMode: initialStateRef.current.activityMode,
      furLength: initialStateRef.current.furLength,
      glassDomeVisible: initialStateRef.current.glassDomeVisible,
      autoRotate: initialStateRef.current.autoRotate,
      enableOrbit: initialOrbitRef.current,
    });
    engineRef.current = handle;
    onEngineReadyRef.current?.(handle);
    return () => {
      onEngineReadyRef.current?.(null);
      handle.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateOptions({
      palette: getMochiPaletteById(mochiState.activeColorId),
      educationTier: mochiState.educationTier,
      level: mochiState.level,
      graduated: mochiState.graduated,
      stethoscopeEquipped: mochiState.stethoscopeEquipped,
      dayAccentHex,
      activityMode: mochiState.activityMode,
      furLength: mochiState.furLength,
      glassDomeVisible: mochiState.glassDomeVisible,
      autoRotate: mochiState.autoRotate,
      enableOrbit,
    });
  }, [mochiState, dayAccentHex, enableOrbit]);

  const sizeStyle = size === 'fill' ? undefined : { width: size, height: size };

  return (
    <div
      style={sizeStyle}
      className={`relative select-none flex items-center justify-center ${
        size === 'fill' ? 'w-full h-full' : 'rounded-full'
      } ${className}`}
      title={`${mochiState.name} · Lv ${mochiState.level}${mochiState.graduated ? ' · Bio Graduate' : ''}`}
    >
      {/* Subtle radial aura behind the canvas (no backdrop-blur over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-40 blur-3xl -z-10"
        style={{
          background: `radial-gradient(circle, ${getMochiPaletteById(mochiState.activeColorId).rimColor}66 0%, transparent 70%)`,
        }}
      />
      <div
        ref={containerRef}
        className={`w-full h-full ${enableOrbit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
        aria-label="3D Mochi Studio Viewport"
      />
    </div>
  );
};
