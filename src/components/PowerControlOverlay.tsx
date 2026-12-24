import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Moon, Power, RotateCcw, X } from 'lucide-react';
import { AppleLogo } from './AppleLogo';

export type PowerState = 'on' | 'menu' | 'powering-off' | 'off' | 'sleeping';

interface PowerControlOverlayProps {
  state: PowerState;
  onSelectPowerOff: () => void;
  onSelectSleep: () => void;
  onWakeOrCancel: () => void;
}

function downloadFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadSleepHelper(platform: 'windows' | 'mac' | 'bridge') {
  if (platform === 'windows') {
    downloadFile('catalyst-sleep-pc.bat', '@echo off\r\nrundll32.exe powrprof.dll,SetSuspendState 0,1,0\r\n');
    return;
  }
  if (platform === 'mac') {
    downloadFile('catalyst-sleep-mac.command', '#!/bin/bash\npmset sleepnow\n');
    return;
  }
  downloadFile(
    'catalyst-sleep-bridge.mjs',
    `// Run locally: node catalyst-sleep-bridge.mjs\n` +
      `import http from 'node:http';\nimport { exec } from 'node:child_process';\n` +
      `const cmd = process.platform === 'win32' ? 'rundll32.exe powrprof.dll,SetSuspendState 0,1,0' : process.platform === 'darwin' ? 'pmset sleepnow' : 'systemctl suspend';\n` +
      `http.createServer((req, res) => {\n` +
      `  res.setHeader('Access-Control-Allow-Origin', '*');\n` +
      `  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');\n` +
      `  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }\n` +
      `  if (req.method === 'POST' && req.url === '/sleep') {\n` +
      `    res.writeHead(200, { 'Content-Type': 'application/json' });\n` +
      `    res.end(JSON.stringify({ ok: true }));\n` +
      `    exec(cmd);\n    return;\n  }\n` +
      `  res.writeHead(404); res.end();\n` +
      `}).listen(4199, '127.0.0.1', () => console.log('Catalyst PC Sleep Bridge listening on http://127.0.0.1:4199'));\n`
  );
}

const SLEEP_BRIDGE_KEY = 'catalyst_pc_sleep_bridge_url_v1';

