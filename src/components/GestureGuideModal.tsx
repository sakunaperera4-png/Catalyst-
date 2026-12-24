import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Keyboard,
  PictureInPicture2,
  Power,
  X,
} from 'lucide-react';

interface GestureGuideModalProps {
  onClose: () => void;
  onTestVolumeHud: () => void;
  onTestStop: () => void;
  onTestStandby: () => void;
  onTestPopup: () => void;
  onTestDownloadCurrent: () => void;
  onTestNextTrack: () => void;
}

export const GestureGuideModal: React.FC<GestureGuideModalProps> = ({
  onClose,
  onTestVolumeHud,
  onTestStop,
  onTestStandby,
  onTestPopup,
  onTestDownloadCurrent,
  onTestNextTrack,
}) => {
  const shortcuts = [
    {
      icon: <ArrowUpDown className="w-4 h-4 text-emerald-300" />,
      title: 'Volume & Mute (Up / Down / M)',
      desc: 'Press Up / Down arrows (or scroll on right panel) for volume, and M to mute or unmute active Music or Video.',
      actionLabel: 'Test HUD',
      onTest: onTestVolumeHud,
    },
    {
      icon: <Keyboard className="w-4 h-4 text-emerald-300" />,
      title: 'Play, Pause & Stop (Space)',
      desc: 'Press Space (or K) to Play/Pause active Music or Video. Hold Dock 1s to Stop & reset to 0:00.',
      actionLabel: 'Test Stop',
      onTest: onTestStop,
    },
    {
      icon: <ArrowLeftRight className="w-4 h-4 text-emerald-300" />,
      title: 'Seek & Skip (Left / Right)',
      desc: 'Press Left / Right to seek -10s / +10s. Hold Shift + Left / Right (or swipe Hero/Dock) for Prev / Next track.',
      actionLabel: 'Next Track',
      onTest: onTestNextTrack,
    },
    {
      icon: <Power className="w-4 h-4 text-emerald-300" />,
      title: 'Material Screensaver & Fullscreen (S / F)',
      desc: 'Press S (or triple-click) for Material Clock Screensaver with live OS wallpaper. Press F in Video for Fullscreen.',
      actionLabel: 'Open Screensaver',
      onTest: () => {
        onClose();
        onTestStandby();
      },
    },
    {
      icon: <ArrowRight className="w-4 h-4 text-emerald-300" />,
      title: 'Drag Right to Download',
      desc: 'Drag right on any track row or click its download icon to save offline or via ssyoutube.com.',
      actionLabel: 'Download Current',
      onTest: onTestDownloadCurrent,
    },
    {
      icon: <PictureInPicture2 className="w-4 h-4 text-emerald-300" />,
      title: 'Floating Mini-Player',
      desc: 'Click the PiP icon or drag down from the top banner to open the draggable desktop popup.',
      actionLabel: 'Open Popup',
      onTest: () => {
        onClose();
        onTestPopup();
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-transparent backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-xl rounded-[24px] bg-white/[0.05] backdrop-blur-2xl border border-white/20 p-5 text-white shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/12">
          <h3 className="font-display text-lg font-bold">PC Shortcuts & Trackpad Gestures</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts guide"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
          {shortcuts.map((g) => (
            <div
              key={g.title}
              className="rounded-2xl bg-white/8 border border-white/12 p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-center gap-2 font-semibold text-[13px]">
                  {g.icon}
                  <span>{g.title}</span>
                </div>
                <p className="text-[11.5px] text-white/65 mt-1 leading-relaxed">{g.desc}</p>
              </div>
              <button
                type="button"
                onClick={g.onTest}
                className="self-start px-3 py-1 rounded-full bg-white/15 hover:bg-emerald-400 hover:text-emerald-950 text-[11px] font-semibold transition-colors"
              >
                {g.actionLabel}
              </button>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};
