import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Columns2, Expand, Home, Maximize2, Minimize2, Minus, Shrink, X } from 'lucide-react';

export interface WindowPaneContextValue {
  appId?: string;
  isFullscreenNoDock: boolean;
  onToggleFullscreenNoDock?: () => void;
  isHomeScreenApp?: boolean;
  onToggleHomeScreenApp?: () => void;
}

export const WindowPaneContext = createContext<WindowPaneContextValue>({
  isFullscreenNoDock: false,
});

interface MacWindowHeaderProps {
  title: string;
  subtitle?: string;
  isMaximized?: boolean;
  isFullscreenNoDock?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onToggleFullscreenNoDock?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
}

export const MacWindowControls: React.FC<MacWindowHeaderProps> = ({
  title,
  subtitle,
  isMaximized = false,
  isFullscreenNoDock: isFullscreenNoDockProp,
  onClose,
  onMinimize,
  onToggleMaximize,
  onToggleFullscreenNoDock: onToggleFullscreenNoDockProp,
  onSnapLeft,
  onSnapRight,
}) => {
  const paneCtx = useContext(WindowPaneContext);
  const isFullscreenNoDock = isFullscreenNoDockProp ?? paneCtx.isFullscreenNoDock;
  const onToggleFullscreenNoDock =
    onToggleFullscreenNoDockProp ?? paneCtx.onToggleFullscreenNoDock;
  const isHomeScreenApp = paneCtx.isHomeScreenApp ?? false;
  const onToggleHomeScreenApp = paneCtx.onToggleHomeScreenApp;

  const [holdingGreen, setHoldingGreen] = useState(false);
  const [greenMenuOpen, setGreenMenuOpen] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const didHoldRef = useRef(false);

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingGreen(false);
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!greenMenuOpen) return;
    const close = () => setGreenMenuOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [greenMenuOpen]);

  const handleGreenPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !onToggleFullscreenNoDock) return;
    didHoldRef.current = false;
    setHoldingGreen(true);
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      didHoldRef.current = true;
      setHoldingGreen(false);
      onToggleFullscreenNoDock();
    }, 380);
  };

  const handleGreenClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (didHoldRef.current) {
      didHoldRef.current = false;
      return;
    }
    if (isFullscreenNoDock && onToggleFullscreenNoDock) {
      onToggleFullscreenNoDock();
      return;
    }
    onToggleMaximize();
  };

  return (
    <div className="relative flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-slate-950/35 backdrop-blur-xl border-b border-white/15 shrink-0 select-none z-20">
      {/* Authentic Mac Traffic Light Buttons (Close · Minimize · Maximize / Hold: Full Screen No Dock) */}
      <div className="relative flex items-center gap-2 shrink-0 group">
        <button
          type="button"
          onClick={onClose}
          title={`Close ${title}`}
          aria-label={`Close ${title}`}
          className="w-3.5 h-3.5 rounded-full bg-[#FF5F57] hover:brightness-110 border border-black/20 flex items-center justify-center transition-transform active:scale-90"
        >
          <X className="w-2.5 h-2.5 text-[#4d0000] opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.6]" />
        </button>
        <button
          type="button"
          onClick={onMinimize}
          title={`Minimize ${title}`}
          aria-label={`Minimize ${title}`}
          className="w-3.5 h-3.5 rounded-full bg-[#FEBC2E] hover:brightness-110 border border-black/20 flex items-center justify-center transition-transform active:scale-90"
        >
          <Minus className="w-2.5 h-2.5 text-[#5c3c00] opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.6]" />
        </button>
        <div className="relative">
          <button
            type="button"
            onPointerDown={handleGreenPointerDown}
            onPointerUp={clearHoldTimer}
            onPointerLeave={clearHoldTimer}
            onPointerCancel={clearHoldTimer}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setGreenMenuOpen((v) => !v);
            }}
            onClick={handleGreenClick}
            title={
              isFullscreenNoDock
                ? `Exit Full Screen (${title})`
                : `Click: Maximize · Hold or Right-Click: Full Screen without Dock`
            }
            aria-label={
              isFullscreenNoDock
                ? `Exit Full Screen ${title}`
                : `Maximize or Hold for Full Screen without Dock`
            }
            className={`relative w-3.5 h-3.5 rounded-full bg-[#28C840] hover:brightness-110 border border-black/20 flex items-center justify-center transition-transform ${
              holdingGreen ? 'scale-125 ring-4 ring-emerald-300/60' : 'active:scale-90'
            } ${isFullscreenNoDock ? 'ring-2 ring-emerald-300/80' : ''}`}
          >
            {isFullscreenNoDock ? (
              <Shrink className="w-2 h-2 text-[#003d0a] opacity-90 stroke-[2.6]" />
            ) : isMaximized ? (
              <Minimize2 className="w-2 h-2 text-[#003d0a] opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.6]" />
            ) : (
              <Maximize2 className="w-2 h-2 text-[#003d0a] opacity-0 group-hover:opacity-100 transition-opacity stroke-[2.6]" />
            )}
          </button>

          {holdingGreen && (
            <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-6 px-2.5 py-1 rounded-full bg-slate-950/92 border border-emerald-300/50 text-[10px] font-bold text-emerald-200 whitespace-nowrap shadow-xl z-40">
              Hold for Full Screen (No Dock)...
            </div>
          )}

          {greenMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-0 top-6 z-50 w-52 rounded-2xl bg-slate-950/95 backdrop-blur-2xl border border-white/25 p-1.5 text-white shadow-2xl space-y-0.5 text-[11.5px]"
            >
              {onToggleFullscreenNoDock && (
                <button
                  type="button"
                  onClick={() => {
                    setGreenMenuOpen(false);
                    onToggleFullscreenNoDock();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/35 text-emerald-100 font-bold flex items-center gap-2"
                >
                  {isFullscreenNoDock ? (
                    <Shrink className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Expand className="w-3.5 h-3.5 text-emerald-300" />
                  )}
                  <span>
                    {isFullscreenNoDock ? 'Exit Full Screen (Show Dock)' : 'Full Screen (Hide Dock)'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setGreenMenuOpen(false);
                  onToggleMaximize();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/12 text-white/90 font-medium flex items-center gap-2"
              >
                <Maximize2 className="w-3.5 h-3.5 text-white/75" />
                <span>{isMaximized ? 'Restore Window Size' : 'Fill Workspace (With Dock)'}</span>
              </button>
              {onSnapLeft && (
                <button
                  type="button"
                  onClick={() => {
                    setGreenMenuOpen(false);
                    onSnapLeft();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/12 text-white/85 flex items-center gap-2"
                >
                  <Columns2 className="w-3.5 h-3.5 text-sky-300" />
                  <span>Move Window to Left Half</span>
                </button>
              )}
              {onSnapRight && (
                <button
                  type="button"
                  onClick={() => {
                    setGreenMenuOpen(false);
                    onSnapRight();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/12 text-white/85 flex items-center gap-2"
                >
                  <Columns2 className="w-3.5 h-3.5 rotate-180 text-sky-300" />
                  <span>Move Window to Right Half</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Window Title */}
      <div className="min-w-0 flex-1 text-center">
        <span className="font-display text-[12px] font-semibold text-white/90 truncate">
          {title}
        </span>
        {subtitle && (
          <span className="hidden sm:inline text-[11px] text-white/55 ml-2">
            · {subtitle}
          </span>
        )}
      </div>

      {/* Quick Home Screen Pin + Fullscreen (No Dock) + Windows 11-style Glass Split Snap Buttons */}
      <div className="flex items-center gap-1 shrink-0">
        {onToggleHomeScreenApp && (
          <button
            type="button"
            onClick={onToggleHomeScreenApp}
            title={
              isHomeScreenApp
                ? `${title} is set as Home Screen (click to restore default desktop)`
                : `Set ${title} as Home Screen`
            }
            aria-label={
              isHomeScreenApp ? `Unset ${title} from Home Screen` : `Set ${title} as Home Screen`
            }
            className={`h-6 px-2 rounded-md text-[10.5px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
              isHomeScreenApp
                ? 'bg-sky-400 text-slate-950 font-bold'
                : 'bg-white/8 hover:bg-white/18 text-white/75 hover:text-white'
            }`}
          >
            <Home className="w-3 h-3" />
            <span className="hidden lg:inline">
              {isHomeScreenApp ? 'Home Active' : 'Set Home'}
            </span>
          </button>
        )}
        {onToggleFullscreenNoDock && (
          <button
            type="button"
            onClick={onToggleFullscreenNoDock}
            title={
              isFullscreenNoDock
                ? 'Exit Full Screen (Show Dock)'
                : 'Open Full Screen without Dock (or hold green button)'
            }
            aria-label={isFullscreenNoDock ? 'Exit Full Screen' : 'Full Screen without Dock'}
            className={`h-6 px-2 rounded-md text-[10.5px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
              isFullscreenNoDock
                ? 'bg-emerald-400 text-slate-950 font-bold'
                : 'bg-white/8 hover:bg-white/18 text-white/75 hover:text-white'
            }`}
          >
            {isFullscreenNoDock ? (
              <Shrink className="w-3 h-3" />
            ) : (
              <Expand className="w-3 h-3" />
            )}
            <span className="hidden lg:inline">
              {isFullscreenNoDock ? 'Exit Full' : 'Full Screen'}
            </span>
          </button>
        )}
        {onSnapLeft && (
          <button
            type="button"
            onClick={onSnapLeft}
            title="Snap Left in Split View"
            aria-label="Snap Left in Split View"
            className="h-6 px-2 rounded-md bg-white/8 hover:bg-white/18 text-[10.5px] font-medium text-white/75 hover:text-white flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Columns2 className="w-3 h-3" />
            <span className="hidden md:inline">Left</span>
          </button>
        )}
        {onSnapRight && (
          <button
            type="button"
            onClick={onSnapRight}
            title="Snap Right in Split View"
            aria-label="Snap Right in Split View"
            className="h-6 px-2 rounded-md bg-white/8 hover:bg-white/18 text-[10.5px] font-medium text-white/75 hover:text-white flex items-center gap-1 transition-colors whitespace-nowrap"
          >
            <Columns2 className="w-3 h-3 rotate-180" />
            <span className="hidden md:inline">Right</span>
          </button>
        )}
      </div>
    </div>
  );
};
