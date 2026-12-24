import { NOTCH_STYLE_OPTIONS, type NotchStyle } from '../data/osEffects';

/**
 * Downloads a standalone single-file HTML Quick Notch Browser Companion
 * that users can open in a tab, bookmark bar, or browser startup homepage.
 * Note: UI copy intentionally avoids technical add-on jargon.
 */
export function downloadNotchCompanionHtml(activeStyle: NotchStyle = 'obsidian', brand = 'Catalyst 28') {
  const styleMeta = NOTCH_STYLE_OPTIONS.find((s) => s.id === activeStyle) || NOTCH_STYLE_OPTIONS[0];
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${brand} — Quick Notch Bar</title>
<style>
  :root{--bg:#06111a;--mint:#6ee7b7;--ink:#f1f5f9;--muted:rgba(241,245,249,0.62);--ear:${styleMeta.earColor};}
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
  body{min-height:100vh;background:radial-gradient(circle at 20% 20%,rgba(16,185,129,0.22),transparent 42%),radial-gradient(circle at 80% 75%,rgba(56,189,248,0.18),transparent 45%),linear-gradient(155deg,#071420,#040a12);color:var(--ink);display:flex;flex-direction:column;align-items:center;overflow-x:hidden}
  .notch-wrap{position:fixed;top:0;left:50%;transform:translateX(-50%);display:flex;align-items:flex-start;z-index:20}
  .ear{width:18px;height:18px;display:block}
  .notch{background:var(--ear);backdrop-filter:blur(26px);-webkit-backdrop-filter:blur(26px);border:1px solid rgba(255,255,255,0.2);border-top:none;border-radius:0 0 20px 20px;min-width:240px;padding:7px 20px;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;box-shadow:0 14px 36px rgba(0,0,0,0.48);transition:all .26s cubic-bezier(.22,1,.36,1)}
  .notch:hover{min-width:300px;padding:9px 24px}
  .dot{width:8px;height:8px;border-radius:999px;background:var(--mint);box-shadow:0 0 12px rgba(110,231,183,.8)}
  .brand{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#fff}
  .clock-mini{font-size:11px;font-variant-numeric:tabular-nums;color:var(--muted)}
  .drawer{position:fixed;top:40px;left:50%;transform:translateX(-50%) scale(.96);opacity:0;pointer-events:none;width:min(420px,92vw);border-radius:22px;background:rgba(15,23,42,0.72);backdrop-filter:blur(28px);border:1px solid rgba(255,255,255,0.18);padding:16px;box-shadow:0 24px 60px rgba(0,0,0,.55);transition:all .22s ease;z-index:19}
  .drawer.open{opacity:1;pointer-events:auto;transform:translateX(-50%) scale(1)}
  .center{margin-top:118px;width:min(580px,92vw);text-align:center;display:flex;flex-direction:column;align-items:center;gap:22px}
  .big-clock{font-size:clamp(54px,10vw,92px);font-weight:300;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;line-height:1}
  .date{font-size:13px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase}
  form.search{width:100%;display:flex;gap:8px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(24px);border-radius:999px;padding:7px 10px 7px 18px}
  form.search input{flex:1;background:transparent;border:none;outline:none;color:#fff;font-size:14px}
  form.search button{border:none;border-radius:999px;background:var(--mint);color:#042f2e;font-weight:700;padding:8px 18px;cursor:pointer}
  .card{width:100%;text-align:left;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.14);backdrop-filter:blur(24px);border-radius:20px;padding:16px}
  .row{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .btn{border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.1);color:#fff;border-radius:12px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer}
  .btn:hover{background:rgba(255,255,255,0.18)}
  .btn.mint{background:var(--mint);color:#064e3b;border-color:transparent}
  .styles{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:10px}
  .task-item{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:13px}
  .task-item:last-child{border-bottom:none}
  .check{width:18px;height:18px;border-radius:999px;border:1.5px solid var(--mint);background:transparent;cursor:pointer;display:grid;place-items:center;color:#042f2e;font-size:11px;font-weight:800}
  .check.done{background:var(--mint)}
  .timer{font-size:28px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mint)}
</style>
</head>
<body>
  <div class="notch-wrap">
    <svg class="ear" viewBox="0 0 18 18"><path d="M18 0 L18 18 A18 18 0 0 0 0 0 Z" fill="var(--ear)"/></svg>
    <div class="notch" id="notchToggle" title="Click for Quick Notch Tools">
      <span class="dot"></span>
      <span class="brand">${brand}</span>
      <span class="clock-mini" id="notchClock">--:--</span>
    </div>
    <svg class="ear" viewBox="0 0 18 18"><path d="M0 0 L0 18 A18 18 0 0 1 18 0 Z" fill="var(--ear)"/></svg>
  </div>

  <div class="drawer" id="drawer">
    <div class="row" style="margin-bottom:10px">
      <strong>Quick Focus Timer</strong>
      <span class="timer" id="timerDisplay">25:00</span>
    </div>
    <div class="row" style="gap:6px;margin-bottom:12px">
      <button class="btn mint" id="timerStart">Start / Pause</button>
      <button class="btn" id="timerReset">Reset 25m</button>
      <button class="btn" id="timerBreak">Break 5m</button>
    </div>
    <div style="font-size:11px;color:var(--muted);margin-bottom:4px">Margin Notch Style</div>
    <div class="styles" id="styleGrid"></div>
  </div>

  <main class="center">
    <div>
      <div class="big-clock" id="bigClock">00:00</div>
      <div class="date" id="bigDate"></div>
    </div>

    <form class="search" id="searchForm">
      <input id="searchInput" placeholder="Search the web or press / to focus..." autocomplete="off" />
      <button type="submit">Go</button>
    </form>

    <section class="card">
      <div class="row" style="margin-bottom:10px">
        <strong style="font-size:13px">Daily Targets (Bio · Chem · Phys)</strong>
        <button class="btn mint" id="addTarget">+ Add</button>
      </div>
      <div id="targetList"></div>
    </section>
  </main>

<script>
const STYLES=${JSON.stringify(
    NOTCH_STYLE_OPTIONS.map((s) => ({ id: s.id, label: s.label, ear: s.earColor }))
  )};
const drawer=document.getElementById('drawer');
document.getElementById('notchToggle').onclick=()=>drawer.classList.toggle('open');
const styleGrid=document.getElementById('styleGrid');
const savedEar=localStorage.getItem('catalyst_notch_ear');
if(savedEar)document.documentElement.style.setProperty('--ear',savedEar);
STYLES.forEach(s=>{
  const b=document.createElement('button');b.className='btn';b.textContent=s.label;
  b.onclick=()=>{document.documentElement.style.setProperty('--ear',s.ear);localStorage.setItem('catalyst_notch_ear',s.ear);};
  styleGrid.appendChild(b);
});
function tickClock(){
  const d=new Date();
  const hm=d.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
  document.getElementById('notchClock').textContent=hm;
  document.getElementById('bigClock').textContent=hm;
  document.getElementById('bigDate').textContent=d.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric',year:'numeric'});
}
tickClock();setInterval(tickClock,1000);
let secs=1500,running=false,iv=null;
function renderTimer(){
  const m=String(Math.floor(secs/60)).padStart(2,'0'),s=String(secs%60).padStart(2,'0');
  document.getElementById('timerDisplay').textContent=m+':'+s;
}
document.getElementById('timerStart').onclick=()=>{
  running=!running;
  if(running){iv=setInterval(()=>{if(secs>0){secs--;renderTimer();}else{clearInterval(iv);running=false;}},1000);}else clearInterval(iv);
};
document.getElementById('timerReset').onclick=()=>{clearInterval(iv);running=false;secs=1500;renderTimer();};
document.getElementById('timerBreak').onclick=()=>{clearInterval(iv);running=false;secs=300;renderTimer();};
document.getElementById('searchForm').onsubmit=(e)=>{
  e.preventDefault();const q=document.getElementById('searchInput').value.trim();if(!q)return;
  const u=q.includes('.')&&!q.includes(' ')?(q.startsWith('http')?q:'https://'+q):'https://www.google.com/search?q='+encodeURIComponent(q);
  window.open(u,'_blank','noopener');
};
window.addEventListener('keydown',(e)=>{if(e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();document.getElementById('searchInput').focus();}});
let targets=JSON.parse(localStorage.getItem('catalyst_notch_targets')||'null')||[
  {id:'1',text:'Physics Study Pack',done:false},
  {id:'2',text:'Chemistry Past Paper MCQ',done:false},
  {id:'3',text:'Biology Revision Notes',done:false}
];
function renderTargets(){
  localStorage.setItem('catalyst_notch_targets',JSON.stringify(targets));
  const el=document.getElementById('targetList');el.innerHTML='';
  targets.forEach(t=>{
    const row=document.createElement('div');row.className='task-item';
    const c=document.createElement('button');c.className='check'+(t.done?' done':'');c.textContent=t.done?'✓':'';
    c.onclick=()=>{t.done=!t.done;renderTargets();};
    const span=document.createElement('span');span.textContent=t.text;span.style.flex='1';
    if(t.done){span.style.opacity='.45';span.style.textDecoration='line-through';}
    const del=document.createElement('button');del.className='btn';del.textContent='×';del.style.padding='2px 8px';
    del.onclick=()=>{targets=targets.filter(x=>x.id!==t.id);renderTargets();};
    row.append(c,span,del);el.appendChild(row);
  });
}
renderTargets();
document.getElementById('addTarget').onclick=()=>{
  const txt=prompt('New daily target:');if(!txt||!txt.trim())return;
  targets.push({id:String(Date.now()),text:txt.trim(),done:false});renderTargets();
};
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Catalyst-Quick-Notch-Pack.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function buildFullZenOfflineHtml(
  tasks: Array<{ id: string; title: string; startTime: string; durationMin: number; completed: boolean }>,
  defaultAccent = '#6ee7b7',
  showOsQuickBar = false
): string {
  const safeTasksJson = JSON.stringify(tasks).replace(/</g, '\\u003c');
  const safeAccent = /^#[0-9a-fA-F]{3,6}$/.test(defaultAccent) ? defaultAccent : '#6ee7b7';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${showOsQuickBar ? 'Catalyst OS — Offline Zen Dashboard' : 'Zen App — Full Offline Edition'}</title>
<style>
  :root{--accent:${safeAccent};--bg:#06121a;--ink:#f8fafc;--muted:rgba(248,250,252,.58)}
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
  body{min-height:100vh;background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--accent) 22%,transparent),transparent 54%),linear-gradient(160deg,#08151d,#04090e);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:18px 24px;overflow-x:hidden;transition:background .5s ease}
  .intro{position:fixed;inset:0;z-index:90;background:radial-gradient(circle at 50% 48%,color-mix(in srgb,var(--accent) 18%,#07111a),#03060a 72%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;transition:opacity .65s ease,visibility .65s ease}
  .intro.hide{opacity:0;visibility:hidden;pointer-events:none}
  .enso{stroke-dasharray:520;stroke-dashoffset:520;animation:drawEnso 1.5s cubic-bezier(.22,1,.36,1) forwards}
  .katana{transform:translateX(-120%);animation:slash .85s .55s cubic-bezier(.16,1,.3,1) forwards}
  @keyframes drawEnso{to{stroke-dashoffset:0}}
  @keyframes slash{to{transform:translateX(120%)}}
  @keyframes spinSlow{from{transform:rotate(0)}to{transform:rotate(360deg)}}
  .top{width:100%;max-width:1180px;display:flex;align-items:center;justify-content:space-between;gap:10px;transition:opacity .35s;flex-wrap:wrap;z-index:20}
  .dim .top,.dim .bottom,.dim .days{opacity:.08}
  .dim .top:hover,.dim .bottom:hover,.dim .days:hover{opacity:1}
  .tabs{display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);flex-wrap:wrap}
  .tab{padding:6px 12px;border-radius:999px;border:0;background:transparent;color:rgba(255,255,255,.68);font-size:11.5px;font-weight:600;cursor:pointer}
  .tab.active{background:var(--accent);color:#042022}
  .clock-wrap{text-align:center}
  .clock{font-size:clamp(26px,3.6vw,40px);font-weight:300;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
  .date{font-size:11px;color:var(--muted)}
  .actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  button.pill{padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;font-size:11.5px;font-weight:600;cursor:pointer;backdrop-filter:blur(12px)}
  button.pill:hover{background:rgba(255,255,255,.14)}
  button.pill.accent{background:var(--accent);color:#042022;border-color:transparent}
  .view{display:none;width:100%;max-width:1060px;flex:1;align-items:center;justify-content:center;flex-direction:column;gap:14px;padding:12px 0}
  .view.active{display:flex}
  .stage{position:relative;width:min(460px,80vw);aspect-ratio:1;display:grid;place-items:center;margin-top:26px}
  .now-label{position:absolute;top:-38px;left:50%;transform:translateX(-50%);font-size:clamp(17px,2.2vw,22px);font-weight:500;white-space:nowrap;text-shadow:0 0 24px color-mix(in srgb,var(--accent) 55%,transparent)}
  .arc-svg,.ring-rot{position:absolute;inset:0;width:100%;height:100%;transition:transform .85s cubic-bezier(.22,1,.36,1)}
  .node{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:999px;border:2px solid color-mix(in srgb,var(--accent) 45%,transparent);background:rgba(8,21,29,.86);display:grid;place-items:center;cursor:pointer;transition:transform .3s,box-shadow .3s,background .3s;color:#042022;font-weight:900;font-size:13px}
  .node.done{background:var(--accent);border-color:var(--accent)}
  .node.active{border-color:#fff;box-shadow:0 0 0 7px color-mix(in srgb,var(--accent) 20%,transparent),0 0 28px color-mix(in srgb,var(--accent) 60%,transparent);background:color-mix(in srgb,var(--accent) 22%,transparent);color:#fff}
  .core{position:relative;z-index:5;width:180px;height:180px;border-radius:999px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(7,19,26,.42);backdrop-filter:blur(18px);border:1px solid color-mix(in srgb,var(--accent) 26%,transparent)}
  .spiral{animation:spinSlow 28s linear infinite}
  .pomo-time{font-size:28px;font-weight:300;font-variant-numeric:tabular-nums;color:var(--accent)}
  .panel{width:100%;border-radius:26px;background:rgba(255,255,255,.04);backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,.12);padding:20px;display:flex;flex-direction:column;gap:14px}
  .dot-list{position:relative;padding-left:32px;display:flex;flex-direction:column;gap:12px}
  .dot-line{position:absolute;left:13px;top:12px;bottom:12px;width:2px;border-left:2px dotted color-mix(in srgb,var(--accent) 55%,transparent)}
  .task-row{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:16px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);cursor:pointer}
  .task-row:hover{background:rgba(255,255,255,.1)}
  .task-dot{position:absolute;left:7px;width:14px;height:14px;border-radius:999px;border:2px solid var(--accent);background:#07131a}
  .task-dot.done{background:var(--accent)}
  .donut-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;width:100%}
  .donut-card{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px;border-radius:22px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}
  .days{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;transition:opacity .35s}
  .day-dot{padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:rgba(255,255,255,.78);font-size:11px;cursor:pointer}
  .day-dot.active{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 24%,transparent);color:#fff}
  .bottom{padding:8px 18px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);font-size:11.5px;color:rgba(248,250,252,.85);transition:opacity .35s;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}
  .swatch{width:16px;height:16px;border-radius:999px;border:1px solid rgba(255,255,255,.4);cursor:pointer}
  .modal-bg{position:fixed;inset:0;z-index:60;background:rgba(2,6,12,.68);backdrop-filter:blur(10px);display:none;align-items:center;justify-content:center}
  .modal-bg.open{display:flex}
  .modal{width:min(360px,90vw);padding:20px;border-radius:24px;background:rgba(12,22,30,.92);border:1px solid rgba(255,255,255,.18);display:flex;flex-direction:column;gap:12px}
  .modal input,.modal select{width:100%;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-size:13px;outline:none}
</style>
</head>
<body>
  <div class="intro" id="intro">
    <svg width="190" height="190" viewBox="0 0 200 200" fill="none">
      <circle class="enso" cx="100" cy="100" r="78" stroke="var(--accent)" stroke-width="11" stroke-linecap="round" opacity=".92"/>
      <text x="100" y="114" text-anchor="middle" fill="#fff" font-size="60" font-family="serif">禅</text>
    </svg>
    <div style="position:relative;width:240px;height:2px;overflow:hidden;border-radius:99px">
      <div class="katana" style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--accent),#fff,transparent)"></div>
    </div>
    <div style="font-size:11px;letter-spacing:.34em;text-transform:uppercase;color:rgba(255,255,255,.68)">${showOsQuickBar ? 'Catalyst OS · Offline' : 'Silent Mind · Single Target'}</div>
    <button class="pill accent" id="enterBtn" style="margin-top:8px">Enter Zen</button>
  </div>

  <header class="top">
    <div class="tabs" id="tabBar">
      <button class="tab active" data-tab="ring">Ring</button>
      <button class="tab" data-tab="map">Map</button>
      <button class="tab" data-tab="list">List</button>
      <button class="tab" data-tab="donuts">Donuts</button>
      <button class="tab" data-tab="monthly">Monthly</button>
    </div>
    <div class="clock-wrap">
      <div class="clock" id="clock">05:50 PM</div>
      <div class="date" id="date"></div>
    </div>
    <div class="actions">
      <button class="pill" id="introBtn" title="Replay Intro">禅</button>
      <button class="pill" id="samuraiBtn">Samurai</button>
      <button class="pill" id="addBtn">+ Add Task</button>
      <button class="pill accent" id="focusBtn">Screensaver</button>
    </div>
  </header>

  <section class="view active" id="view-ring">
    <main class="stage">
      <div class="now-label" id="nowLabel">Study Pack</div>
      <svg class="arc-svg" id="arcSvg" viewBox="0 0 400 400"></svg>
      <div class="ring-rot" id="ringRot"></div>
      <div class="core">
        <svg class="spiral" width="64" height="64" viewBox="0 0 100 100" fill="none">
          <path d="M50 50 m0 -8 a8 8 0 1 1 -0.1 0 M50 50 m0 -18 a18 18 0 1 1 -0.1 0 M50 50 m0 -30 a30 30 0 1 1 -0.1 0 M50 50 m0 -42 a42 42 0 1 1 -0.1 0" stroke="var(--accent)" stroke-opacity=".55" stroke-width="2" stroke-dasharray="16 8"/>
        </svg>
        <div class="pomo-time" id="pomoTime">25:00</div>
        <button class="pill" id="pomoToggle" style="padding:4px 14px;font-size:11px">Start</button>
      </div>
    </main>
  </section>

  <section class="view" id="view-map">
    <div class="panel">
      <div style="font-size:14px;font-weight:600">Interconnected 7-Day Ring Map</div>
      <svg id="weeklyMapSvg" viewBox="0 0 920 260" style="width:100%;height:auto"></svg>
    </div>
  </section>

  <section class="view" id="view-list">
    <div class="panel">
      <div class="days" id="listDaysBar"></div>
      <div class="dot-list" id="dotList"></div>
    </div>
  </section>

  <section class="view" id="view-donuts">
    <div class="panel">
      <div style="font-size:14px;font-weight:600">Zen Donut Analytics · Subjects, Rank &amp; Mistakes</div>
      <div class="donut-grid" id="donutGrid"></div>
    </div>
  </section>

  <section class="view" id="view-monthly">
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:14px;font-weight:600" id="monthTitle">Interconnected 30-Ring Monthly Map</div>
        <span style="font-size:11px;color:var(--muted)" id="monthSelInfo">Click any ring</span>
      </div>
      <svg id="monthlyMapSvg" viewBox="0 0 680 470" style="width:100%;height:auto"></svg>
    </div>
  </section>

  <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
    <div class="days" id="daysBar"></div>
    <footer class="bottom">
      <span id="statusPill">Now on Task 1</span>
      <span style="display:inline-flex;gap:5px;align-items:center" id="paletteRow"></span>
    </footer>
  </div>

  <div class="modal-bg" id="modalBg">
    <div class="modal">
      <div style="font-size:15px;font-weight:600">Add Zen Task</div>
      <input id="taskTitleIn" type="text" placeholder="Task title (e.g. Physics Past Paper)" />
      <input id="taskDurIn" type="number" min="5" max="180" value="25" placeholder="Minutes" />
      <select id="taskCatIn">
        <option value="Physics">Physics</option>
        <option value="Chemistry">Chemistry</option>
        <option value="Biology">Biology</option>
        <option value="MCQ">MCQ / Paper</option>
      </select>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px">
        <button class="pill" id="cancelModal">Cancel</button>
        <button class="pill accent" id="saveModal">Add</button>
      </div>
    </div>
  </div>

<script>
const DAYS=[
  {k:'Mon',c:'#6ee7b7'},{k:'Tue',c:'#38bdf8'},{k:'Wed',c:'#fbbf24'},
  {k:'Thu',c:'#a78bfa'},{k:'Fri',c:'#fb7185'},{k:'Sat',c:'#2dd4bf'},{k:'Sun',c:'#f472b6'}
];
const PALETTE=['#34d399','#38bdf8','#fb7185','#fbbf24','#a78bfa','#22d3ee','#fb923c','#e2e8f0'];
const CAT_COLORS={Physics:'#38bdf8',Chemistry:'#fbbf24',Biology:'#34d399',MCQ:'#f472b6'};
let samurai=false;
let dayIdx=(new Date().getDay()+6)%7;
let tasks=JSON.parse(localStorage.getItem('zen_full_tasks_v3')||'null')||${safeTasksJson};
if(!tasks.length)tasks=[
  {id:'1',title:'Physics Study Pack',startTime:'09:00',durationMin:30,cat:'Physics',day:dayIdx,completed:false},
  {id:'2',title:'Chemistry Past Paper',startTime:'10:00',durationMin:45,cat:'Chemistry',day:dayIdx,completed:false},
  {id:'3',title:'Biology Active Recall',startTime:'11:00',durationMin:25,cat:'Biology',day:dayIdx,completed:false}
];
tasks=tasks.map((t,i)=>({cat:'Physics',day:dayIdx,...t}));
let activeIdx=Math.max(0,tasks.findIndex(t=>!t.completed));
let secs=(tasks[activeIdx]?.durationMin||25)*60,running=false,iv=null;
const savedAcc=localStorage.getItem('zen_full_accent_v3');
function setAccent(c){document.documentElement.style.setProperty('--accent',c);localStorage.setItem('zen_full_accent_v3',c);}
if(savedAcc)setAccent(savedAcc);
function save(){localStorage.setItem('zen_full_tasks_v3',JSON.stringify(tasks));}
function fmtClock(){const d=new Date();document.getElementById('clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});document.getElementById('date').textContent=d.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric',year:'numeric'});}
fmtClock();setInterval(fmtClock,1000);
function fmtPomo(){document.getElementById('pomoTime').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');}
function arcPath(cx,cy,r,startDeg,endDeg){const s=(startDeg-90)*Math.PI/180,e=(endDeg-90)*Math.PI/180;const x1=cx+r*Math.cos(s),y1=cy+r*Math.sin(s),x2=cx+r*Math.cos(e),y2=cy+r*Math.sin(e);return 'M '+x1+' '+y1+' A '+r+' '+r+' 0 '+(endDeg-startDeg>180?1:0)+' 1 '+x2+' '+y2;}
function renderPalettes(){const r=document.getElementById('paletteRow');r.innerHTML='';PALETTE.forEach(c=>{const b=document.createElement('button');b.className='swatch';b.style.background=c;b.onclick=()=>{samurai=false;setAccent(c);renderAll();};r.appendChild(b);});}
function renderDays(){
  ['daysBar','listDaysBar'].forEach(id=>{
    const bar=document.getElementById(id);bar.innerHTML='';
    DAYS.forEach((d,i)=>{const b=document.createElement('button');b.className='day-dot'+(i===dayIdx?' active':'');b.textContent=d.k;b.onclick=()=>{dayIdx=i;samurai=false;setAccent(d.c);renderAll();};bar.appendChild(b);});
  });
}
function renderRing(){
  activeIdx=tasks.findIndex(t=>!t.completed);if(activeIdx<0)activeIdx=0;
  const ring=document.getElementById('ringRot');ring.innerHTML='';
  const svg=document.getElementById('arcSvg');svg.innerHTML='';
  const n=Math.max(1,tasks.length),step=360/n,gap=n>1?Math.min(6,step*0.14):0,rot=-activeIdx*step;
  ring.style.transform='rotate('+rot+'deg)';svg.style.transform='rotate('+rot+'deg)';
  const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#6ee7b7';
  tasks.forEach((t,i)=>{
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d',n===1?'M 200 32 A 168 168 0 1 1 199.9 32':arcPath(200,200,168,i*step+gap/2,(i+1)*step-gap/2));
    p.setAttribute('fill','none');p.setAttribute('stroke',t.completed?accent:i===activeIdx?'#ffffff':'rgba(255,255,255,0.2)');
    p.setAttribute('stroke-width',i===activeIdx?'6':'4');p.setAttribute('stroke-linecap','round');
    if(!t.completed&&i!==activeIdx)p.setAttribute('stroke-dasharray','4 6');
    svg.appendChild(p);
    const ang=(i*step-90)*Math.PI/180,b=document.createElement('button');
    b.className='node'+(t.completed?' done':i===activeIdx?' active':'');
    b.style.left=(50+42*Math.cos(ang))+'%';b.style.top=(50+42*Math.sin(ang))+'%';b.style.transform='rotate('+(-rot)+'deg)';
    b.title=t.title+' ('+t.durationMin+'m)';b.textContent=t.completed?'✓':String(i+1);
    b.onclick=()=>{t.completed=!t.completed;const nx=tasks.findIndex(x=>!x.completed);if(nx>=0){secs=(tasks[nx].durationMin||25)*60;fmtPomo();}renderAll();};
    ring.appendChild(b);
  });
  const cur=tasks[activeIdx];
  document.getElementById('nowLabel').textContent=cur&&!cur.completed?cur.title:'All Complete';
  document.getElementById('statusPill').textContent=cur&&!cur.completed?'Task '+(activeIdx+1)+' / '+tasks.length+' • '+cur.title+' ('+cur.durationMin+'m)':'All '+tasks.length+' tasks complete';
}
function renderWeeklyMap(){
  const svg=document.getElementById('weeklyMapSvg');svg.innerHTML='';
  const pts=DAYS.map((d,i)=>({d,i,x:76+i*128,y:i%2===0?100:160}));
  pts.slice(0,-1).forEach((p,i)=>{
    const n=pts[i+1],path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d','M '+p.x+' '+p.y+' Q '+((p.x+n.x)/2)+' '+(i%2===0?70:190)+' '+n.x+' '+n.y);
    path.setAttribute('fill','none');path.setAttribute('stroke',p.d.c);path.setAttribute('stroke-width','2.2');path.setAttribute('stroke-opacity','0.55');
    svg.appendChild(path);
  });
  pts.forEach(p=>{
    const dt=tasks.filter(t=>t.day===p.i),done=dt.filter(t=>t.completed).length,pct=dt.length?done/dt.length:0;
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.style.cursor='pointer';
    g.onclick=()=>{dayIdx=p.i;setAccent(p.d.c);switchTab('ring');renderAll();};
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',p.i===dayIdx?'40':'34');
    c.setAttribute('fill','rgba(7,15,24,0.72)');c.setAttribute('stroke',p.d.c);c.setAttribute('stroke-width',p.i===dayIdx?'4':'2.2');
    const txt=document.createElementNS('http://www.w3.org/2000/svg','text');
    txt.setAttribute('x',p.x);txt.setAttribute('y',p.y+4);txt.setAttribute('text-anchor','middle');txt.setAttribute('fill','#fff');txt.setAttribute('font-size','13');txt.textContent=p.d.k;
    const sub=document.createElementNS('http://www.w3.org/2000/svg','text');
    sub.setAttribute('x',p.x);sub.setAttribute('y',p.y+56);sub.setAttribute('text-anchor','middle');sub.setAttribute('fill','rgba(255,255,255,0.65)');sub.setAttribute('font-size','11');sub.textContent=Math.round(pct*100)+'%';
    g.appendChild(c);g.appendChild(txt);g.appendChild(sub);svg.appendChild(g);
  });
}
function renderList(){
  const wrap=document.getElementById('dotList');wrap.innerHTML='<div class="dot-line"></div>';
  const list=tasks.filter(t=>t.day===dayIdx);
  if(!list.length){wrap.innerHTML+='<div style="font-size:12px;color:rgba(255,255,255,0.5)">No tasks for '+DAYS[dayIdx].k+' yet.</div>';return;}
  list.forEach(t=>{
    const row=document.createElement('div');row.className='task-row';row.onclick=()=>{t.completed=!t.completed;renderAll();};
    const dot=document.createElement('span');dot.className='task-dot'+(t.completed?' done':'');dot.style.borderColor=CAT_COLORS[t.cat]||'#6ee7b7';
    const ttl=document.createElement('span');ttl.style.flex='1';ttl.style.fontSize='13px';if(t.completed)ttl.style.textDecoration='line-through';ttl.textContent=t.title;
    const tag=document.createElement('span');tag.style.fontSize='10.5px';tag.style.color=CAT_COLORS[t.cat]||'#6ee7b7';tag.textContent=t.cat+' • '+t.durationMin+'m';
    row.appendChild(dot);row.appendChild(ttl);row.appendChild(tag);wrap.appendChild(row);
  });
}
function renderDonuts(){
  const grid=document.getElementById('donutGrid');grid.innerHTML='';
  const total=Math.max(1,tasks.length),done=tasks.filter(t=>t.completed).length;
  const items=[
    {label:'Biology',pct:calcCat('Biology'),color:'#34d399',sub:'Subject ring'},
    {label:'Chemistry',pct:calcCat('Chemistry'),color:'#fbbf24',sub:'Subject ring'},
    {label:'Physics',pct:calcCat('Physics'),color:'#38bdf8',sub:'Subject ring'},
    {label:'Overall Progress',pct:Math.round(done/total*100),color:'#a78bfa',sub:done+'/'+tasks.length+' done'},
    {label:'Mistaken Review',pct:Math.max(0,100-Math.round(done/total*100)),color:'#fb7185',sub:'Remaining focus'},
    {label:'Rank Readiness',pct:Math.min(100,40+Math.round(done/total*60)),color:'#2dd4bf',sub:'Estimated'}
  ];
  function calcCat(c){const a=tasks.filter(t=>t.cat===c);return a.length?Math.round(a.filter(t=>t.completed).length/a.length*100):0;}
  items.forEach(it=>{
    const card=document.createElement('div');card.className='donut-card';
    const circ=2*Math.PI*36,off=circ*(1-it.pct/100);
    card.innerHTML='<svg viewBox="0 0 92 92" width="96" height="96"><circle cx="46" cy="46" r="36" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="7"/><circle cx="46" cy="46" r="36" fill="none" stroke="'+it.color+'" stroke-width="7" stroke-linecap="round" stroke-dasharray="'+circ+'" stroke-dashoffset="'+off+'" transform="rotate(-90 46 46)"/><text x="46" y="51" text-anchor="middle" fill="#fff" font-size="16" font-weight="600">'+it.pct+'%</text></svg><div style="font-size:12.5px;font-weight:600">'+it.label+'</div><div style="font-size:10.5px;color:rgba(255,255,255,0.55)">'+it.sub+'</div>';
    grid.appendChild(card);
  });
}
function renderMonthly(){
  const svg=document.getElementById('monthlyMapSvg');svg.innerHTML='';
  const now=new Date(),days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(),cols=6,sx=106,sy=86,px=64,py=50;
  document.getElementById('monthTitle').textContent=now.toLocaleDateString([],{month:'long',year:'numeric'})+' · Interconnected '+days+'-Ring Map';
  const pts=[];for(let i=0;i<days;i++){const r=Math.floor(i/cols),cIn=i%cols,c=r%2===0?cIn:cols-1-cIn;pts.push({day:i+1,x:px+c*sx,y:py+r*sy});}
  const acc=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#6ee7b7';
  pts.slice(0,-1).forEach((p,i)=>{
    const n=pts[i+1],same=Math.abs(p.y-n.y)<4,mx=(p.x+n.x)/2,my=(p.y+n.y)/2;
    const cx=same?mx:n.x+(p.x>px?40:-40),cy=same?(i%2===0?my-18:my+18):my;
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d','M '+p.x+' '+p.y+' Q '+cx+' '+cy+' '+n.x+' '+n.y);
    path.setAttribute('fill','none');path.setAttribute('stroke',p.day<=now.getDate()?acc:'rgba(255,255,255,0.22)');
    path.setAttribute('stroke-width',p.day<=now.getDate()?'2.2':'1.3');if(p.day>now.getDate())path.setAttribute('stroke-dasharray','4 5');
    svg.appendChild(path);
  });
  pts.forEach(p=>{
    const isToday=p.day===now.getDate(),g=document.createElementNS('http://www.w3.org/2000/svg','g');g.style.cursor='pointer';
    g.onclick=()=>{document.getElementById('monthSelInfo').textContent='Selected Day '+p.day+(isToday?' (Today)':'');};
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',isToday?'24':'19');
    c.setAttribute('fill',isToday?'color-mix(in srgb, '+acc+' 25%, #07131a)':'rgba(7,15,24,0.72)');
    c.setAttribute('stroke',p.day<=now.getDate()?acc:'rgba(255,255,255,0.24)');c.setAttribute('stroke-width',isToday?'3.2':'2');
    const txt=document.createElementNS('http://www.w3.org/2000/svg','text');
    txt.setAttribute('x',p.x);txt.setAttribute('y',p.y+4.5);txt.setAttribute('text-anchor','middle');txt.setAttribute('fill','#fff');txt.setAttribute('font-size',isToday?'13':'11.5');txt.textContent=p.day;
    g.appendChild(c);g.appendChild(txt);svg.appendChild(g);
  });
}
function switchTab(id){
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===id));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+id));
}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
function renderAll(){save();renderDays();renderRing();renderWeeklyMap();renderList();renderDonuts();renderMonthly();}
renderPalettes();renderAll();fmtPomo();
setTimeout(()=>document.getElementById('intro').classList.add('hide'),1900);
document.getElementById('enterBtn').onclick=()=>document.getElementById('intro').classList.add('hide');
document.getElementById('introBtn').onclick=()=>{const el=document.getElementById('intro');el.classList.remove('hide');setTimeout(()=>el.classList.add('hide'),1900);};
document.getElementById('samuraiBtn').onclick=()=>{samurai=!samurai;setAccent(samurai?'#fb7185':DAYS[dayIdx].c);renderAll();};
document.getElementById('pomoToggle').onclick=()=>{
  running=!running;document.getElementById('pomoToggle').textContent=running?'Pause':'Start';
  if(running){iv=setInterval(()=>{if(secs>0){secs--;fmtPomo();}else{tasks[activeIdx].completed=true;const nx=tasks.findIndex(x=>!x.completed);if(nx>=0){secs=(tasks[nx].durationMin||25)*60;}else{running=false;clearInterval(iv);document.getElementById('pomoToggle').textContent='Start';}renderAll();fmtPomo();}},1000);}else clearInterval(iv);
};
document.getElementById('focusBtn').onclick=()=>document.body.classList.toggle('dim');
const modal=document.getElementById('modalBg'),tIn=document.getElementById('taskTitleIn'),dIn=document.getElementById('taskDurIn'),cIn=document.getElementById('taskCatIn');
document.getElementById('addBtn').onclick=()=>{modal.classList.add('open');tIn.value='';tIn.focus();};
document.getElementById('cancelModal').onclick=()=>modal.classList.remove('open');
document.getElementById('saveModal').onclick=()=>{const title=tIn.value.trim();if(!title)return;tasks.push({id:String(Date.now()),title,startTime:'Now',durationMin:Math.max(5,Number(dIn.value)||25),cat:cIn.value,day:dayIdx,completed:false});modal.classList.remove('open');renderAll();};
window.addEventListener('keydown',(e)=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();document.body.classList.toggle('dim');}if((e.key==='n'||e.key==='N')&&!modal.classList.contains('open')&&e.target===document.body){document.getElementById('addBtn').click();}if(e.key==='Escape')modal.classList.remove('open');});
</script>
</body>
</html>`;
}

export function buildFullBodyOsExtensionHtml(
  tasks: Array<{ id: string; title: string; startTime: string; durationMin: number; completed: boolean }>,
  defaultAccent = '#38bdf8'
): string {
  const safeTasksJson = JSON.stringify(
    (tasks.length > 0
      ? tasks
      : [
          { id: 'os-1', title: 'Deep Focus Session', startTime: '09:00', durationMin: 50, completed: false },
          { id: 'os-2', title: 'Lecture Review & Notes', startTime: '11:00', durationMin: 40, completed: false },
          { id: 'os-3', title: 'Practice Problem Set', startTime: '15:00', durationMin: 60, completed: false },
        ]
    ).map((t) => ({
      id: t.id,
      title: t.title,
      durationMin: t.durationMin || 25,
      completed: Boolean(t.completed),
    }))
  )
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>catalystOS 28 — Full Desktop Workspace</title>
<style>
  :root{
    --accent:${defaultAccent};
    --glass:rgba(15,23,42,0.58);
    --glass-border:rgba(255,255,255,0.2);
    --dock-alpha:0.46;
  }
  *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter',system-ui,sans-serif}
  html,body{width:100%;height:100%;overflow:hidden;color:#fff;background:#040812;user-select:none}
  button,input,textarea{font-family:inherit;color:inherit}
  .bg-layer{position:fixed;inset:0;z-index:0;transition:background .6s ease}
  .bg-aurora{background:radial-gradient(circle at 18% 20%,rgba(56,189,248,.35),transparent 42%),radial-gradient(circle at 82% 24%,rgba(16,185,129,.28),transparent 46%),radial-gradient(circle at 52% 85%,rgba(168,85,247,.26),transparent 48%),linear-gradient(135deg,#030712,#0b1526 50%,#04111a)}
  .bg-gold{background:radial-gradient(circle at 25% 25%,rgba(251,191,36,.32),transparent 44%),radial-gradient(circle at 78% 72%,rgba(244,63,94,.24),transparent 48%),linear-gradient(145deg,#0d0914,#1a1024 55%,#070912)}
  .bg-emerald{background:radial-gradient(circle at 22% 76%,rgba(52,211,153,.34),transparent 46%),radial-gradient(circle at 78% 22%,rgba(34,211,238,.28),transparent 45%),linear-gradient(135deg,#021014,#062228 55%,#020810)}
  .bg-obsidian{background:radial-gradient(circle at 50% 15%,rgba(148,163,184,.18),transparent 45%),linear-gradient(180deg,#06080f,#0b101b)}
  .noise{position:fixed;inset:0;z-index:1;pointer-events:none;background-image:radial-gradient(rgba(255,255,255,.045) 1px,transparent 1px);background-size:28px 28px;opacity:.45}

  /* Top macOS Menu Bar */
  .menubar{position:fixed;top:0;left:0;right:0;height:34px;z-index:50;display:flex;align-items:center;justify-content:space-between;padding:0 14px;background:rgba(8,12,24,.56);backdrop-filter:blur(24px);border-bottom:1px solid rgba(255,255,255,.12);font-size:12px}
  .mb-left,.mb-right{display:flex;align-items:center;gap:12px}
  .mb-btn{background:transparent;border:0;padding:4px 9px;border-radius:8px;font-size:11.5px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:6px;transition:.15s}
  .mb-btn:hover{background:rgba(255,255,255,.14)}
  .pill-badge{padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.16);font-size:11px;font-weight:600;display:flex;align-items:center;gap:6px;cursor:pointer}
  .pill-badge:hover{background:rgba(255,255,255,.2)}

  /* Desktop Stage & Fixed Home Clock */
  .desktop{position:fixed;inset:34px 0 88px 0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;padding:24px}
  .home-clock{text-align:center;transition:opacity .25s ease,transform .25s ease;pointer-events:auto}
  .home-clock.dimmed{opacity:.18;transform:scale(.94);pointer-events:none}
  .clock-time{font-size:clamp(54px,8vw,98px);font-weight:700;letter-spacing:-0.04em;line-height:.95;text-shadow:0 14px 48px rgba(0,0,0,.48);font-variant-numeric:tabular-nums}
  .clock-date{margin-top:8px;font-size:14px;font-weight:500;color:rgba(255,255,255,.78);letter-spacing:.08em;text-transform:uppercase}
  .desktop-cards{margin-top:26px;display:flex;flex-wrap:wrap;justify-content:center;gap:14px;max-width:760px}
  .d-card{background:rgba(15,23,42,.52);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.18);border-radius:22px;padding:14px 18px;min-width:210px;text-align:left;cursor:pointer;transition:.2s}
  .d-card:hover{transform:translateY(-2px);border-color:var(--accent);background:rgba(15,23,42,.68)}
  .d-card-k{font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:rgba(255,255,255,.55);font-weight:700}
  .d-card-v{font-size:16px;font-weight:700;margin-top:4px;color:#fff}
  .d-card-s{font-size:11.5px;color:var(--accent);margin-top:2px}

  /* Window Manager */
  .win{position:fixed;z-index:30;background:rgba(12,18,32,.8);backdrop-filter:blur(32px);border:1px solid rgba(255,255,255,.22);border-radius:22px;box-shadow:0 28px 80px rgba(0,0,0,.62);display:flex;flex-direction:column;overflow:hidden;min-width:320px;min-height:240px}
  .win.hidden{display:none}
  .win.max{top:42px!important;left:12px!important;width:calc(100vw - 24px)!important;height:calc(100vh - 134px)!important}
  .win-head{height:40px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.12);cursor:grab;flex-shrink:0}
  .win-head:active{cursor:grabbing}
  .traffic{display:flex;align-items:center;gap:7px}
  .dot-btn{width:12px;height:12px;border-radius:999px;border:0;cursor:pointer}
  .dot-close{background:#fb7185}.dot-min{background:#fbbf24}.dot-max{background:#34d399}
  .win-title{font-size:12.5px;font-weight:700;letter-spacing:.01em;color:rgba(255,255,255,.92)}
  .win-body{flex:1;overflow:auto;padding:16px}

  /* Zen Ring Window */
  .zen-grid{display:grid;grid-template-columns:220px 1fr;gap:18px;align-items:center}
  @media(max-width:680px){.zen-grid{grid-template-columns:1fr}}
  .zen-circle{width:200px;height:200px;border-radius:999px;margin:0 auto;border:6px solid rgba(255,255,255,.12);position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle,rgba(255,255,255,.08),transparent 70%)}
  .task-item{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);margin-bottom:8px;cursor:pointer;transition:.16s}
  .task-item:hover{background:rgba(255,255,255,.12)}
  .task-item.done{border-color:rgba(250,204,21,.5);background:rgba(250,204,21,.1);box-shadow:0 0 18px rgba(250,204,21,.16)}
  .task-chk{width:18px;height:18px;border-radius:999px;border:2px solid var(--accent);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;flex-shrink:0}
  .task-item.done .task-chk{background:#facc15;border-color:#facc15;color:#111827}

  /* Controls & Inputs */
  .inp{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 12px;font-size:12.5px;outline:none;width:100%}
  .inp:focus{border-color:var(--accent)}
  .btn{padding:8px 14px;border-radius:12px;border:0;background:var(--accent);color:#06101a;font-size:12px;font-weight:700;cursor:pointer}
  .btn-ghost{padding:7px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-size:12px;font-weight:600;cursor:pointer}
  .btn-ghost:hover{background:rgba(255,255,255,.16)}

  /* Calculator */
  .calc-disp{background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:12px 14px;text-align:right;font-size:26px;font-weight:700;font-variant-numeric:tabular-nums;margin-bottom:10px;overflow:hidden;text-overflow:ellipsis}
  .calc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
  .calc-k{height:42px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.09);font-size:14px;font-weight:700;cursor:pointer}
  .calc-k:hover{background:rgba(255,255,255,.2)}
  .calc-k.op{background:rgba(56,189,248,.22);border-color:rgba(56,189,248,.4);color:#e0f2fe}

  /* Bottom macOS Dock + Setting Island */
  .dock-wrap{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:55;display:flex;align-items:center;gap:10px;max-width:96vw}
  .dock{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:24px;background:rgba(15,23,42,var(--dock-alpha));backdrop-filter:blur(28px);border:1px solid rgba(255,255,255,.22);box-shadow:0 20px 60px rgba(0,0,0,.55)}
  .dock-app{width:44px;height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.1);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;position:relative;transition:transform .16s ease,background .16s ease;font-size:18px}
  .dock-app:hover{transform:translateY(-5px) scale(1.08);background:rgba(255,255,255,.22)}
  .dock-app.running::after{content:'';position:absolute;bottom:-5px;width:5px;height:5px;border-radius:999px;background:var(--accent)}
  .dock-sep{width:1px;height:28px;background:rgba(255,255,255,.16);margin:0 2px}

  /* Popovers (Start Menu & Control Panel with hover-out hide) */
  .popover{position:fixed;z-index:65;background:rgba(12,18,32,.88);backdrop-filter:blur(32px);border:1px solid rgba(255,255,255,.22);border-radius:24px;padding:16px;box-shadow:0 28px 80px rgba(0,0,0,.68);display:none}
  .popover.open{display:block}
  #startMenu{bottom:78px;left:50%;transform:translateX(-50%);width:min(480px,92vw)}
  #controlPanel{top:42px;right:14px;width:300px}
  .app-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}
  .sm-tile{padding:10px 6px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;font-size:11px;font-weight:600;text-align:center}
  .sm-tile:hover{background:rgba(255,255,255,.16);border-color:var(--accent)}
  .swatch{width:24px;height:24px;border-radius:999px;border:2px solid rgba(255,255,255,.35);cursor:pointer}
</style>
</head>
<body>
  <div id="bgLayer" class="bg-layer bg-aurora"></div>
  <div class="noise"></div>

  <!-- Top Menu Bar -->
  <header class="menubar">
    <div class="mb-left">
      <button class="mb-btn" id="appleStartBtn" title="Open Start Menu">
        <svg viewBox="0 0 814 1000" width="13" height="15" fill="currentColor"><path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/></svg>
        <span>catalystOS 28</span>
      </button>
      <button class="mb-btn" onclick="openApp('zen')">Zen Ring</button>
      <button class="mb-btn" onclick="openApp('notes')">Notes</button>
      <button class="mb-btn" onclick="openApp('browser')">Web Portal</button>
    </div>
    <div class="mb-right">
      <button class="pill-badge" id="batPill" title="Battery status">⚡ <span id="batText">100%</span></button>
      <button class="pill-badge" id="ccToggleBtn">Controls ▾</button>
      <span id="topClock" style="font-weight:600;font-variant-numeric:tabular-nums"></span>
    </div>
  </header>

  <!-- Desktop Solid Clock & Quick Summary Cards -->
  <main class="desktop">
    <div id="homeClock" class="home-clock">
      <div id="heroTime" class="clock-time">09:41</div>
      <div id="heroDate" class="clock-date">Monday</div>
      <div class="desktop-cards">
        <button class="d-card" onclick="openApp('zen')">
          <div class="d-card-k">Zen Study Ring</div>
          <div class="d-card-v" id="deskDoneVal">0 / 0 Done</div>
          <div class="d-card-s">Click to open task ring &amp; timer →</div>
        </button>
        <button class="d-card" onclick="openApp('notes')">
          <div class="d-card-k">Quick Notes</div>
          <div class="d-card-v" id="deskNotesVal">1 Note Saved</div>
          <div class="d-card-s">Offline encrypted storage →</div>
        </button>
        <button class="d-card" onclick="openApp('browser')">
          <div class="d-card-k">Web Apps &amp; Links</div>
          <div class="d-card-v">Fast Launchpad</div>
          <div class="d-card-s">Open Telegram, YT, Drive →</div>
        </button>
      </div>
    </div>
  </main>

  <!-- Window 1: Zen Study Ring & Pomodoro -->
  <section id="win-zen" class="win hidden" style="top:64px;left:calc(50% - 340px);width:680px;height:460px">
    <div class="win-head" onmousedown="startDrag(event,'win-zen')">
      <div class="traffic">
        <button class="dot-btn dot-close" onclick="closeApp('zen')"></button>
        <button class="dot-btn dot-min" onclick="minApp('zen')"></button>
        <button class="dot-btn dot-max" onclick="maxApp('zen')"></button>
      </div>
      <span class="win-title">Zen Study Ring &amp; Focus Timer</span>
      <span style="width:40px"></span>
    </div>
    <div class="win-body">
      <div class="zen-grid">
        <div style="text-align:center">
          <div class="zen-circle">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:.14em;color:var(--accent);font-weight:700" id="zenPct">0%</div>
            <div id="pomoReadout" style="font-size:34px;font-weight:800;font-variant-numeric:tabular-nums;margin:4px 0">25:00</div>
            <div style="display:flex;gap:6px">
              <button class="btn" id="pomoBtn" onclick="togglePomo()">Start</button>
              <button class="btn-ghost" onclick="resetPomo()">Reset</button>
            </div>
          </div>
          <div style="display:flex;gap:6px;justify-content:center;margin-top:10px">
            <button class="btn-ghost" onclick="setPomoMins(15)">15m</button>
            <button class="btn-ghost" onclick="setPomoMins(25)">25m</button>
            <button class="btn-ghost" onclick="setPomoMins(50)">50m</button>
          </div>
        </div>
        <div>
          <form onsubmit="addZenTask(event)" style="display:flex;gap:8px;margin-bottom:12px">
            <input id="zenNewInp" class="inp" placeholder="Add study task..." />
            <button class="btn" type="submit">Add</button>
          </form>
          <div id="zenTaskList"></div>
        </div>
      </div>
    </div>
  </section>

  <!-- Window 2: Notes -->
  <section id="win-notes" class="win hidden" style="top:90px;left:120px;width:540px;height:420px">
    <div class="win-head" onmousedown="startDrag(event,'win-notes')">
      <div class="traffic">
        <button class="dot-btn dot-close" onclick="closeApp('notes')"></button>
        <button class="dot-btn dot-min" onclick="minApp('notes')"></button>
        <button class="dot-btn dot-max" onclick="maxApp('notes')"></button>
      </div>
      <span class="win-title">Quick Notes</span>
      <button class="btn-ghost" style="padding:3px 9px;font-size:11px" onclick="newNote()">+ Note</button>
    </div>
    <div class="win-body" style="display:grid;grid-template-columns:160px 1fr;gap:12px;height:100%">
      <div id="notesList" style="border-right:1px solid rgba(255,255,255,.12);padding-right:10px;overflow:auto"></div>
      <div style="display:flex;flex-direction:column;gap:8px;height:100%">
        <input id="noteTitleInp" class="inp" placeholder="Note title..." oninput="saveCurrentNote()" />
        <textarea id="noteBodyInp" class="inp" style="flex:1;resize:none;line-height:1.5" placeholder="Write thoughts, formulas, or reminders..." oninput="saveCurrentNote()"></textarea>
      </div>
    </div>
  </section>

  <!-- Window 3: Calculator -->
  <section id="win-calc" class="win hidden" style="top:110px;left:calc(50% - 160px);width:320px;height:400px">
    <div class="win-head" onmousedown="startDrag(event,'win-calc')">
      <div class="traffic">
        <button class="dot-btn dot-close" onclick="closeApp('calc')"></button>
        <button class="dot-btn dot-min" onclick="minApp('calc')"></button>
        <button class="dot-btn dot-max" onclick="maxApp('calc')"></button>
      </div>
      <span class="win-title">Calculator</span>
      <span style="width:40px"></span>
    </div>
    <div class="win-body">
      <div id="calcDisp" class="calc-disp">0</div>
      <div class="calc-grid" id="calcKeys"></div>
    </div>
  </section>

  <!-- Window 4: Web Portal & Custom Apps -->
  <section id="win-browser" class="win hidden" style="top:72px;left:calc(50% - 320px);width:640px;height:440px">
    <div class="win-head" onmousedown="startDrag(event,'win-browser')">
      <div class="traffic">
        <button class="dot-btn dot-close" onclick="closeApp('browser')"></button>
        <button class="dot-btn dot-min" onclick="minApp('browser')"></button>
        <button class="dot-btn dot-max" onclick="maxApp('browser')"></button>
      </div>
      <span class="win-title">Web Portal &amp; Quick Launcher</span>
      <span style="width:40px"></span>
    </div>
    <div class="win-body">
      <form onsubmit="goUrl(event)" style="display:flex;gap:8px;margin-bottom:14px">
        <input id="webUrlInp" class="inp" placeholder="Enter website URL (e.g. youtube.com, web.telegram.org)..." />
        <button class="btn" type="submit">Open</button>
      </form>
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:rgba(255,255,255,.55);margin-bottom:8px">Pinned Web Apps &amp; Shortcuts</div>
      <div id="portalGrid" class="app-grid"></div>
    </div>
  </section>

  <!-- Window 5: Minimalist OS Settings -->
  <section id="win-settings" class="win hidden" style="top:84px;left:calc(50% - 280px);width:560px;height:410px">
    <div class="win-head" onmousedown="startDrag(event,'win-settings')">
      <div class="traffic">
        <button class="dot-btn dot-close" onclick="closeApp('settings')"></button>
        <button class="dot-btn dot-min" onclick="minApp('settings')"></button>
        <button class="dot-btn dot-max" onclick="maxApp('settings')"></button>
      </div>
      <span class="win-title">catalystOS Settings</span>
      <span style="width:40px"></span>
    </div>
    <div class="win-body" style="display:flex;flex-direction:column;gap:16px">
      <div>
        <div style="font-size:12px;font-weight:700;margin-bottom:8px">Wallpaper Theme</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-ghost" onclick="setBg('aurora')">Cosmic Aurora</button>
          <button class="btn-ghost" onclick="setBg('emerald')">Emerald Deep</button>
          <button class="btn-ghost" onclick="setBg('gold')">Sunset Gold</button>
          <button class="btn-ghost" onclick="setBg('obsidian')">Obsidian Dark</button>
        </div>
      </div>
      <div>
        <div style="font-size:12px;font-weight:700;margin-bottom:8px">Accent Color</div>
        <div style="display:flex;gap:10px">
          <button class="swatch" style="background:#38bdf8" onclick="setAccent('#38bdf8')"></button>
          <button class="swatch" style="background:#34d399" onclick="setAccent('#34d399')"></button>
          <button class="swatch" style="background:#facc15" onclick="setAccent('#facc15')"></button>
          <button class="swatch" style="background:#fb7185" onclick="setAccent('#fb7185')"></button>
          <button class="swatch" style="background:#a78bfa" onclick="setAccent('#a78bfa')"></button>
        </div>
      </div>
      <label style="display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:600">
        <span>Dock Glass Opacity</span>
        <input type="range" min="15" max="85" value="46" oninput="document.documentElement.style.setProperty('--dock-alpha',Number(this.value)/100)" />
      </label>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn-ghost" id="hideIslandBtn" onclick="toggleSettingIsland()">Hide Setting Island</button>
        <button class="btn-ghost" onclick="hideAllApps()">Show Home Clock</button>
      </div>
    </div>
  </section>

  <!-- Start Menu Launcher with Custom App Creator -->
  <div id="startMenu" class="popover">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <div style="font-size:14px;font-weight:700">Applications</div>
      <button class="btn-ghost" style="padding:4px 10px;font-size:11px" onclick="document.getElementById('customAppForm').style.display=document.getElementById('customAppForm').style.display==='none'?'flex':'none'">+ Add Web App</button>
    </div>
    <input id="smSearch" class="inp" placeholder="Search apps or pinned sites..." oninput="renderStartMenu()" />
    <form id="customAppForm" onsubmit="addCustomApp(event)" style="display:none;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)">
      <input id="caName" class="inp" placeholder="App Name (e.g. Telegram Web)" required />
      <input id="caUrl" class="inp" placeholder="Website URL (e.g. https://web.telegram.org)" required />
      <button class="btn" type="submit">Add to Start Menu</button>
    </form>
    <div id="smGrid" class="app-grid"></div>
  </div>

  <!-- Control Panel (auto-hides on mouse leave) -->
  <div id="controlPanel" class="popover" onmouseenter="cancelCcHide()" onmouseleave="scheduleCcHide()">
    <div style="font-size:13px;font-weight:700;margin-bottom:10px">Control Center</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
      <button class="btn-ghost" onclick="setBg('aurora')">Aurora</button>
      <button class="btn-ghost" onclick="setBg('emerald')">Emerald</button>
      <button class="btn-ghost" onclick="setBg('gold')">Sunset Gold</button>
      <button class="btn-ghost" onclick="setBg('obsidian')">Obsidian</button>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn" style="flex:1" onclick="openApp('settings');closePopovers()">Full Settings</button>
      <button class="btn-ghost" onclick="hideAllApps();closePopovers()">Desktop</button>
    </div>
  </div>

  <!-- Bottom macOS Dock + Setting Island -->
  <div class="dock-wrap">
    <nav class="dock" aria-label="catalystOS Dock">
      <button class="dock-app" title="Start Menu" onclick="toggleStartMenu()">
        <svg viewBox="0 0 814 1000" width="20" height="22" fill="currentColor"><path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/></svg>
      </button>
      <div class="dock-sep"></div>
      <button class="dock-app" id="dock-zen" title="Zen Study Ring" onclick="toggleApp('zen')">🎯</button>
      <button class="dock-app" id="dock-notes" title="Notes" onclick="toggleApp('notes')">📝</button>
      <button class="dock-app" id="dock-calc" title="Calculator" onclick="toggleApp('calc')">🧮</button>
      <button class="dock-app" id="dock-browser" title="Web Portal" onclick="toggleApp('browser')">🌐</button>
      <button class="dock-app" id="dock-settings" title="Settings" onclick="toggleApp('settings')">⚙️</button>
    </nav>
    <div id="settingIsland" class="dock" style="padding:8px 12px;gap:6px">
      <button class="btn-ghost" style="padding:6px 10px;border-radius:14px" onclick="toggleCc()" title="Controls">🎛️</button>
      <button class="btn-ghost" style="padding:6px 10px;border-radius:14px" onclick="hideAllApps()" title="Desktop Home">🏠</button>
    </div>
  </div>

<script>
const LS_PREFS='catalyst_fullos_ext_prefs_v1';
const LS_TASKS='catalyst_fullos_ext_tasks_v1';
const LS_NOTES='catalyst_fullos_ext_notes_v1';
const LS_APPS='catalyst_fullos_ext_custom_apps_v1';

const DEFAULT_APPS=[
  {id:'zen',name:'Zen Ring',icon:'🎯',kind:'os'},
  {id:'notes',name:'Notes',icon:'📝',kind:'os'},
  {id:'calc',name:'Calculator',icon:'🧮',kind:'os'},
  {id:'browser',name:'Web Portal',icon:'🌐',kind:'os'},
  {id:'settings',name:'Settings',icon:'⚙️',kind:'os'},
  {id:'tg',name:'Telegram',url:'https://web.telegram.org',kind:'web'},
  {id:'yt',name:'YouTube',url:'https://www.youtube.com',kind:'web'},
  {id:'drive',name:'Google Drive',url:'https://drive.google.com',kind:'web'}
];

let prefs=JSON.parse(localStorage.getItem(LS_PREFS)||'{}');
let tasks=JSON.parse(localStorage.getItem(LS_TASKS)||'null')||${safeTasksJson};
let notes=JSON.parse(localStorage.getItem(LS_NOTES)||'null')||[{id:'n1',title:'Study Roadmap',body:'Welcome to catalystOS 28 Full Desktop Extension.\\nAll tasks, notes, and custom web apps save offline.'}];
let customApps=JSON.parse(localStorage.getItem(LS_APPS)||'[]');
let activeNoteId=notes[0]?.id||'n1';
let zTop=35;
let pomoSecs=25*60,pomoIv=null,pomoRunning=false;
let ccTimer=null;

function saveAll(){
  localStorage.setItem(LS_PREFS,JSON.stringify(prefs));
  localStorage.setItem(LS_TASKS,JSON.stringify(tasks));
  localStorage.setItem(LS_NOTES,JSON.stringify(notes));
  localStorage.setItem(LS_APPS,JSON.stringify(customApps));
}

function updateClock(){
  const d=new Date();
  document.getElementById('heroTime').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});
  document.getElementById('heroDate').textContent=d.toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'});
  document.getElementById('topClock').textContent=d.toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'});
}
setInterval(updateClock,1000);updateClock();

if(navigator.getBattery){
  navigator.getBattery().then(b=>{
    const sync=()=>{
      const p=Math.round(b.level*100);
      document.getElementById('batText').textContent=p+'%'+(b.charging?' Charging':'');
    };
    sync();b.addEventListener('levelchange',sync);b.addEventListener('chargingchange',sync);
  }).catch(()=>{});
}

function setBg(name){
  prefs.bg=name;
  document.getElementById('bgLayer').className='bg-layer bg-'+name;
  saveAll();
}
function setAccent(c){
  prefs.accent=c;
  document.documentElement.style.setProperty('--accent',c);
  saveAll();renderZen();
}
if(prefs.bg)setBg(prefs.bg);
if(prefs.accent)setAccent(prefs.accent);
if(prefs.hideIsland)document.getElementById('settingIsland').style.display='none';

function toggleSettingIsland(){
  prefs.hideIsland=!prefs.hideIsland;
  document.getElementById('settingIsland').style.display=prefs.hideIsland?'none':'flex';
  document.getElementById('hideIslandBtn').textContent=prefs.hideIsland?'Show Setting Island':'Hide Setting Island';
  saveAll();
}

function refreshClockDim(){
  const anyVisible=[...document.querySelectorAll('.win')].some(w=>!w.classList.contains('hidden'));
  document.getElementById('homeClock').classList.toggle('dimmed',anyVisible);
}
function openApp(id){
  const w=document.getElementById('win-'+id);if(!w)return;
  w.classList.remove('hidden');w.style.zIndex=++zTop;
  document.getElementById('dock-'+id)?.classList.add('running');
  closePopovers();refreshClockDim();
}
function closeApp(id){
  const w=document.getElementById('win-'+id);if(!w)return;
  w.classList.add('hidden');w.classList.remove('max');
  document.getElementById('dock-'+id)?.classList.remove('running');
  refreshClockDim();
}
function minApp(id){document.getElementById('win-'+id)?.classList.add('hidden');refreshClockDim();}
function maxApp(id){const w=document.getElementById('win-'+id);if(w){w.classList.toggle('max');w.style.zIndex=++zTop;}}
function toggleApp(id){const w=document.getElementById('win-'+id);if(!w)return;if(w.classList.contains('hidden'))openApp(id);else minApp(id);}
function hideAllApps(){document.querySelectorAll('.win').forEach(w=>w.classList.add('hidden'));refreshClockDim();}

function startDrag(ev,winId){
  if(ev.target.tagName==='BUTTON')return;
  const w=document.getElementById(winId);if(!w||w.classList.contains('max'))return;
  w.style.zIndex=++zTop;
  const sx=ev.clientX-w.offsetLeft,sy=ev.clientY-w.offsetTop;
  const move=(e)=>{
    w.style.left=Math.max(0,Math.min(window.innerWidth-160,e.clientX-sx))+'px';
    w.style.top=Math.max(36,Math.min(window.innerHeight-120,e.clientY-sy))+'px';
  };
  const up=()=>{window.removeEventListener('mousemove',move);window.removeEventListener('mouseup',up);};
  window.addEventListener('mousemove',move);window.addEventListener('mouseup',up);
}

/* Zen Ring Logic */
function renderZen(){
  const list=document.getElementById('zenTaskList');list.innerHTML='';
  const done=tasks.filter(t=>t.completed).length,total=tasks.length;
  const pct=total?Math.round(done/total*100):0;
  document.getElementById('zenPct').textContent=pct+'% DONE';
  document.getElementById('deskDoneVal').textContent=done+' / '+total+' Done';
  tasks.forEach(t=>{
    const row=document.createElement('div');row.className='task-item'+(t.completed?' done':'');
    row.onclick=()=>{t.completed=!t.completed;saveAll();renderZen();};
    row.innerHTML='<span class="task-chk">'+(t.completed?'✓':'')+'</span><span style="flex:1;font-size:13px;'+(t.completed?'text-decoration:line-through;opacity:.7':'')+'"></span><span style="font-size:11px;opacity:.65">'+t.durationMin+'m</span>';
    row.children[1].textContent=t.title;
    list.appendChild(row);
  });
}
function addZenTask(e){
  e.preventDefault();
  const inp=document.getElementById('zenNewInp');const v=inp.value.trim();if(!v)return;
  tasks.push({id:'t'+Date.now(),title:v,durationMin:25,completed:false});inp.value='';saveAll();renderZen();
}
function fmtPomo(){
  const m=Math.floor(pomoSecs/60),s=pomoSecs%60;
  document.getElementById('pomoReadout').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function setPomoMins(m){pomoRunning=false;clearInterval(pomoIv);pomoSecs=m*60;document.getElementById('pomoBtn').textContent='Start';fmtPomo();}
function resetPomo(){setPomoMins(25);}
function togglePomo(){
  pomoRunning=!pomoRunning;document.getElementById('pomoBtn').textContent=pomoRunning?'Pause':'Start';
  if(pomoRunning){pomoIv=setInterval(()=>{if(pomoSecs>0){pomoSecs--;fmtPomo();}else{pomoRunning=false;clearInterval(pomoIv);document.getElementById('pomoBtn').textContent='Start';}},1000);}
  else clearInterval(pomoIv);
}

/* Notes Logic */
function renderNotes(){
  const box=document.getElementById('notesList');box.innerHTML='';
  document.getElementById('deskNotesVal').textContent=notes.length+(notes.length===1?' Note Saved':' Notes Saved');
  notes.forEach(n=>{
    const b=document.createElement('button');b.className='btn-ghost';b.style.cssText='width:100%;text-align:left;margin-bottom:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'+(n.id===activeNoteId?'border-color:var(--accent);background:rgba(255,255,255,.16)':'');
    b.textContent=n.title||'Untitled';
    b.onclick=()=>{activeNoteId=n.id;loadActiveNote();renderNotes();};
    box.appendChild(b);
  });
}
function loadActiveNote(){
  const n=notes.find(x=>x.id===activeNoteId)||notes[0];if(!n)return;
  document.getElementById('noteTitleInp').value=n.title;
  document.getElementById('noteBodyInp').value=n.body;
}
function saveCurrentNote(){
  const n=notes.find(x=>x.id===activeNoteId);if(!n)return;
  n.title=document.getElementById('noteTitleInp').value;
  n.body=document.getElementById('noteBodyInp').value;
  saveAll();renderNotes();
}
function newNote(){const id='n'+Date.now();notes.unshift({id,title:'New Note',body:''});activeNoteId=id;saveAll();renderNotes();loadActiveNote();}

/* Calculator */
let calcExpr='';
const keys=['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','⌫','='];
const cGrid=document.getElementById('calcKeys');
keys.forEach(k=>{
  const b=document.createElement('button');b.className='calc-k'+(['/','*','-','+','='].includes(k)?' op':'');b.textContent=k;
  b.onclick=()=>{
    if(k==='C')calcExpr='';
    else if(k==='⌫')calcExpr=calcExpr.slice(0,-1);
    else if(k==='='){try{calcExpr=String(Function('"use strict";return ('+(calcExpr||'0')+')')());}catch{calcExpr='Error';}}
    else calcExpr+=k;
    document.getElementById('calcDisp').textContent=calcExpr||'0';
  };
  cGrid.appendChild(b);
});

/* Web Portal & Start Menu */
function goUrl(e){
  e.preventDefault();let u=document.getElementById('webUrlInp').value.trim();if(!u)return;
  if(!/^https?:\\/\\//i.test(u))u='https://'+u;
  window.open(u,'_blank','noopener');
}
function faviconOf(u){
  try{return 'https://www.google.com/s2/favicons?sz=64&domain_url='+encodeURIComponent(new URL(u).origin);}catch{return '';}
}
function renderStartMenu(){
  const q=(document.getElementById('smSearch').value||'').toLowerCase().trim();
  const grid=document.getElementById('smGrid');const pGrid=document.getElementById('portalGrid');
  grid.innerHTML='';pGrid.innerHTML='';
  const all=[...DEFAULT_APPS,...customApps];
  all.filter(a=>!q||a.name.toLowerCase().includes(q)).forEach(a=>{
    const tile=document.createElement('button');tile.className='sm-tile';
    if(a.kind==='os'){
      tile.innerHTML='<span style="font-size:22px">'+a.icon+'</span><span></span>';
      tile.children[1].textContent=a.name;
      tile.onclick=()=>openApp(a.id);
    }else{
      const fav=faviconOf(a.url);
      tile.innerHTML='<img src="'+fav+'" width="24" height="24" style="border-radius:6px"/><span></span>';
      tile.children[1].textContent=a.name;
      tile.onclick=()=>{window.open(a.url,'_blank','noopener');closePopovers();};
      pGrid.appendChild(tile.cloneNode(true));
      pGrid.lastChild.onclick=()=>window.open(a.url,'_blank','noopener');
    }
    grid.appendChild(tile);
  });
}
function addCustomApp(e){
  e.preventDefault();
  const name=document.getElementById('caName').value.trim();
  let url=document.getElementById('caUrl').value.trim();
  if(!name||!url)return;
  if(!/^https?:\\/\\//i.test(url))url='https://'+url;
  customApps.push({id:'ca-'+Date.now(),name,url,kind:'web'});
  document.getElementById('caName').value='';document.getElementById('caUrl').value='';
  document.getElementById('customAppForm').style.display='none';
  saveAll();renderStartMenu();
}

function closePopovers(){
  document.getElementById('startMenu').classList.remove('open');
  document.getElementById('controlPanel').classList.remove('open');
}
function toggleStartMenu(){
  const sm=document.getElementById('startMenu');const was=sm.classList.contains('open');
  closePopovers();if(!was){sm.classList.add('open');renderStartMenu();}
}
function toggleCc(){
  const cp=document.getElementById('controlPanel');const was=cp.classList.contains('open');
  closePopovers();if(!was)cp.classList.add('open');
}
function scheduleCcHide(){clearTimeout(ccTimer);ccTimer=setTimeout(()=>document.getElementById('controlPanel').classList.remove('open'),260);}
function cancelCcHide(){clearTimeout(ccTimer);}

document.getElementById('appleStartBtn').onclick=toggleStartMenu;
document.getElementById('ccToggleBtn').onclick=toggleCc;
document.addEventListener('click',(e)=>{
  if(!e.target.closest('#startMenu')&&!e.target.closest('#appleStartBtn')&&!e.target.closest('.dock')&&!e.target.closest('#controlPanel')&&!e.target.closest('#ccToggleBtn')){
    closePopovers();
  }
});

renderZen();renderNotes();loadActiveNote();renderStartMenu();fmtPomo();
</script>
</body>
</html>`;
}

export function downloadZenRingSingleFileHtml(
  tasks: Array<{ id: string; title: string; startTime: string; durationMin: number; completed: boolean }>
) {
  const html = buildFullZenOfflineHtml(tasks, '#6ee7b7', false);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Full-Zen-App-Offline.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