export const PowerControlOverlay: React.FC<PowerControlOverlayProps> = ({
  state,
  onSelectPowerOff,
  onSelectSleep,
  onWakeOrCancel,
}) => {
  const [bridgeUrl, setBridgeUrl] = React.useState<string>(() => {
    try {
      return window.localStorage.getItem(SLEEP_BRIDGE_KEY) || 'http://127.0.0.1:4199/sleep';
    } catch {
      return 'http://127.0.0.1:4199/sleep';
    }
  });
  const [bridgeStatus, setBridgeStatus] = React.useState<string | null>(null);

  const handleSleepViaBridge = async () => {
    setBridgeStatus('Sending sleep command to PC…');
    try {
      window.localStorage.setItem(SLEEP_BRIDGE_KEY, bridgeUrl);
    } catch {
      // ignore
    }
    try {
      const resp = await fetch(bridgeUrl, { method: 'POST' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      setBridgeStatus('Sleep signal sent to your PC.');
      onSelectSleep();
    } catch {
      setBridgeStatus('Bridge not running locally. Run catalyst-sleep-bridge.mjs or use .bat/.command below.');
    }
  };

  useEffect(() => {
    if (state !== 'sleeping') return;
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [state]);

  return (
    <AnimatePresence>
      {state === 'menu' && (
        <motion.div
          key="power-menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onWakeOrCancel}
          className="fixed inset-0 z-[130] bg-black/65 backdrop-blur-2xl flex items-center justify-center p-6 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-[28px] bg-slate-950/92 border border-white/15 p-6 text-white space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AppleLogo className="w-5 h-6 fill-white/90" />
                <span className="font-display text-[17px] font-bold">Power Options</span>
              </div>
              <button
                type="button"
                onClick={onWakeOrCancel}
                aria-label="Close power menu"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onSelectSleep}
                className="rounded-2xl bg-indigo-500/18 hover:bg-indigo-500/28 border border-indigo-300/30 p-4 flex flex-col items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Moon className="w-6 h-6 text-indigo-200" />
                <span className="text-[13px] font-semibold">Sleep Screen</span>
              </button>

              <button
                type="button"
                onClick={onSelectPowerOff}
                className="rounded-2xl bg-rose-500/20 hover:bg-rose-500/32 border border-rose-300/35 p-4 flex flex-col items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Power className="w-6 h-6 text-rose-200" />
                <span className="text-[13px] font-semibold">Power Off</span>
              </button>
            </div>

            {/* PC Sleep Bridge (browsers cannot force OS sleep without a local helper) */}
            <div className="rounded-xl bg-white/[0.05] border border-white/10 p-3 space-y-2 text-[11px] text-white/70">
              <div className="font-semibold text-white/90">Connect PC &amp; Hardware Sleep</div>
              <p className="leading-snug text-white/55">
                Browsers block direct PC sleep for security. Run the tiny local bridge once, or download a 1-click script:
              </p>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={bridgeUrl}
                  onChange={(e) => setBridgeUrl(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-black/40 border border-white/15 text-[10.5px] font-mono text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleSleepViaBridge()}
                  className="px-2.5 py-1 rounded-lg bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-bold text-[10.5px] whitespace-nowrap cursor-pointer"
                >
                  Sleep PC
                </button>
              </div>
              {bridgeStatus && (
                <div className="text-[10px] text-amber-200/90 leading-snug">{bridgeStatus}</div>
              )}
              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => downloadSleepHelper('windows')}
                  className="py-1.5 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center justify-center gap-1 cursor-pointer text-[10px]"
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>Windows</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSleepHelper('mac')}
                  className="py-1.5 px-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center justify-center gap-1 cursor-pointer text-[10px]"
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>macOS</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadSleepHelper('bridge')}
                  className="py-1.5 px-1.5 rounded-lg bg-indigo-400/20 hover:bg-indigo-400/35 text-indigo-100 font-medium flex items-center justify-center gap-1 cursor-pointer text-[10px]"
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>Bridge</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Apple Logo Power-Off Outro */}
      {state === 'powering-off' && (
        <motion.div
          key="powering-off"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-[140] bg-black flex flex-col items-center justify-center gap-7 select-none"
        >
          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={{ opacity: [1, 0.9, 0], scale: [1, 0.96, 0.9] }}
            transition={{ duration: 2.8, ease: 'easeInOut' }}
          >
            <AppleLogo className="w-20 h-24 fill-white" />
          </motion.div>
          <motion.div
            initial={{ scaleX: 1, opacity: 0.8 }}
            animate={{ scaleX: 0, opacity: 0 }}
            transition={{ duration: 2.6, ease: 'easeInOut' }}
            className="w-40 h-[3px] rounded-full bg-white/60 origin-center"
          />
          <motion.span
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 2.5 }}
            className="text-[12px] tracking-[0.2em] text-white/65"
          >
            CatalystOS
          </motion.span>
        </motion.div>
      )}

      {/* Powered Off / Sleeping Dark Screen */}
      {(state === 'off' || state === 'sleeping') && (
        <motion.div
          key="power-dark"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onWakeOrCancel}
          className="fixed inset-0 z-[140] bg-black flex flex-col items-center justify-center gap-4 select-none cursor-pointer"
        >
          <button
            type="button"
            onClick={onWakeOrCancel}
            className="group flex flex-col items-center gap-3 opacity-30 hover:opacity-90 transition-opacity cursor-pointer"
          >
            {state === 'sleeping' ? (
              <Moon className="w-8 h-8 text-white/80" />
            ) : (
              <RotateCcw className="w-7 h-7 text-white/80" />
            )}
            <span className="text-[11.5px] tracking-[0.16em] uppercase text-white/80">
              {state === 'sleeping' ? 'Sleeping · Tap to Wake' : 'Powered Off · Tap to Start'}
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
