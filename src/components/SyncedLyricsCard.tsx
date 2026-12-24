import React, { useEffect, useMemo, useRef } from 'react';
import { motion } from 'motion/react';
import { Eye, Layers, Music2 } from 'lucide-react';
import type { Track } from '../data/musicData';

interface SyncedLyricsCardProps {
  track: Track | null;
  currentTime: number;
  isPlaying: boolean;
  onSeek: (timeSec: number) => void;
  giantTouch: boolean;
  transparentMode?: boolean;
  transparentOpacityPct?: number;
  onToggleTransparent?: () => void;
}

export const SyncedLyricsCard: React.FC<SyncedLyricsCardProps> = ({
  track,
  currentTime,
  isPlaying,
  onSeek,
  giantTouch,
  transparentMode = true,
  transparentOpacityPct = 28,
  onToggleTransparent,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lyrics = track?.lyrics ?? [];

  const activeIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyrics, currentTime]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const activeEl = lineRefs.current[activeIndex];
    if (!container || !activeEl) return;

    const containerHeight = container.clientHeight;
    const elTop = activeEl.offsetTop;
    const elHeight = activeEl.clientHeight;
    const targetScrollTop = Math.max(0, elTop - containerHeight * 0.38 + elHeight / 2);

    container.scrollTo({
      top: targetScrollTop,
      behavior: 'smooth',
    });
  }, [activeIndex, track?.id]);

  const glassStyle = transparentMode
    ? {
        backgroundColor: `rgba(8, 15, 28, ${Math.min(0.82, Math.max(0.06, transparentOpacityPct / 100)).toFixed(2)})`,
      }
    : undefined;

  const cardClass = transparentMode
    ? 'backdrop-blur-2xl border border-white/20 shadow-[0_14px_38px_rgba(0,0,0,0.28)]'
    : 'soundbeats-lyrics-card';

  if (!track) {
    return (
      <div
        style={glassStyle}
        className={`${cardClass} rounded-[20px] p-4 flex flex-col items-center justify-center text-center min-h-0 flex-1 overflow-hidden relative`}
      >
        {onToggleTransparent && (
          <button
            type="button"
            onClick={onToggleTransparent}
            title={transparentMode ? 'Switch to solid mint card' : 'Make lyrics background transparent'}
            className={`absolute top-2.5 right-2.5 p-1.5 rounded-full transition-colors ${
              transparentMode
                ? 'bg-white/15 hover:bg-white/25 text-white'
                : 'bg-emerald-950/15 hover:bg-emerald-950/25 text-emerald-950'
            }`}
          >
            {transparentMode ? <Layers className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        )}
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 ${
            transparentMode ? 'bg-white/15 text-emerald-300' : 'bg-emerald-950/15 text-emerald-950/75'
          }`}
        >
          <Music2 className="w-5 h-5" />
        </div>
        <h4 className={`text-[14px] font-bold ${transparentMode ? 'text-white' : 'text-emerald-950'}`}>
          Synced Lyrics
        </h4>
        <p
          className={`text-[12px] font-medium mt-1 leading-snug max-w-[200px] ${
            transparentMode ? 'text-white/70' : 'text-emerald-950/75'
          }`}
        >
          Search YouTube Music or add local audio to view live synced lyrics here.
        </p>
      </div>
    );
  }

  return (
    <div
      style={glassStyle}
      className={`${cardClass} rounded-[20px] p-4 flex flex-col min-h-0 flex-1 overflow-hidden transition-colors`}
    >
      {/* Header matching concept image bottom-right card */}
      <div
        className={`flex items-center gap-3 pb-3 border-b shrink-0 ${
          transparentMode ? 'border-white/15' : 'border-emerald-950/10'
        }`}
      >
        <div
          className={`relative w-11 h-11 rounded-xl overflow-hidden shadow-sm shrink-0 ${
            transparentMode ? 'bg-white/10' : 'bg-emerald-950/20'
          }`}
        >
          <img
            src={track.cover}
            alt={track.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h4
            className={`text-[14px] font-bold truncate leading-tight ${
              transparentMode ? 'text-white' : 'text-emerald-950'
            }`}
          >
            {track.title}
          </h4>
          <p
            className={`text-[12px] font-medium truncate mt-0.5 ${
              transparentMode ? 'text-white/70' : 'text-emerald-950/75'
            }`}
          >
            {track.artist}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onToggleTransparent && (
            <button
              type="button"
              onClick={onToggleTransparent}
              title={transparentMode ? 'Transparent Glass On (Click for Mint)' : 'Solid Mint (Click for Transparent)'}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                transparentMode
                  ? 'bg-emerald-400/25 text-emerald-200 hover:bg-emerald-400/40'
                  : 'bg-emerald-950/12 text-emerald-950/80 hover:bg-emerald-950/20'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
          )}
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-500 ${
              transparentMode ? 'bg-white/12 text-white/80' : 'bg-emerald-950/10 text-emerald-950/70'
            } ${isPlaying ? 'scale-105' : 'scale-100'}`}
            title="Time-synced lyrics"
          >
            <Music2 className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* Auto-scrolling synced lyrics list */}
      <div
        ref={scrollContainerRef}
        className="relative flex-1 overflow-y-auto soundbeats-scroll pr-1 pt-3 pb-8 space-y-2.5"
      >
        {lyrics.map((line, i) => {
          const isActive = i === activeIndex;
          const isPast = i < activeIndex;
          return (
            <motion.button
              key={`${track.id}-${i}`}
              ref={(el) => {
                lineRefs.current[i] = el;
              }}
              type="button"
              onClick={() => onSeek(line.time)}
              initial={false}
              animate={{
                opacity: isActive ? 1 : isPast ? 0.42 : 0.7,
                scale: isActive ? 1.02 : 0.98,
                x: isActive ? 2 : 0,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className={`w-full text-left origin-left rounded-lg px-1.5 py-0.5 transition-colors cursor-pointer hover:opacity-95 focus-visible:outline-2 focus-visible:outline-emerald-300 ${
                giantTouch ? 'text-[15px] leading-snug' : 'text-[13.5px] leading-snug'
              } ${
                isActive
                  ? transparentMode
                    ? 'font-bold text-emerald-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
                    : 'font-bold text-white drop-shadow-[0_1px_6px_rgba(6,78,59,0.45)]'
                  : transparentMode
                  ? 'font-medium text-white/80 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]'
                  : 'font-medium text-emerald-950/85'
              }`}
            >
              {line.text}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

