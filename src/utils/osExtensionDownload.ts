import { buildFullBodyOsExtensionHtml, buildFullZenOfflineHtml } from './notchCompanionDownload';

export type OfflineTaskItem = {
  id: string;
  title: string;
  startTime: string;
  durationMin: number;
  completed: boolean;
};

function triggerDownload(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * EXISTING EXPORT — Preserved 100% intact (nothing removed).
 * Exports the full catalystOS manifest and standalone offline HTML package
 * so the complete OS runs directly as your browser homepage / new tab.
 */
export function downloadFullOsExtensionPack(
  tasks: OfflineTaskItem[],
  accentHex = '#34d399'
) {
  const manifest = JSON.stringify(
    {
      manifest_version: 3,
      name: 'catalystOS',
      version: '2.0.0',
      description: 'Full catalystOS workspace on your browser New Tab and Homepage.',
      chrome_url_overrides: {
        newtab: 'index.html',
      },
      permissions: ['storage'],
      action: {
        default_title: 'catalystOS',
      },
    },
    null,
    2
  );

  const readme = `catalystOS — Full Offline Package
=================================

Included files:
1. manifest.json  (Manifest V3 config pointing New Tab to index.html)
2. index.html     (Offline catalystOS package)

To apply as your full browser New Tab / Homepage:
- Build the project (npm run build) to output the complete dist/ folder (already includes manifest.json).
- Open chrome://extensions (or edge://extensions), enable Developer mode, and load the dist/ folder unpacked.
- Or copy index.html into a folder with manifest.json for standalone offline use.
`;

  const indexHtml = buildFullBodyOsExtensionHtml(tasks, accentHex);

  triggerDownload('manifest.json', manifest, 'application/json;charset=utf-8');
  window.setTimeout(() => {
    triggerDownload('index.html', indexHtml, 'text/html;charset=utf-8');
  }, 240);
  window.setTimeout(() => {
    triggerDownload('README-catalystOS.txt', readme, 'text/plain;charset=utf-8');
  }, 480);
}

/**
 * SEPARATE ZEN EXTENSION — Standalone Zen App browser extension (Manifest V3).
 */
export function downloadSeparateZenExtensionPack(
  tasks: OfflineTaskItem[],
  accentHex = '#facc15'
) {
  const manifest = JSON.stringify(
    {
      manifest_version: 3,
      name: 'Zen Study Ring (Standalone Extension)',
      version: '2.1.0',
      description: 'Separate Zen Mode Task Ring, Pomodoro, Golden FX & Map Archive on your New Tab.',
      chrome_url_overrides: {
        newtab: 'zen-newtab.html',
      },
      permissions: ['storage'],
      action: {
        default_title: 'Zen Study Ring',
      },
    },
    null,
    2
  );

  const readme = `Zen Study Ring — SEPARATE Standalone Extension
=============================================

Included files:
1. manifest.json       (MV3 Chrome/Edge/Brave Extension config)
2. zen-newtab.html     (Standalone Zen App with tasks & rings)

How to install:
1. Create a folder named "zen-extension" and place both files inside.
2. Open chrome://extensions (or edge://extensions).
3. Turn ON Developer mode -> click "Load unpacked" -> select "zen-extension".
4. Open a new tab to launch your standalone Zen App!
`;

  const zenHtml = buildFullZenOfflineHtml(tasks, accentHex, false);

  triggerDownload('manifest.json', manifest, 'application/json;charset=utf-8');
  window.setTimeout(() => {
    triggerDownload('zen-newtab.html', zenHtml, 'text/html;charset=utf-8');
  }, 240);
  window.setTimeout(() => {
    triggerDownload('README-Zen-Extension.txt', readme, 'text/plain;charset=utf-8');
  }, 480);
}

/**
 * SEPARATE FULL OS EXTENSION — Standalone catalystOS desktop extension (Manifest V3).
 */
export function downloadSeparateOsExtensionPack(
  tasks: OfflineTaskItem[],
  accentHex = '#38bdf8'
) {
  const manifest = JSON.stringify(
    {
      manifest_version: 3,
      name: 'catalystOS Desktop (Standalone Extension)',
      version: '2.1.0',
      description: 'Separate Full catalystOS Workspace & Quick Bar on your browser New Tab.',
      chrome_url_overrides: {
        newtab: 'os-newtab.html',
      },
      permissions: ['storage'],
      action: {
        default_title: 'catalystOS Desktop',
      },
    },
    null,
    2
  );

  const readme = `catalystOS Desktop — SEPARATE Standalone Extension
=================================================

Included files:
1. manifest.json       (MV3 Chrome/Edge/Brave Extension config)
2. os-newtab.html      (Full catalystOS offline desktop experience)

How to install:
1. Create a folder named "catalyst-os-extension" and place both files inside.
2. Open chrome://extensions (or edge://extensions).
3. Turn ON Developer mode -> click "Load unpacked" -> select "catalyst-os-extension".
`;

  const osHtml = buildFullBodyOsExtensionHtml(tasks, accentHex);

  triggerDownload('manifest.json', manifest, 'application/json;charset=utf-8');
  window.setTimeout(() => {
    triggerDownload('os-newtab.html', osHtml, 'text/html;charset=utf-8');
  }, 240);
  window.setTimeout(() => {
    triggerDownload('README-OS-Extension.txt', readme, 'text/plain;charset=utf-8');
  }, 480);
}

/**
 * MIXED FULL OS + ZEN EXTENSION — Unified combo package with instant switcher between
 * Full catalystOS Desktop and Standalone Zen Mode (nothing removed!).
 */
export function downloadMixedOsZenExtensionPack(
  tasks: OfflineTaskItem[],
  accentHex = '#facc15'
) {
  const manifest = JSON.stringify(
    {
      manifest_version: 3,
      name: 'catalystOS + Zen Mixed Suite',
      version: '2.1.0',
      description: 'Combined catalystOS Desktop + Zen Study Ring, Golden FX & 1000 Animations in one extension.',
      chrome_url_overrides: {
        newtab: 'index.html',
      },
      permissions: ['storage'],
      action: {
        default_title: 'catalystOS + Zen Suite',
      },
    },
    null,
    2
  );

  const switcherHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>catalystOS + Zen — Mixed Extension</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,sans-serif;background:#050810;color:#fff;height:100vh;display:flex;flex-direction:column;overflow:hidden}
  .bar{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;background:rgba(15,23,42,.92);border-bottom:1px solid rgba(255,255,255,.14);gap:10px}
  .title{font-size:13px;font-weight:700;letter-spacing:.02em;background:linear-gradient(90deg,#facc15,#34d399,#38bdf8);-webkit-background-clip:text;color:transparent}
  .tabs{display:flex;gap:6px}
  button{padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font-size:12px;font-weight:600;cursor:pointer;transition:.15s}
  button.active{background:${accentHex};color:#050810;border-color:${accentHex}}
  iframe{flex:1;width:100%;border:0;background:#050810}
</style>
</head>
<body>
  <div class="bar">
    <div class="title">catalystOS + Zen · Mixed Suite</div>
    <div class="tabs">
      <button id="btnOs" class="active" onclick="switchView('os')">Full OS Desktop</button>
      <button id="btnZen" onclick="switchView('zen')">Zen Ring Mode</button>
    </div>
  </div>
  <iframe id="frame" src="os-desktop.html"></iframe>
  <script>
    function switchView(v){
      document.getElementById('frame').src = v === 'zen' ? 'zen-mode.html' : 'os-desktop.html';
      document.getElementById('btnOs').classList.toggle('active', v === 'os');
      document.getElementById('btnZen').classList.toggle('active', v === 'zen');
    }
  </script>
</body>
</html>`;

  const readme = `catalystOS + Zen — MIXED Combined Extension
==========================================

Included files:
1. manifest.json     (MV3 Extension config pointing to index.html)
2. index.html        (Unified switcher between Full OS & Zen Mode)
3. os-desktop.html   (Full catalystOS Desktop view)
4. zen-mode.html     (Standalone Zen Study Ring view)

How to install:
1. Place all 4 files into a single folder named "catalyst-mixed-suite".
2. Open chrome://extensions (or edge://extensions).
3. Enable Developer mode -> "Load unpacked" -> select "catalyst-mixed-suite".
4. Open a new tab and switch freely between Full OS & Zen Mode!
`;

  const osHtml = buildFullBodyOsExtensionHtml(tasks, accentHex);
  const zenHtml = buildFullZenOfflineHtml(tasks, accentHex, false);

  triggerDownload('manifest.json', manifest, 'application/json;charset=utf-8');
  window.setTimeout(() => {
    triggerDownload('index.html', switcherHtml, 'text/html;charset=utf-8');
  }, 220);
  window.setTimeout(() => {
    triggerDownload('os-desktop.html', osHtml, 'text/html;charset=utf-8');
  }, 440);
  window.setTimeout(() => {
    triggerDownload('zen-mode.html', zenHtml, 'text/html;charset=utf-8');
  }, 660);
  window.setTimeout(() => {
    triggerDownload('README-Mixed-Pack.txt', readme, 'text/plain;charset=utf-8');
  }, 880);
}
