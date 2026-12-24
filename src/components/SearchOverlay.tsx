import React from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Download,
  ListPlus,
  Loader2,
  PictureInPicture2,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { Track } from '../data/musicData';

interface SearchOverlayProps {
  query: string;
  onQueryChange: (q: string) => void;
  localTracks: Track[];
  ytResults: Track[];
  isSearchingYt: boolean;
  onClose: () => void;
  onPlayNow: (track: Track) => void;
  onOpenPopup: (track: Track) => void;
  onDownload: (trackId: string) => void;
  onAddToQueue: (track: Track) => void;
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  query,
  onQueryChange,
  localTracks,
  ytResults,
  isSearchingYt,
  onClose,
  onPlayNow,
  onOpenPopup,
  onDownload,
  onAddToQueue,
}) => {
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const q = query.trim().toLowerCase();

  // Combine live YouTube Music API results with curated matching catalog
  const localMatched = q
    ? localTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      )
    : localTracks;

  const merged = [...ytResults];
  for (const item of localMatched) {
    if (!merged.some((m) => (m.youtubeId && m.youtubeId === item.youtubeId) || m.id === item.id)) {
      merged.push(item);
    }
  }

  const topMatch = merged[0];
  const songs = merged.slice(0, 6);
  const albums = Array.from(new Set(merged.map((t) => t.album))).slice(0, 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-3 z-30 rounded-[24px] bg-white/[0.05] backdrop-blur-2xl border border-white/24 shadow-2xl p-5 flex flex-col overflow-hidden"
    >
      {/* Interactive Floating Search Bar Header */}
      <div className="flex items-center gap-3 pb-3.5 border-b border-white/12 shrink-0">
        <div className="flex-1 flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-white/12 border border-white/15 focus-within:border-emerald-300/60 transition-colors">
          <Search className="w-4 h-4 text-emerald-300 shrink-0 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search YouTube Music (songs, artists, albums)..."
            className="flex-1 min-w-0 bg-transparent text-[13.5px] text-white placeholder:text-white/55 outline-none"
          />
          {isSearchingYt && (
            <Loader2 className="w-4 h-4 text-emerald-300 animate-spin shrink-0" />
          )}
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search results"
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto soundbeats-scroll pt-4 space-y-5 pr-1">
        {merged.length === 0 && !isSearchingYt ? (
          <div className="py-12 text-center text-white/65 text-sm">
            No songs, albums, or mixes matched "{query}".
          </div>
        ) : (
          <>
            {/* Top Match Card */}
            {topMatch && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[12px] font-semibold text-white/65">
                    Top YouTube Music Match
                  </h4>
                  {ytResults.length > 0 && (
                    <span className="text-[11px] text-emerald-300">Live YouTube Music</span>
                  )}
                </div>

                <div className="rounded-2xl bg-white/12 border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={topMatch.cover}
                      alt={topMatch.title}
                      className="w-14 h-14 rounded-xl object-cover shadow-md shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-[17px] font-bold text-white truncate">
                        {topMatch.title}
                      </div>
                      <div className="text-[12.5px] text-white/70 truncate">
                        {topMatch.artist} · {topMatch.album} · {topMatch.durationLabel}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        onPlayNow(topMatch);
                        onClose();
                      }}
                      className="px-3.5 py-2 rounded-full bg-white text-slate-900 text-[12px] font-semibold flex items-center gap-1.5 hover:scale-105 transition-transform"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenPopup(topMatch);
                        onClose();
                      }}
                      className="px-3 py-2 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <PictureInPicture2 className="w-3.5 h-3.5" />
                      <span>Mini Popup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(topMatch.id)}
                      className="px-3 py-2 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                    >
                      {topMatch.downloaded ? (
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{topMatch.downloaded ? 'Offline' : 'Save'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToQueue(topMatch)}
                      className="px-3 py-2 rounded-full bg-white/14 hover:bg-white/22 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      <span>Queue</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Floating Songs List */}
            <div>
              <h4 className="text-[12px] font-semibold text-white/65 mb-2">
                Songs on YouTube Music
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {songs.map((track) => (
                  <div
                    key={track.id}
                    onClick={() => {
                      onPlayNow(track);
                      onClose();
                    }}
                    className="rounded-xl bg-white/8 hover:bg-white/16 border border-white/10 p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={track.cover}
                        alt={track.title}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-white truncate">
                          {track.title}
                        </div>
                        <div className="text-[11px] text-white/65 truncate">
                          {track.artist} · {track.durationLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayNow(track);
                          onClose();
                        }}
                        title="Play Now"
                        className="w-7 h-7 rounded-full bg-white text-slate-900 flex items-center justify-center"
                      >
                        <Play className="w-3 h-3 fill-current ml-0.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToQueue(track);
                        }}
                        title="Add to Queue"
                        className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownload(track.id);
                        }}
                        title="Download Offline"
                        className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center"
                      >
                        {track.downloaded ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Albums */}
            {albums.length > 0 && (
              <div>
                <h4 className="text-[12px] font-semibold text-white/65 mb-2">Albums</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {albums.map((albumName) => {
                    const albumTrack = merged.find((t) => t.album === albumName) || merged[0];
                    return (
                      <div
                        key={albumName}
                        onClick={() => {
                          onPlayNow(albumTrack);
                          onClose();
                        }}
                        className="rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 p-2.5 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={albumTrack.cover}
                            alt={albumName}
                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold text-white truncate">
                              {albumName}
                            </div>
                            <div className="text-[11px] text-white/60 truncate">
                              {albumTrack.artist}
                            </div>
                          </div>
                        </div>
                        <Play className="w-3.5 h-3.5 text-white shrink-0 fill-current" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};
