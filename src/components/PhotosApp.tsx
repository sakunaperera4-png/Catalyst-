import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
  RotateCw,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';
import {
  deleteStoredPhoto,
  listStoredPhotos,
  saveStoredPhoto,
  updateStoredPhoto,
  type HydratedPhotoItem,
} from '../utils/vaultStorage';

interface PhotosAppProps {
  onUseAsWallpaper?: (file: File) => void;
  onShowToast?: (msg: string) => void;
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
}

export const PhotosApp: React.FC<PhotosAppProps> = ({
  onUseAsWallpaper,
  onShowToast = () => {},
  isSplit = false,
  isMaximized = false,
  onClose = () => {},
  onMinimize = () => {},
  onToggleMaximize = () => {},
  onSnapLeft,
  onSnapRight,
}) => {
  const [photos, setPhotos] = useState<HydratedPhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'camera' | 'uploads' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotationDeg, setRotationDeg] = useState(0);

  // Live Camera Capture State
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    const items = await listStoredPhotos();
    setPhotos(items);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment' = facingMode) => {
      stopCameraStream();
      setCameraError(null);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API unavailable in this browser context. You can still upload photos.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setCameraReady(true);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Permission denied';
        setCameraError(
          `Could not open camera (${msg}). Allow camera permission or upload a photo file below.`
        );
      }
    },
    [facingMode, stopCameraStream]
  );

  useEffect(() => {
    if (cameraOpen) {
      void startCamera(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [cameraOpen, facingMode, startCamera, stopCameraStream]);

  const handleCapturePhoto = async () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) {
      onShowToast('Camera feed not ready yet');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    if (!blob) return;

    const now = new Date();
    const title = `Photo_${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(/:/g, '-')}`;
    const item = await saveStoredPhoto({
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      source: 'camera',
      mimeType: 'image/jpeg',
      width: canvas.width,
      height: canvas.height,
      favorite: false,
      blob,
      createdAt: Date.now(),
    });
    setPhotos((prev) => [item, ...prev]);
    setSelectedId(item.id);
    setCameraOpen(false);
    onShowToast(`Captured "${title}" to Catalyst Photos`);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const added: HydratedPhotoItem[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      let width = 0;
      let height = 0;
      try {
        const bmp = await createImageBitmap(file);
        width = bmp.width;
        height = bmp.height;
        bmp.close();
      } catch {
        // ignore
      }
      const saved = await saveStoredPhoto({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        source: 'upload',
        mimeType: file.type || 'image/jpeg',
        width,
        height,
        favorite: false,
        blob: file,
        createdAt: Date.now(),
      });
      added.push(saved);
    }

    if (added.length > 0) {
      setPhotos((prev) => [...added, ...prev]);
      setSelectedId(added[0].id);
      onShowToast(`Saved ${added.length} photo${added.length > 1 ? 's' : ''} to Catalyst Photos`);
    }
  };

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((p) => {
      if (filterTab === 'camera' && p.source !== 'camera') return false;
      if (filterTab === 'uploads' && p.source !== 'upload') return false;
      if (filterTab === 'favorites' && !p.favorite) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [photos, filterTab, searchQuery]);

  const activeIndex = useMemo(
    () => filteredPhotos.findIndex((p) => p.id === selectedId),
    [filteredPhotos, selectedId]
  );
  const activePhoto = activeIndex >= 0 ? filteredPhotos[activeIndex] : null;

  const handleToggleFavorite = async (photo: HydratedPhotoItem) => {
    const next = !photo.favorite;
    setPhotos((prev) => prev.map((p) => (p.id === photo.id ? { ...p, favorite: next } : p)));
    await updateStoredPhoto(photo.id, { favorite: next });
  };

  const handleDeletePhoto = async (photo: HydratedPhotoItem) => {
    await deleteStoredPhoto(photo.id);
    URL.revokeObjectURL(photo.objectUrl);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    if (selectedId === photo.id) {
      setSelectedId(null);
      setZoom(1);
      setRotationDeg(0);
    }
    onShowToast(`Deleted "${photo.title}"`);
  };

  const handleDownloadPhoto = (photo: HydratedPhotoItem) => {
    const a = document.createElement('a');
    a.href = photo.objectUrl;
    const ext = photo.mimeType.includes('png') ? 'png' : 'jpg';
    a.download = `${photo.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onShowToast(`Downloading "${photo.title}"`);
  };

  const handleApplyWallpaper = (photo: HydratedPhotoItem) => {
    if (!onUseAsWallpaper) return;
    const ext = photo.mimeType.includes('png') ? 'png' : 'jpg';
    const file = new File([photo.blob], `${photo.title}.${ext}`, { type: photo.mimeType });
    onUseAsWallpaper(file);
  };

  const stepPhoto = (dir: -1 | 1) => {
    if (filteredPhotos.length === 0) return;
    const nextIdx =
      activeIndex < 0
        ? 0
        : (activeIndex + dir + filteredPhotos.length) % filteredPhotos.length;
    setSelectedId(filteredPhotos[nextIdx].id);
    setZoom(1);
    setRotationDeg(0);
  };

  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1380px]'
      } h-full max-h-[840px] flex flex-col overflow-hidden`}
    >
      <MacWindowControls
        title="CATALYST PHOTOS"
        subtitle="Camera Capture · Persistent Gallery · Lightbox Viewer · Wallpapers"
        isMaximized={isMaximized}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        onSnapLeft={onSnapLeft}
        onSnapRight={onSnapRight}
      />

      {/* Top Toolbar */}
      <div className="px-4 sm:px-6 py-3 border-b border-white/12 bg-white/[0.04] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'all', label: `All (${photos.length})` },
              { id: 'camera', label: 'Camera' },
              { id: 'uploads', label: 'Uploaded' },
              { id: 'favorites', label: 'Favorites' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-colors ${
                filterTab === t.id
                  ? 'bg-emerald-400 text-emerald-950'
                  : 'bg-white/10 hover:bg-white/18 text-white/80'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter photos..."
            aria-label="Filter photos"
            className="h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-[12px] text-white placeholder:text-white/45 outline-none focus:border-emerald-300 w-36 sm:w-44"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleUploadFiles}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3.5 rounded-xl bg-white/14 hover:bg-white/24 border border-white/20 text-[12px] font-semibold text-white flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-sky-300" />
            <span>Add Photos</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCameraOpen((v) => !v);
              setSelectedId(null);
            }}
            className={`h-9 px-3.5 rounded-xl text-[12px] font-bold flex items-center gap-1.5 transition-colors ${
              cameraOpen
                ? 'bg-rose-500/85 text-white'
                : 'bg-emerald-400 hover:bg-emerald-300 text-emerald-950'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{cameraOpen ? 'Close Camera' : 'Take Photo'}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Live Camera Studio */}
        {cameraOpen ? (
          <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-950/50 gap-4 overflow-y-auto">
            <div className="relative w-full max-w-2xl aspect-video rounded-3xl overflow-hidden border border-white/25 bg-black shadow-2xl flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              {!cameraReady && !cameraError && (
                <div className="absolute inset-0 flex items-center justify-center text-white/75 text-sm">
                  Starting camera...
                </div>
              )}
              {cameraError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 gap-3">
                  <Camera className="w-10 h-10 text-amber-300" />
                  <p className="text-sm text-white/85 max-w-md">{cameraError}</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-emerald-400 text-emerald-950 text-xs font-bold"
                  >
                    Upload Photo Instead
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
                className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 text-xs font-semibold text-white flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Flip Camera</span>
              </button>
              <button
                type="button"
                disabled={!cameraReady}
                onClick={handleCapturePhoto}
                className="px-6 py-3 rounded-full bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 text-emerald-950 text-sm font-extrabold flex items-center gap-2 shadow-xl"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Photo</span>
              </button>
            </div>
          </div>
        ) : activePhoto ? (
          /* Fullscreen Lightbox Photo Viewer */
          <div className="flex-1 flex flex-col bg-slate-950/60 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/12 flex flex-wrap items-center justify-between gap-2 bg-slate-950/45 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setZoom(1);
                    setRotationDeg(0);
                  }}
                  className="px-3 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-xs font-semibold flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Gallery</span>
                </button>
                <span className="text-sm font-bold text-white truncate">{activePhoto.title}</span>
                {activePhoto.width > 0 && (
                  <span className="text-[11px] font-mono text-white/55 tabular-nums">
                    {activePhoto.width}×{activePhoto.height}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  aria-label="Zoom out"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-white/80 w-11 text-center tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  aria-label="Zoom in"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                  aria-label="Rotate 90 degrees"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(activePhoto)}
                  aria-label="Favorite photo"
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    activePhoto.favorite
                      ? 'bg-rose-500/30 text-rose-300'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${activePhoto.favorite ? 'fill-current' : ''}`} />
                </button>
                {onUseAsWallpaper && (
                  <button
                    type="button"
                    onClick={() => handleApplyWallpaper(activePhoto)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-[11.5px] font-bold flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Use as Wallpaper</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadPhoto(activePhoto)}
                  aria-label="Download photo"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePhoto(activePhoto)}
                  aria-label="Delete photo"
                  className="w-8 h-8 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 relative flex items-center justify-center p-4 overflow-hidden">
              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepPhoto(-1)}
                    aria-label="Previous photo"
                    className="absolute left-3 z-10 w-10 h-10 rounded-full bg-slate-950/65 hover:bg-slate-900 border border-white/20 flex items-center justify-center text-white"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepPhoto(1)}
                    aria-label="Next photo"
                    className="absolute right-3 z-10 w-10 h-10 rounded-full bg-slate-950/65 hover:bg-slate-900 border border-white/20 flex items-center justify-center text-white"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              <img
                src={activePhoto.objectUrl}
                alt={activePhoto.title}
                style={{
                  transform: `scale(${zoom}) rotate(${rotationDeg}deg)`,
                }}
                className="max-w-full max-h-full object-contain rounded-xl transition-transform duration-200 shadow-2xl select-none"
              />
            </div>
          </div>
        ) : (
          /* Photo Grid */
          <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-4 sm:p-6">
            {loading ? (
              <div className="h-full flex items-center justify-center text-white/65 text-sm">
                Loading your saved photos...
              </div>
            ) : filteredPhotos.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-4">
                <span className="w-16 h-16 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center text-emerald-300">
                  <ImageIcon className="w-8 h-8" />
                </span>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold text-white">
                    No Photos in Catalyst Gallery Yet
                  </h3>
                  <p className="text-xs text-white/65 max-w-md">
                    Capture a live photo with your webcam or upload photos from your computer. All photos stay saved locally and can be viewed full screen or set as wallpaper.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Take a Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-white/14 hover:bg-white/24 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Images</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {filteredPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative rounded-2xl overflow-hidden bg-white/8 border border-white/15 aspect-[4/3] cursor-pointer hover:border-emerald-300/60 transition-all shadow-lg"
                    onClick={() => {
                      setSelectedId(photo.id);
                      setZoom(1);
                      setRotationDeg(0);
                    }}
                  >
                    <img
                      src={photo.objectUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/80 via-black/35 to-transparent flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-white truncate">
                          {photo.title}
                        </div>
                        <div className="text-[10px] text-white/65">
                          {photo.source === 'camera' ? 'Camera' : 'Uploaded'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 opacity-90 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleFavorite(photo);
                          }}
                          aria-label="Favorite"
                          className="w-6 h-6 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center"
                        >
                          <Heart
                            className={`w-3 h-3 ${
                              photo.favorite ? 'text-rose-400 fill-rose-400' : 'text-white'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeletePhoto(photo);
                          }}
                          aria-label="Delete photo"
                          className="w-6 h-6 rounded-full bg-black/50 hover:bg-rose-500/80 text-white flex items-center justify-center"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/45 text-white/85 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
