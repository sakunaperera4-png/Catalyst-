import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Download,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { ASSETS, type Track } from '../data/musicData';
import type { RepeatMode } from './MainStage';
import { ElasticScrubber } from './ElasticScrubber';

interface FloatingMiniPopupProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onDownloadTrack: (id: string) => void;
  onExpand: () => void;
}

function formatRemaining(current: number, total: number) {
  const rem = Math.max(0, Math.floor(total - current));
  const m = Math.floor(rem / 60);
  const s = rem % 60;
  return `-${m}:${String(s).padStart(2, '0')}`;
}

function formatElapsed(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const FloatingMiniPopup: React.FC<FloatingMiniPopupProps> = ({
  track,
  isPlaying,
  currentTime,
  shuffle,
  repeatMode,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onDownloadTrack,
  onExpand,
}) => {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [role="slider"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setPos({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = null;
  };

  const displayTitle = track?.title || 'CATALYST MUSIC';
  const displayArtist = track?.artist || 'Search or add audio';
  const displayCover = track?.cover || ASSETS.coverNeonDusk;
  const durationSec = track?.durationSec || 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: -18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 12 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      className="soundbeats-mini-popup fixed z-40 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[352px] rounded-[24px] p-4 text-white cursor-grab active:cursor-grabbing shadow-2xl"
    >
      {/* Top Row: Album Art, Track Info, Offline Check Badge + Expand */}
      <div className="flex items-center gap-3">
        <img
          src={displayCover}
          alt={displayTitle}
          className="w-[54px] h-[54px] rounded-[13px] object-cover border border-white/35 shadow-md shrink-0"
          referrerPolicy="no-referrer"
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] font-bold text-white truncate leading-tight">
            {displayTitle}
          </h3>
          <p className="text-[13px] text-white/80 truncate mt-0.5">{displayArtist}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {track && (
            <button
              type="button"
              onClick={() => onDownloadTrack(track.id)}
              title={track.downloaded ? 'Downloaded Offline' : 'Download Offline'}
              aria-label={track.downloaded ? 'Downloaded Offline' : 'Download Offline'}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                track.downloaded
                  ? 'bg-[#4ade80] text-emerald-950 shadow-sm'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              {track.downloaded ? (
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onExpand}
            title="Restore Full 3-Column Player"
            aria-label="Restore Full Player"
            className="w-7 h-7 rounded-full bg-white/18 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Elastic Bending Scrubber matching Concept Image 2 */}
      <div className="mt-3">
        <ElasticScrubber
          currentTime={currentTime}
          duration={durationSec}
          onSeek={onSeek}
          leftLabel={formatElapsed(currentTime)}
          rightLabel={formatRemaining(currentTime, durationSec)}
          compact
          accentColor="#ffffff"
        />
      </div>

      {/* Transport Controls */}
      <div className="flex items-center justify-between px-2 mt-1">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-label="Shuffle"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            shuffle ? 'text-[#4ade80]' : 'text-white/80 hover:text-white'
          }`}
        >
          <Shuffle className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous track"
          className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-white/15 active:scale-95 transition-all"
        >
          <SkipBack className="w-5 h-5 fill-current" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-11 h-11 rounded-full bg-white/25 hover:bg-white/35 text-white flex items-center justify-center shadow-sm active:scale-95 transition-all"
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next track"
          className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:bg-white/15 active:scale-95 transition-all"
        >
          <SkipForward className="w-5 h-5 fill-current" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label="Repeat"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            repeatMode !== 'off' ? 'text-[#4ade80]' : 'text-white/80 hover:text-white'
          }`}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-[18px] h-[18px]" />
          ) : (
            <Repeat className="w-[18px] h-[18px]" />
          )}
        </button>
      </div>
    </motion.div>
  );
};
