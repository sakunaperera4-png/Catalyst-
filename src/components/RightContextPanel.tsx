import React, { useState } from 'react';
import { Music2, Pause, Play, Star } from 'lucide-react';
import type { Track } from '../data/musicData';
import { SyncedLyricsCard } from './SyncedLyricsCard';

interface RightContextPanelProps {
  recommendedTrack: Track | null;
  activeTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  queueTracks: Track[];
  recentHistory: Track[];
  onPlayTrack: (track: Track) => void;
  onPlayPool?: (pool: Track[], label?: string) => void;
  onSelectArtist?: (artistName: string, autoPlay?: boolean) => void;
  onToggleFavourite?: (trackId: string) => void;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  giantTouch: boolean;
  transparentLyrics?: boolean;
  lyricsOpacityPct?: number;
  onToggleTransparentLyrics?: () => void;
}

export const RightContextPanel: React.FC<RightContextPanelProps> = ({
  recommendedTrack,
  activeTrack,
  isPlaying,
  currentTime,
  queueTracks,
  recentHistory,
  onPlayTrack,
  onPlayPool,
  onSelectArtist,
  onToggleFavourite,
  onTogglePlay,
  onSeek,
  giantTouch,
  transparentLyrics = true,
  lyricsOpacityPct = 28,
  onToggleTransparentLyrics,
}) => {
  const [middleTab, setMiddleTab] = useState<'recent' | 'queue'>('recent');
  const isRecActive = Boolean(recommendedTrack && activeTrack && recommendedTrack.id === activeTrack.id);

  const shownList =
    middleTab === 'recent'
      ? recentHistory.length > 0
        ? recentHistory
        : queueTracks
      : queueTracks;

  return (
    <aside className="w-[275px] xl:w-[300px] shrink-0 flex flex-col gap-3.5 p-4 pl-3 h-full overflow-hidden">
      {/* Top Section: Recently Featured / Next Up Card */}
      <div className="shrink-0">
        <div className="flex items-center justify-between mb-2 px-0.5">
          <h3 className="font-display text-[17px] font-semibold text-white">Quick Replay</h3>
          {recommendedTrack && (
            <button
              type="button"
              onClick={() => onPlayTrack(recommendedTrack)}
              className="text-[11px] text-white/65 hover:text-white transition-colors"
            >
              Play next
            </button>
          )}
        </div>

        {recommendedTrack ? (
          <div className="rounded-[18px] bg-white/14 hover:bg-white/18 border border-white/18 p-2.5 flex items-center gap-3 transition-colors">
            <img
              src={recommendedTrack.cover}
              alt={recommendedTrack.title}
              className="w-11 h-11 rounded-xl object-cover shrink-0 shadow-sm"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold text-white truncate">
                {recommendedTrack.title}
              </div>
              {onSelectArtist ? (
                <button
                  type="button"
                  onClick={() => onSelectArtist(recommendedTrack.artist, true)}
                  className="text-[11.5px] text-white/70 hover:text-emerald-300 hover:underline truncate text-left max-w-full"
                >
                  {recommendedTrack.artist}
                </button>
              ) : (
                <div className="text-[11.5px] text-white/70 truncate">
                  {recommendedTrack.artist}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => (isRecActive ? onTogglePlay() : onPlayTrack(recommendedTrack))}
              aria-label={isRecActive && isPlaying ? 'Pause track' : 'Play track'}
              className="w-9 h-9 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-md hover:scale-105 active:scale-95 transition-transform"
            >
              {isRecActive && isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          </div>
        ) : (
          <div className="rounded-[18px] bg-white/10 border border-white/14 p-3 flex items-center gap-2.5 text-white/65">
            <Music2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="text-[12px]">Play any song to pin it here.</span>
          </div>
        )}
      </div>

      {/* Middle Section: Recent History & Up Next Queue */}
      <div className="shrink-0">
        <div className="flex items-center justify-between gap-1 mb-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="font-display text-[15.5px] font-semibold text-white truncate">
              {middleTab === 'recent' ? 'Recent' : 'Up Next'}
            </h3>
            {shownList.length > 0 && onPlayPool && (
              <button
                type="button"
                onClick={() =>
                  onPlayPool(
                    shownList,
                    middleTab === 'recent' ? 'Recent' : 'Queue'
                  )
                }
                title="Play All"
                className="w-5 h-5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 flex items-center justify-center shrink-0"
              >
                <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/10 border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setMiddleTab('recent')}
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors ${
                middleTab === 'recent'
                  ? 'bg-white/25 text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Recent
            </button>
            <button
              type="button"
              onClick={() => setMiddleTab('queue')}
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors ${
                middleTab === 'queue'
                  ? 'bg-white/25 text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Queue
            </button>
          </div>
        </div>

        <div className="space-y-1.5 max-h-[195px] overflow-y-auto soundbeats-scroll pr-1">
          {shownList.length === 0 ? (
            <div className="rounded-xl bg-white/8 border border-white/10 p-3 text-[11.5px] text-white/60 text-center">
              Your recently played music and local files will appear here.
            </div>
          ) : (
            shownList.map((track) => {
              const isCurrent = track.id === activeTrack?.id;
              return (
                <div
                  key={`${middleTab}-${track.id}`}
                  onClick={() => onPlayTrack(track)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onPlayTrack(track);
                  }}
                  className={`w-full flex items-center gap-2 p-1.5 rounded-xl transition-colors text-left cursor-pointer ${
                    isCurrent ? 'bg-white/18' : 'hover:bg-white/10'
                  }`}
                >
                  <img
                    src={track.cover}
                    alt={track.title}
                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[12.5px] font-semibold truncate ${
                        isCurrent ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </div>
                    <div className="text-[10.5px] text-white/60 truncate">
                      {track.artist} · {track.durationLabel}
                    </div>
                  </div>
                  {onToggleFavourite && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavourite(track.id);
                      }}
                      aria-label="Toggle favourite"
                      className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-white/15 shrink-0"
                    >
                      <Star
                        className={`w-3 h-3 ${
                          track.favourite ? 'text-amber-300 fill-amber-300' : 'text-white/40'
                        }`}
                      />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Section: Transparent / Mint Synced Lyrics Card */}
      <SyncedLyricsCard
        track={activeTrack}
        currentTime={currentTime}
        isPlaying={isPlaying}
        onSeek={onSeek}
        giantTouch={giantTouch}
        transparentMode={transparentLyrics}
        transparentOpacityPct={lyricsOpacityPct}
        onToggleTransparent={onToggleTransparentLyrics}
      />
    </aside>
  );
};
