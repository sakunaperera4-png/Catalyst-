import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { ASSETS } from '../data/musicData';
import { AppleLogo } from './AppleLogo';

export interface CatalystUser {
  name: string;
  email: string;
  isGuest?: boolean;
  avatarUrl?: string;
  tagline?: string;
  googleConnected?: boolean;
  youtubeSyncedAt?: string;
}

interface LoginPageProps {
  onLogin: (user: CatalystUser) => void;
}

export const AVATAR_PRESETS = [
  ASSETS.avatarPopVocalist,
  ASSETS.coverCrimsonPulse,
  ASSETS.coverNeonDusk,
  ASSETS.coverCoastalDrive,
];

export async function resizeImageFileToDataUrl(file: File, maxSize = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(32, Math.round(img.width * scale));
        const h = Math.max(32, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('sakunaperera4@gmail.com');
  const [password, setPassword] = useState('••••••••');
  const [avatarUrl, setAvatarUrl] = useState<string>(ASSETS.avatarPopVocalist);
  const [showPassword, setShowPassword] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageFileToDataUrl(file, 192);
      setAvatarUrl(resized);
    } catch {
      setHasError(true);
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasError(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@') || password.trim().length < 4) {
      setHasError(true);
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const derivedName = trimmedEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      onLogin({
        name: derivedName || 'User',
        email: trimmedEmail,
        isGuest: false,
        avatarUrl,
      });
    }, 260);
  };

  const handleGuestContinue = () => {
    setIsSubmitting(true);
    window.setTimeout(() => {
      onLogin({
        name: 'Guest',
        email: 'guest@catalyst-webos.app',
        isGuest: true,
        avatarUrl,
      });
    }, 180);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/55 backdrop-blur-2xl p-6">
      {/* Subtle horizontal architectural lines backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
          backgroundSize: '100% 72px',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[300px] flex flex-col items-center"
      >
        <AppleLogo className="w-9 h-11 fill-white/90 mb-5 drop-shadow-[0_4px_16px_rgba(255,255,255,0.25)]" />

        {/* Minimal Hairline Avatar Ring */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Profile"
          className="relative w-16 h-16 rounded-full p-[2px] bg-gradient-to-b from-white/45 to-white/10 mb-8 transition-transform hover:scale-105 cursor-pointer"
        >
          <img
            src={avatarUrl}
            alt=""
            className="w-full h-full rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
        </button>

        {/* Line-only Minimal Inputs */}
        <form onSubmit={handleSubmit} className="w-full space-y-6">
          <div className="relative">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setHasError(false);
              }}
              aria-label="Email"
              required
              className={`w-full h-10 bg-transparent border-b ${
                hasError ? 'border-rose-400/80' : 'border-white/30 focus:border-white/90'
              } text-[13.5px] text-white text-center tracking-wide outline-none transition-colors`}
            />
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setHasError(false);
              }}
              aria-label="Password"
              required
              className={`w-full h-10 px-8 bg-transparent border-b ${
                hasError ? 'border-rose-400/80' : 'border-white/30 focus:border-white/90'
              } text-[14px] text-white text-center tracking-[0.22em] outline-none transition-colors`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide' : 'Show'}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-white/45 hover:text-white/90 transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Minimal hairline submit trigger */}
          <div className="pt-2 flex flex-col items-center gap-5">
            <AnimatePresence>
              <motion.button
                type="submit"
                disabled={isSubmitting}
                whileTap={{ scale: 0.94 }}
                aria-label="Enter"
                className="w-11 h-11 rounded-full border border-white/35 hover:border-white/90 hover:bg-white/10 text-white flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </AnimatePresence>

            <button
              type="button"
              onClick={handleGuestContinue}
              disabled={isSubmitting}
              aria-label="Continue"
              className="w-14 h-[2px] rounded-full bg-white/25 hover:bg-white/75 hover:w-20 transition-all cursor-pointer"
            />
          </div>
        </form>
      </motion.div>
    </div>
  );
};
