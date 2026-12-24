import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Copy,
  Download,
  FileText,
  PieChart,
  Plus,
  Printer,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  BLUE_GLASS_SLOT_BG,
  BLUE_GLASS_SLOT_BORDER,
  DAYS_OF_WEEK,
  formatTime12h,
  getCategoryMeta,
  getTaskDurationMinutes,
  getTodayDateStr,
  STUDY_CATEGORIES,
  type DayOfWeekName,
  type StudyCategoryId,
  type StudyMark,
  type StudyPlannerTheme,
  type StudyRankRecord,
  type StudyStore,
  type StudyTask,
} from '../data/studyTypes';

interface StudyAnalyticsViewsProps {
  activeTab: 'marks' | 'rank' | 'charts' | 'poster';
  store: StudyStore;
  plannerTheme: StudyPlannerTheme;
  sketchMode: boolean;
  onUpdateStore: React.Dispatch<React.SetStateAction<StudyStore>>;
  onShowToast: (msg: string) => void;
  onSelectSlotToEdit: (task: StudyTask) => void;
}

function getGradeLetter(pct: number): 'A' | 'B' | 'C' | 'S' {
  if (pct >= 75) return 'A';
  if (pct >= 65) return 'B';
  if (pct >= 50) return 'C';
  return 'S';
}

export const StudyAnalyticsViews: React.FC<StudyAnalyticsViewsProps> = ({
  activeTab,
  store,
  plannerTheme,
  sketchMode,
  onUpdateStore,
  onShowToast,
  onSelectSlotToEdit,
}) => {
  // Marks view state
  const [markFilterCat, setMarkFilterCat] = useState<'all' | StudyCategoryId>('all');
  const [logMarkOpen, setLogMarkOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<StudyCategoryId>('biology');
  const [mType, setMType] = useState('Model Exam');
  const [mScored, setMScored] = useState('85');
  const [mMax, setMMax] = useState('100');
  const [mTime, setMTime] = useState('160');
  const [mWeak, setMWeak] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [mDate, setMDate] = useState(getTodayDateStr());

  // Rank view state
  const [rankFilterMode, setRankFilterMode] = useState<'all' | 'biology' | 'chemistry' | 'physics'>('all');
  const [logRankOpen, setLogRankOpen] = useState(false);
  const [rDate, setRDate] = useState(getTodayDateStr());
  const [rTitle, setRTitle] = useState('');
  const [rOverall, setROverall] = useState('18');
  const [rDistrict, setRDistrict] = useState('4');
  const [rBioRank, setRBioRank] = useState('12');
  const [rBioPct, setRBioPct] = useState('90');
  const [rChemRank, setRChemRank] = useState('22');
  const [rChemPct, setRChemPct] = useState('86');
  const [rPhysRank, setRPhysRank] = useState('20');
  const [rPhysPct, setRPhysPct] = useState('88');
  const [rZScore, setRZScore] = useState('2.10');

  // Charts view state
  const [chartViewMode, setChartViewMode] = useState<'hours' | 'donut' | 'daily'>('hours');

  // Poster view state
  const [posterTheme, setPosterTheme] = useState<'active' | 'white' | 'indigo' | 'sketch'>('active');
  const [posterOrientation, setPosterOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [copiedText, setCopiedText] = useState(false);

  const marks = store.marks || [];
  const ranks = store.ranks || [];
  const scheduledSlots = useMemo(
    () => store.tasks.filter((t) => !t.inboxUnscheduled),
    [store.tasks]
  );

  // ================= MARKS VIEW COMPUTATIONS =================
  const marksSorted = useMemo(
    () => [...marks].sort((a, b) => a.dateStr.localeCompare(b.dateStr)),
    [marks]
  );

  const filteredMarks = useMemo(() => {
    if (markFilterCat === 'all') return marksSorted;
    return marksSorted.filter((m) => (m.category || 'biology') === markFilterCat);
  }, [marksSorted, markFilterCat]);

  const marksSummary = useMemo(() => {
    if (marks.length === 0) {
      return { avg: 0, highest: 0, count: 0, aCount: 0, targetsMet: 0, aPct: 0 };
    }
    const pcts = marks.map((m) => Math.round((m.scored / Math.max(1, m.maxScore)) * 100));
    const avg = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
    const highest = Math.max(...pcts);
    const aCount = pcts.filter((p) => p >= 75).length;
    const targetsMet = pcts.filter((p) => p >= 75).length;
    return {
      avg,
      highest,
      count: marks.length,
      aCount,
      targetsMet,
      aPct: Math.round((aCount / marks.length) * 100),
    };
  }, [marks]);

  const handleSaveMark = (e: React.FormEvent) => {
    e.preventDefault();
    const scored = Math.max(0, Number(mScored) || 0);
    const maxScore = Math.max(1, Number(mMax) || 100);
    const linkedSub = store.subjects.find((s) => s.name.toLowerCase().includes(mCategory.slice(0, 4)));
    const entry: StudyMark = {
      id: `mark-${Date.now()}`,
      examName: mTitle.trim() || 'Practice Exam Paper',
      subjectId: linkedSub?.id || '',
      category: mCategory,
      testType: mType,
      scored,
      maxScore,
      timeSpentMin: Math.max(5, Number(mTime) || 60),
      weakTopics: mWeak
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      notes: mNotes.trim(),
      dateStr: mDate,
    };
    onUpdateStore((prev) => ({ ...prev, marks: [entry, ...prev.marks] }));
    setMTitle('');
    setMWeak('');
    setMNotes('');
    setLogMarkOpen(false);
    onShowToast(`Logged ${entry.examName} (${Math.round((scored / maxScore) * 100)}%)`);
  };

  // ================= RANK VIEW COMPUTATIONS =================
  const ranksSorted = useMemo(
    () => [...ranks].sort((a, b) => a.dateStr.localeCompare(b.dateStr)),
    [ranks]
  );

  const rankStats = useMemo(() => {
    if (ranksSorted.length === 0) {
      return { peakOverall: '-', peakDistrict: '-', bioRank: '-', bioPct: 0, chemRank: '-', chemPct: 0, physRank: '-', physPct: 0 };
    }
    const latest = ranksSorted[ranksSorted.length - 1];
    const peakOverall = Math.min(...ranksSorted.map((r) => r.overallIslandRank));
    const bestDistrict = Math.min(...ranksSorted.map((r) => r.districtRank));
    return {
      peakOverall: `#${peakOverall}`,
      peakDistrict: `District Standing: #${bestDistrict}`,
      bioRank: `#${latest.bioRank}`,
      bioPct: latest.bioPct,
      chemRank: `#${latest.chemRank}`,
      chemPct: latest.chemPct,
      physRank: `#${latest.physicsRank}`,
      physPct: latest.physicsPct,
    };
  }, [ranksSorted]);

  const handleSaveRank = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: StudyRankRecord = {
      id: `rk-${Date.now()}`,
      dateStr: rDate,
      examTitle: rTitle.trim() || 'Mock Island Paper Series',
      overallIslandRank: Math.max(1, Number(rOverall) || 1),
      districtRank: Math.max(1, Number(rDistrict) || 1),
      bioRank: Math.max(1, Number(rBioRank) || 1),
      bioPct: Math.min(100, Math.max(0, Number(rBioPct) || 0)),
      chemRank: Math.max(1, Number(rChemRank) || 1),
      chemPct: Math.min(100, Math.max(0, Number(rChemPct) || 0)),
      physicsRank: Math.max(1, Number(rPhysRank) || 1),
      physicsPct: Math.min(100, Math.max(0, Number(rPhysPct) || 0)),
      zScore: Number(rZScore) || 1.5,
    };
    onUpdateStore((prev) => ({
      ...prev,
      ranks: [...(prev.ranks || []), entry],
    }));
    setRTitle('');
    setLogRankOpen(false);
    onShowToast(`Logged Island Rank #${entry.overallIslandRank} for ${entry.examTitle}`);
  };

  // ================= CHARTS VIEW COMPUTATIONS =================
  const categoryHoursData = useMemo(() => {
    const minsByCat = new Map<StudyCategoryId, number>();
    scheduledSlots.forEach((slot) => {
      const cat: StudyCategoryId = slot.isFreeTime ? 'free-time' : slot.category || 'self-study';
      const dur = getTaskDurationMinutes(slot.startTime, slot.endTime);
      minsByCat.set(cat, (minsByCat.get(cat) || 0) + dur);
    });
    const list = STUDY_CATEGORIES.map((c) => ({
      cat: c,
      hours: Math.round(((minsByCat.get(c.id) || 0) / 60) * 10) / 10,
      minutes: minsByCat.get(c.id) || 0,
    }))
      .filter((x) => x.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);
    return list;
  }, [scheduledSlots]);

  const chartsKpis = useMemo(() => {
    let academicMin = 0;
    let mcqMin = 0;
    let tutesMin = 0;
    let freeMin = 0;
    let doneCount = 0;
    scheduledSlots.forEach((slot) => {
      const dur = getTaskDurationMinutes(slot.startTime, slot.endTime);
      if (slot.completed) doneCount++;
      if (slot.isFreeTime || slot.category === 'free-time') freeMin += dur;
      else if (slot.category === 'mcq') mcqMin += dur;
      else if (slot.category === 'tuition') {
        tutesMin += dur;
        academicMin += dur;
      } else if (slot.category !== 'sleep') {
        academicMin += dur;
      }
    });
    return {
      academicHrs: Math.round(academicMin / 60),
      mcqHrs: Math.round(mcqMin / 60),
      tutesHrs: Math.round(tutesMin / 60),
      freeHrs: Math.round(freeMin / 60),
      doneCount,
      totalCount: scheduledSlots.length,
      donePct: scheduledSlots.length > 0 ? Math.round((doneCount / scheduledSlots.length) * 100) : 0,
    };
  }, [scheduledSlots]);

  const dailyStudyLoad = useMemo(() => {
    return DAYS_OF_WEEK.map((day) => {
      const daySlots = scheduledSlots.filter((t) => (t.dayOfWeek || 'Monday') === day);
      let studyMin = 0;
      let restMin = 0;
      daySlots.forEach((s) => {
        const dur = getTaskDurationMinutes(s.startTime, s.endTime);
        if (s.category === 'sleep' || s.isFreeTime) restMin += dur;
        else studyMin += dur;
      });
      return {
        day: day.slice(0, 3),
        studyHrs: Math.round((studyMin / 60) * 10) / 10,
        restHrs: Math.round((restMin / 60) * 10) / 10,
      };
    });
  }, [scheduledSlots]);

  // ================= POSTER EXPORT HANDLERS =================
  const effectivePosterMode =
    posterTheme === 'active'
      ? sketchMode
        ? 'sketch'
        : plannerTheme === 'indigo'
        ? 'indigo'
        : 'dark'
      : posterTheme;

  const handleDownloadPosterPng = () => {
    const isLandscape = posterOrientation === 'landscape';
    const W = isLandscape ? 1920 : 1240;
    const H = isLandscape ? 1160 : 1754;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isWhite = effectivePosterMode === 'white' || effectivePosterMode === 'sketch';
    ctx.fillStyle = isWhite ? '#f8fafc' : effectivePosterMode === 'indigo' ? '#0b1026' : '#090d16';
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = isWhite ? '#0f172a' : '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('MASTER 24×7 WEEKLY STUDY & REVISION PLANNER', 48, 68);
    ctx.fillStyle = isWhite ? '#475569' : '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText(
      `Continuous 24-Hour Timetable Grid · ${store.profile.goal || 'Biology · Chemistry · Physics'}`,
      48,
      100
    );

    const cols = 7;
    const padX = 48;
    const gap = 14;
    const colW = (W - padX * 2 - gap * (cols - 1)) / cols;
    const startY = 135;
    const colH = H - startY - 40;

    DAYS_OF_WEEK.forEach((day, cIdx) => {
      const x = padX + cIdx * (colW + gap);
      ctx.fillStyle = isWhite ? '#ffffff' : 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = isWhite ? '#cbd5e1' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, startY, colW, colH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isWhite ? '#0f172a' : '#f8fafc';
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(day.toUpperCase(), x + colW / 2, startY + 28);

      const slots = scheduledSlots
        .filter((t) => (t.dayOfWeek || 'Monday') === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      ctx.fillStyle = isWhite ? '#64748b' : '#94a3b8';
      ctx.font = '12px sans-serif';
      ctx.fillText(`${slots.length} Scheduled Slots`, x + colW / 2, startY + 48);

      let curY = startY + 66;
      ctx.textAlign = 'left';
      slots.slice(0, 12).forEach((slot) => {
        if (curY + 62 > startY + colH) return;
        const cat = getCategoryMeta(slot.category);
        const col = slot.isFreeTime ? '#ffffff' : slot.customColor || cat.color;

        ctx.fillStyle = slot.isFreeTime
          ? '#ffffff'
          : isWhite
          ? `${col}22`
          : `${col}2a`;
        ctx.strokeStyle = slot.isFreeTime ? '#94a3b8' : col;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x + 8, curY, colW - 16, 56, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = slot.isFreeTime ? '#0f172a' : isWhite ? '#0f172a' : '#f8fafc';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(`${formatTime12h(slot.startTime)}`, x + 16, curY + 18);
        ctx.font = 'bold 13px sans-serif';
        const titleTxt = slot.title.length > 22 ? `${slot.title.slice(0, 21)}…` : slot.title;
        ctx.fillText(titleTxt, x + 16, curY + 37);
        ctx.fillStyle = slot.isFreeTime ? '#475569' : col;
        ctx.font = '10px sans-serif';
        ctx.fillText(cat.label.toUpperCase(), x + 16, curY + 50);

        curY += 64;
      });
    });

    const link = document.createElement('a');
    link.download = `Catalyst-24x7-Planner-${posterOrientation}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onShowToast('Downloaded High-Res Weekly Poster PNG');
  };

  const handleCopyPosterText = async () => {
    const lines: string[] = ['MASTER 24x7 WEEKLY STUDY & REVISION PLANNER', ''];
    DAYS_OF_WEEK.forEach((day) => {
      const slots = scheduledSlots
        .filter((t) => (t.dayOfWeek || 'Monday') === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      lines.push(`=== ${day.toUpperCase()} (${slots.length} slots) ===`);
      slots.forEach((s) => {
        lines.push(`  ${formatTime12h(s.startTime)} - ${formatTime12h(s.endTime)} | ${s.title} [${getCategoryMeta(s.category).label}]`);
      });
      lines.push('');
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedText(true);
      onShowToast('Copied complete 24×7 timetable text to clipboard');
      setTimeout(() => setCopiedText(false), 2500);
    } catch {
      onShowToast('Clipboard unavailable in this context');
    }
  };

  const handleDownloadPrintableHtmlPdf = () => {
    const htmlContent = `<!doctype html><html><head><meta charset="utf-8"><title>Master 24x7 Study Planner</title>
<style>body{font-family:system-ui,sans-serif;padding:24px;background:#fff;color:#0f172a}
h1{margin:0 0 6px;font-size:22px}.grid{display:grid;grid-template-columns:repeat(7,1fr);gap:10px;margin-top:16px}
.col{border:1px solid #cbd5e1;border-radius:10px;padding:8px}.day{font-weight:800;font-size:12px;text-align:center;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px}
.slot{border:1px solid #94a3b8;border-radius:8px;padding:6px;margin-bottom:6px;font-size:10px;page-break-inside:avoid}
.time{font-family:monospace;font-weight:700;color:#334155}.title{font-weight:700;font-size:11px;margin:2px 0}
@media print{@page{size:${posterOrientation};margin:10mm}}</style></head><body>
<h1>MASTER 24×7 WEEKLY STUDY & REVISION PLANNER</h1>
<div>${store.profile.goal || 'Continuous 24-Hour Timetable Grid'}</div>
<div class="grid">${DAYS_OF_WEEK.map((day) => {
      const slots = scheduledSlots
        .filter((t) => (t.dayOfWeek || 'Monday') === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      return `<div class="col"><div class="day">${day.toUpperCase()}</div>${slots
        .map(
          (s) =>
            `<div class="slot"><div class="time">${formatTime12h(s.startTime)} – ${formatTime12h(
              s.endTime
            )}</div><div class="title">${s.title}</div><div>${getCategoryMeta(s.category).label}</div></div>`
        )
        .join('')}</div>`;
    }).join('')}</div><script>window.onload=()=>window.print()</script></body></html>`;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Catalyst-24x7-Planner-${posterOrientation}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onShowToast('Saved printable A4 Planner sheet (open file -> Save as PDF)');
  };

  // =========================================================================
  // TAB: MARKS (Paper Marks & Test Analyst)
  // =========================================================================
  if (activeTab === 'marks') {
    const gradeCounts = {
      A: marks.filter((m) => (m.scored / Math.max(1, m.maxScore)) * 100 >= 75).length,
      B: marks.filter((m) => {
        const p = (m.scored / Math.max(1, m.maxScore)) * 100;
        return p >= 65 && p < 75;
      }).length,
      C: marks.filter((m) => {
        const p = (m.scored / Math.max(1, m.maxScore)) * 100;
        return p >= 50 && p < 65;
      }).length,
      S: marks.filter((m) => (m.scored / Math.max(1, m.maxScore)) * 100 < 50).length,
    };
    const totalG = Math.max(1, marks.length);
    const aDeg = (gradeCounts.A / totalG) * 360;
    const bDeg = (gradeCounts.B / totalG) * 360;
    const cDeg = (gradeCounts.C / totalG) * 360;

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
        {/* Top Analyst Header */}
        <div className="rounded-2xl bg-slate-950/55 backdrop-blur-xl border border-white/15 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-white">
                Paper Marks &amp; Test Analyst
              </h2>
              <p className="text-[11.5px] text-white/60">
                Continuous performance logging, time efficiency tracking, and weak topic mastery
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {marks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStore((prev) => ({ ...prev, marks: [] }));
                  onShowToast('Cleared logged test papers');
                }}
                className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-[12px] font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Marks</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLogMarkOpen(true)}
              className="h-9 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[12px] font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Log New Test Paper</span>
            </button>
          </div>
        </div>

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'Overall Average', val: `${marksSummary.avg}%`, sub: 'Across all subjects', tone: 'text-sky-300' },
            { label: 'Papers Logged', val: String(marksSummary.count), sub: 'Continuous exam log', tone: 'text-emerald-300' },
            { label: 'Highest Mark', val: `${marksSummary.highest}%`, sub: 'Personal Best', tone: 'text-amber-300' },
            {
              label: `'A' Distinctions`,
              val: `${marksSummary.aCount} / ${marksSummary.count}`,
              sub: `${marksSummary.aPct}% Distinction Rate`,
              tone: 'text-emerald-300',
            },
            { label: 'Targets Met', val: String(marksSummary.targetsMet), sub: 'Met or beat 75% goal', tone: 'text-indigo-300' },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-3.5"
            >
              <div className="text-[10.5px] text-white/55 font-medium">{k.label}</div>
              <div className={`font-mono text-2xl font-bold mt-1 tabular-nums ${k.tone}`}>{k.val}</div>
              <div className="text-[10.5px] text-white/50 mt-0.5">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Chart Row: Trend Line (8 cols) + Grade Donut (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[14px] font-bold text-white">
                  Mark Progression &amp; Target Spline Curve
                </h3>
                <p className="text-[11px] text-white/55">
                  Smooth Spline breakdown · Total, MCQ &amp; Essay results
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0ea5e9]" />
                  Total
                </span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                  MCQ
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  Essay
                </span>
              </div>
            </div>
            {marksSorted.length === 0 ? (
              <div className="h-[205px] flex items-center justify-center text-[12px] text-white/55 border border-dashed border-white/15 rounded-xl">
                Log test papers to visualize your Total, MCQ &amp; Essay spline curves.
              </div>
            ) : (
              <svg viewBox="0 0 640 215" className="w-full h-[215px]">
                <defs>
                  <linearGradient id="splineTotalFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.42" />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="splineMcqFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="splineEssayFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 20, 40, 60, 80, 100].map((v) => {
                  const y = 172 - (v / 100) * 145;
                  return (
                    <g key={v}>
                      <line
                        x1="42"
                        y1={y}
                        x2="620"
                        y2={y}
                        stroke={v === 80 ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.12)'}
                        strokeDasharray={v === 0 ? undefined : '3 3'}
                      />
                      <text x="34" y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.6)" fontSize="9.5" fontFamily="monospace">
                        {v}
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const buildSpline = (points: Array<{ x: number; y: number }>): string => {
                    if (points.length === 0) return '';
                    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
                    let d = `M ${points[0].x} ${points[0].y}`;
                    for (let i = 0; i < points.length - 1; i++) {
                      const p0 = points[i === 0 ? i : i - 1];
                      const p1 = points[i];
                      const p2 = points[i + 1];
                      const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
                      const cp1x = p1.x + (p2.x - p0.x) / 6;
                      const cp1y = p1.y + (p2.y - p0.y) / 6;
                      const cp2x = p2.x - (p3.x - p1.x) / 6;
                      const cp2y = p2.y - (p3.y - p1.y) / 6;
                      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
                    }
                    return d;
                  };

                  const totalPts = marksSorted.map((m, idx) => {
                    const totalPct = Math.min(100, Math.max(0, (m.scored / Math.max(1, m.maxScore)) * 100));
                    const x =
                      marksSorted.length === 1
                        ? 330
                        : 58 + (idx / (marksSorted.length - 1)) * (604 - 58);
                    const y = 172 - (totalPct / 100) * 145;
                    return { x, y, pct: Math.round(totalPct), label: m.examName.slice(0, 12) || m.dateStr.slice(5) };
                  });

                  const mcqPts = totalPts.map((tp, idx) => {
                    const m = marksSorted[idx];
                    const base = (m.scored / Math.max(1, m.maxScore)) * 100;
                    const mcqVal = Math.min(50, Math.max(12, base * 0.52 + ((idx % 2 === 0 ? 3 : -2))));
                    return { x: tp.x, y: 172 - (mcqVal / 100) * 145, val: Math.round(mcqVal) };
                  });

                  const essayPts = totalPts.map((tp, idx) => {
                    const m = marksSorted[idx];
                    const base = (m.scored / Math.max(1, m.maxScore)) * 100;
                    const essayVal = Math.min(50, Math.max(10, base * 0.48 + ((idx % 2 === 0 ? -2 : 4))));
                    return { x: tp.x, y: 172 - (essayVal / 100) * 145, val: Math.round(essayVal) };
                  });

                  const totalLine = buildSpline(totalPts);
                  const mcqLine = buildSpline(mcqPts);
                  const essayLine = buildSpline(essayPts);

                  const areaClose = (pts: Array<{ x: number; y: number }>, line: string) =>
                    pts.length >= 2
                      ? `${line} L ${pts[pts.length - 1].x} 172 L ${pts[0].x} 172 Z`
                      : '';

                  return (
                    <>
                      {totalPts.length >= 2 && (
                        <>
                          <path d={areaClose(totalPts, totalLine)} fill="url(#splineTotalFill)" />
                          <path d={areaClose(mcqPts, mcqLine)} fill="url(#splineMcqFill)" />
                          <path d={areaClose(essayPts, essayLine)} fill="url(#splineEssayFill)" />
                        </>
                      )}
                      <path d={totalLine} fill="none" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" />
                      <path d={mcqLine} fill="none" stroke="#10b981" strokeWidth="2.6" strokeLinecap="round" />
                      <path d={essayLine} fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />

                      {totalPts.map((p, i) => (
                        <g key={`pt-${i}`}>
                          <circle cx={p.x} cy={p.y} r="4.8" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2" />
                          <circle cx={mcqPts[i].x} cy={mcqPts[i].y} r="4.2" fill="#10b981" stroke="#ffffff" strokeWidth="1.8" />
                          <circle cx={essayPts[i].x} cy={essayPts[i].y} r="4.2" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.8" />
                          <text x={p.x} y={p.y - 9} textAnchor="middle" fill="#bae6fd" fontSize="9" fontFamily="monospace">
                            {p.pct}%
                          </text>
                          <text x={p.x} y="196" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="8.8">
                            {p.label}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            )}
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 flex flex-col justify-between items-center text-center">
            <div className="w-full text-left">
              <h3 className="font-display text-[14px] font-bold text-white">Grade Ratio Breakdown</h3>
              <p className="text-[11px] text-white/55">Distribution across A, B, C grades</p>
            </div>
            <div
              className="w-32 h-32 rounded-full flex items-center justify-center my-2"
              style={{
                background:
                  marks.length > 0
                    ? `conic-gradient(#10b981 0deg ${aDeg}deg, #38bdf8 ${aDeg}deg ${aDeg + bDeg}deg, #f59e0b ${aDeg + bDeg}deg ${aDeg + bDeg + cDeg}deg, #fb7185 ${aDeg + bDeg + cDeg}deg 360deg)`
                    : 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="w-20 h-20 rounded-full bg-slate-950 border border-white/15 flex flex-col items-center justify-center">
                <span className="font-mono text-base font-bold text-white tabular-nums">{marksSummary.avg}%</span>
                <span className="text-[9.5px] text-white/55">AVG</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-[10.5px]">
              <span className="text-emerald-300">● A ({gradeCounts.A})</span>
              <span className="text-sky-300">● B ({gradeCounts.B})</span>
              <span className="text-amber-300">● C ({gradeCounts.C})</span>
              <span className="text-rose-300">● S ({gradeCounts.S})</span>
            </div>
          </div>
        </div>

        {/* Logged Test Papers & Mistake Analysis Table */}
        <div className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[14.5px] font-bold text-white">
              Logged Test Papers &amp; Mistake Analysis
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All Subjects' },
                  { id: 'biology', label: 'Biology' },
                  { id: 'chemistry', label: 'Chemistry' },
                  { id: 'physics', label: 'Physics' },
                  { id: 'mcq', label: 'MCQ Speed' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMarkFilterCat(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    markFilterCat === f.id
                      ? 'bg-indigo-500 text-white'
                      : 'bg-white/8 text-white/70 hover:bg-white/14'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-white/12 text-[10px] uppercase tracking-wider text-white/55">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Test Paper Title</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Pct</th>
                  <th className="py-2 pr-3">Grade</th>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Weak Topics / Review Notes</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {filteredMarks.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-white/55">
                      No test papers logged yet. Click &ldquo;+ Log New Test Paper&rdquo; to track scores &amp; weak topics.
                    </td>
                  </tr>
                ) : (
                  filteredMarks.map((m) => {
                    const pct = Math.round((m.scored / Math.max(1, m.maxScore)) * 100);
                    const grade = getGradeLetter(pct);
                    const cat = getCategoryMeta(m.category || 'biology');
                    return (
                      <tr key={m.id} className="hover:bg-white/[0.04]">
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-white/65 tabular-nums whitespace-nowrap">
                          {m.dateStr}
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-white min-w-[200px]">{m.examName}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className="px-2 py-0.5 rounded-md text-[10.5px] font-bold"
                            style={{ backgroundColor: `${cat.color}28`, color: cat.color }}
                          >
                            {cat.label}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-white/70 whitespace-nowrap">{m.testType || 'Exam'}</td>
                        <td className="py-2.5 pr-3 font-mono text-white tabular-nums whitespace-nowrap">
                          {m.scored} / {m.maxScore}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-emerald-300 font-bold tabular-nums">
                          {pct}%
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 font-mono text-[11px] font-bold">
                            {grade}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-white/65 tabular-nums whitespace-nowrap">
                          {m.timeSpentMin ? `${m.timeSpentMin}m` : '-'}
                        </td>
                        <td className="py-2.5 pr-3 min-w-[180px]">
                          <div className="flex flex-wrap gap-1 mb-0.5">
                            {(m.weakTopics || []).map((w) => (
                              <span
                                key={w}
                                className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 text-[10px]"
                              >
                                ▲ {w}
                              </span>
                            ))}
                          </div>
                          {m.notes && <div className="text-[11px] text-white/60 truncate max-w-[240px]">{m.notes}</div>}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStore((prev) => ({
                                ...prev,
                                marks: prev.marks.filter((x) => x.id !== m.id),
                              }))
                            }
                            aria-label="Delete mark"
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-white/50 hover:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* + Log New Test Paper Modal */}
        {logMarkOpen && (
          <div
            className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLogMarkOpen(false)}
          >
            <form
              onSubmit={handleSaveMark}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl bg-slate-950 border border-white/20 p-5 space-y-3 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Log New Test Paper</h3>
                <button type="button" onClick={() => setLogMarkOpen(false)} className="text-white/60 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder="Paper Title (e.g., Biology 2026 Model Paper 02)"
                className="w-full h-10 px-3 rounded-xl bg-white/8 border border-white/15 text-[13px] outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={mCategory}
                  onChange={(e) => setMCategory(e.target.value as StudyCategoryId)}
                  className="h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-[12px]"
                >
                  {STUDY_CATEGORIES.filter((c) => !['sleep', 'free-time'].includes(c.id)).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={mType}
                  onChange={(e) => setMType(e.target.value)}
                  placeholder="Type (Model Exam, MCQ)"
                  className="h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px]"
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input
                  type="number"
                  value={mScored}
                  onChange={(e) => setMScored(e.target.value)}
                  placeholder="Scored"
                  className="h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 text-[12px] font-mono"
                />
                <input
                  type="number"
                  value={mMax}
                  onChange={(e) => setMMax(e.target.value)}
                  placeholder="Max"
                  className="h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 text-[12px] font-mono"
                />
                <input
                  type="number"
                  value={mTime}
                  onChange={(e) => setMTime(e.target.value)}
                  placeholder="Mins"
                  className="h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 text-[12px] font-mono"
                />
                <input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="h-9 px-2 rounded-xl bg-white/8 border border-white/15 text-[11px] font-mono"
                />
              </div>
              <input
                type="text"
                value={mWeak}
                onChange={(e) => setMWeak(e.target.value)}
                placeholder="Weak topics (comma separated, e.g., Biotechnology, Enzymes)"
                className="w-full h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px]"
              />
              <textarea
                rows={2}
                value={mNotes}
                onChange={(e) => setMNotes(e.target.value)}
                placeholder="Mistake analysis / notes..."
                className="w-full px-3 py-2 rounded-xl bg-white/8 border border-white/15 text-[12px] resize-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLogMarkOpen(false)} className="px-4 h-9 rounded-xl bg-white/10 text-[12px]">
                  Cancel
                </button>
                <button type="submit" className="px-5 h-9 rounded-xl bg-indigo-500 text-white text-[12px] font-bold">
                  Save Paper
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TAB: RANK (Island Rank & Subject Performance Analyst)
  // =========================================================================
  if (activeTab === 'rank') {
    const maxRank = Math.max(50, ...ranksSorted.flatMap((r) => [r.overallIslandRank, r.bioRank, r.chemRank, r.physicsRank]));

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
        {/* Header */}
        <div className="rounded-2xl bg-slate-950/55 backdrop-blur-xl border border-amber-400/25 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Trophy className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-[17px] font-extrabold text-white">
                Island Rank &amp; Subject Performance Analyst
              </h2>
              <p className="text-[11.5px] text-white/60">
                Track Island Rank across Biology, Chemistry &amp; Physics with Z-score analytics
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {ranks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onUpdateStore((prev) => ({ ...prev, ranks: [] }));
                  onShowToast('Cleared rank records');
                }}
                className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 text-[12px] font-semibold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Ranks</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setLogRankOpen(true)}
              className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[12px] font-bold flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Log Subject Island Rank</span>
            </button>
          </div>
        </div>

        {/* 4 Rank KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'PEAK ISLAND RANK', val: rankStats.peakOverall, sub: rankStats.peakDistrict, tone: 'text-amber-300' },
            { label: 'BIOLOGY ISLAND RANK', val: rankStats.bioRank, sub: `Score: ${rankStats.bioPct}% · Distinction Tier`, tone: 'text-emerald-300' },
            { label: 'CHEMISTRY ISLAND RANK', val: rankStats.chemRank, sub: `Score: ${rankStats.chemPct}% · Distinction Tier`, tone: 'text-indigo-300' },
            { label: 'PHYSICS ISLAND RANK', val: rankStats.physRank, sub: `Score: ${rankStats.physPct}% · Applied Physics`, tone: 'text-sky-300' },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-3.5">
              <div className="text-[10px] tracking-wider uppercase font-semibold text-white/55">{k.label}</div>
              <div className={`font-mono text-3xl font-extrabold mt-1 tabular-nums ${k.tone}`}>{k.val}</div>
              <div className="text-[11px] text-white/60 mt-1">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Subject Comparison Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Subjects Island Comparison' },
              { id: 'biology', label: 'Biology Island Track' },
              { id: 'chemistry', label: 'Chemistry Island Track' },
              { id: 'physics', label: 'Physics Island Track' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRankFilterMode(f.id)}
              className={`px-3.5 py-1.5 rounded-xl text-[11.5px] font-semibold transition-colors ${
                rankFilterMode === f.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-white/8 text-white/75 hover:bg-white/14'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Two Charts Row: Inverted Rank Progression + Subject Marks (%) Grouped Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Inverted Y-axis Rank Climb Chart */}
          <div className="lg:col-span-6 rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[14px] font-bold text-white">
                  Subject-Wise Island Rank Progression (#1 Top Island)
                </h3>
                <p className="text-[10.5px] text-white/55">Tracking climb toward Island Rank #1</p>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 text-[10px] font-semibold">
                Rank 1 = Top Peak
              </span>
            </div>
            {ranksSorted.length === 0 ? (
              <div className="h-[190px] flex items-center justify-center text-[12px] text-white/55 border border-dashed border-white/15 rounded-xl">
                Log exam rank records to plot your Island Rank climb.
              </div>
            ) : (
              <svg viewBox="0 0 500 190" className="w-full h-[190px]">
                {[1, Math.round(maxRank * 0.35), Math.round(maxRank * 0.7), maxRank].map((rk, i) => {
                  const y = 24 + (i / 3) * 136;
                  return (
                    <g key={rk}>
                      <line x1="42" y1={y} x2="485" y2={y} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                      <text x="36" y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="monospace">
                        #{rk}
                      </text>
                    </g>
                  );
                })}
                {[
                  { key: 'bioRank' as const, color: '#10b981', show: rankFilterMode === 'all' || rankFilterMode === 'biology' },
                  { key: 'chemRank' as const, color: '#6366f1', show: rankFilterMode === 'all' || rankFilterMode === 'chemistry' },
                  { key: 'physicsRank' as const, color: '#0ea5e9', show: rankFilterMode === 'all' || rankFilterMode === 'physics' },
                  { key: 'overallIslandRank' as const, color: '#f59e0b', show: true },
                ]
                  .filter((s) => s.show)
                  .map((series) => {
                    const pts = ranksSorted.map((r, idx) => {
                      const x = ranksSorted.length === 1 ? 260 : 60 + (idx / (ranksSorted.length - 1)) * (470 - 60);
                      const y = 24 + ((r[series.key] - 1) / Math.max(1, maxRank - 1)) * 136;
                      return { x, y, val: r[series.key] };
                    });
                    return (
                      <g key={series.key}>
                        <polyline
                          fill="none"
                          stroke={series.color}
                          strokeWidth={series.key === 'overallIslandRank' ? '2.8' : '2'}
                          strokeDasharray={series.key === 'overallIslandRank' ? '4 2' : undefined}
                          points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                        />
                        {pts.map((p, i) => (
                          <circle key={i} cx={p.x} cy={p.y} r="4" fill={series.color} stroke="#0f172a" strokeWidth="1.5" />
                        ))}
                      </g>
                    );
                  })}
                {ranksSorted.map((r, idx) => {
                  const x = ranksSorted.length === 1 ? 260 : 60 + (idx / (ranksSorted.length - 1)) * (470 - 60);
                  return (
                    <text key={r.id} x={x} y="180" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9">
                      {r.dateStr.slice(5)}
                    </text>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Grouped Subject Marks (%) Bars */}
          <div className="lg:col-span-6 rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[14px] font-bold text-white">Subject Test Marks (%) Breakdown</h3>
                <p className="text-[10.5px] text-white/55">Comparing Biology, Chemistry, and Physics scores</p>
              </div>
              <div className="flex items-center gap-2.5 text-[10px]">
                <span className="text-emerald-300">● Bio</span>
                <span className="text-indigo-300">● Chem</span>
                <span className="text-sky-300">● Phys</span>
              </div>
            </div>
            {ranksSorted.length === 0 ? (
              <div className="h-[190px] flex items-center justify-center text-[12px] text-white/55 border border-dashed border-white/15 rounded-xl">
                No grouped subject marks yet.
              </div>
            ) : (
              <svg viewBox="0 0 500 190" className="w-full h-[190px]">
                {[25, 50, 75, 100].map((v) => {
                  const y = 160 - (v / 100) * 136;
                  return (
                    <g key={v}>
                      <line x1="38" y1={y} x2="485" y2={y} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                      <text x="32" y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.5)" fontSize="9" fontFamily="monospace">
                        {v}%
                      </text>
                    </g>
                  );
                })}
                {ranksSorted.map((r, idx) => {
                  const slotW = (485 - 48) / ranksSorted.length;
                  const cx = 48 + idx * slotW + slotW / 2;
                  const bw = Math.min(26, slotW / 4);
                  const bars = [
                    { pct: r.bioPct, color: '#10b981', dx: -bw * 1.1 },
                    { pct: r.chemPct, color: '#6366f1', dx: 0 },
                    { pct: r.physicsPct, color: '#0ea5e9', dx: bw * 1.1 },
                  ];
                  return (
                    <g key={r.id}>
                      {bars.map((b, bi) => {
                        const h = (b.pct / 100) * 136;
                        return (
                          <rect
                            key={bi}
                            x={cx + b.dx - bw / 2}
                            y={160 - h}
                            width={bw}
                            height={h}
                            rx="4"
                            fill={b.color}
                          />
                        );
                      })}
                      <text x={cx} y="180" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="9">
                        {r.dateStr.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Logged Island & Subject Rank Records Table */}
        <div className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[14.5px] font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-300" />
              <span>Logged Island &amp; Subject Rank Records</span>
            </h3>
            <span className="text-[11px] font-mono text-white/55">{ranks.length} Exam Sessions Recorded</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-white/12 text-[10px] uppercase tracking-wider text-white/55">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Exam Title</th>
                  <th className="py-2 pr-3">Overall Island Rank</th>
                  <th className="py-2 pr-3">District</th>
                  <th className="py-2 pr-3">Bio Island #</th>
                  <th className="py-2 pr-3">Chem Island #</th>
                  <th className="py-2 pr-3">Physics Island #</th>
                  <th className="py-2 pr-3">Z-Score</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {ranksSorted.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-white/55">
                      No rank sessions recorded yet. Click &ldquo;+ Log Subject Island Rank&rdquo; to track standings.
                    </td>
                  </tr>
                ) : (
                  ranksSorted.map((r) => (
                    <tr key={r.id} className="hover:bg-white/[0.04]">
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-white/65 tabular-nums whitespace-nowrap">
                        {r.dateStr}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-white">{r.examTitle}</td>
                      <td className="py-2.5 pr-3">
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 font-mono text-amber-200 font-bold">
                          #{r.overallIslandRank}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-white/80">#{r.districtRank}</td>
                      <td className="py-2.5 pr-3 font-mono text-emerald-300">
                        #{r.bioRank} ({r.bioPct}%)
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-indigo-300">
                        #{r.chemRank} ({r.chemPct}%)
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-sky-300">
                        #{r.physicsRank} ({r.physicsPct}%)
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-white">+{r.zScore.toFixed(2)}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStore((prev) => ({
                              ...prev,
                              ranks: (prev.ranks || []).filter((x) => x.id !== r.id),
                            }))
                          }
                          aria-label="Delete rank"
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-white/50 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* + Log Subject Island Rank Modal */}
        {logRankOpen && (
          <div
            className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLogRankOpen(false)}
          >
            <form
              onSubmit={handleSaveRank}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl bg-slate-950 border border-white/20 p-5 space-y-3 text-white shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold">Log Subject Island Rank</h3>
                <button type="button" onClick={() => setLogRankOpen(false)} className="text-white/60 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rTitle}
                  onChange={(e) => setRTitle(e.target.value)}
                  placeholder="Exam Series Title"
                  className="col-span-2 h-9 px-3 rounded-xl bg-white/8 border border-white/15 text-[12px]"
                  required
                />
                <input
                  type="date"
                  value={rDate}
                  onChange={(e) => setRDate(e.target.value)}
                  className="h-9 px-2 rounded-xl bg-white/8 border border-white/15 text-[11px] font-mono"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px] text-white/70">
                  Overall Island #
                  <input type="number" value={rOverall} onChange={(e) => setROverall(e.target.value)} className="w-full mt-1 h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-white/70">
                  District #
                  <input type="number" value={rDistrict} onChange={(e) => setRDistrict(e.target.value)} className="w-full mt-1 h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-white/70">
                  Z-Score
                  <input type="number" step="0.01" value={rZScore} onChange={(e) => setRZScore(e.target.value)} className="w-full mt-1 h-9 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-emerald-300">
                  Bio Island #
                  <input type="number" value={rBioRank} onChange={(e) => setRBioRank(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-emerald-300">
                  Bio Score %
                  <input type="number" value={rBioPct} onChange={(e) => setRBioPct(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-indigo-300">
                  Chem Island #
                  <input type="number" value={rChemRank} onChange={(e) => setRChemRank(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-indigo-300">
                  Chem Score %
                  <input type="number" value={rChemPct} onChange={(e) => setRChemPct(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-sky-300">
                  Physics Island #
                  <input type="number" value={rPhysRank} onChange={(e) => setRPhysRank(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
                <label className="text-[11px] text-sky-300">
                  Physics Score %
                  <input type="number" value={rPhysPct} onChange={(e) => setRPhysPct(e.target.value)} className="w-full mt-1 h-8 px-2.5 rounded-xl bg-white/8 border border-white/15 font-mono text-white" />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLogRankOpen(false)} className="px-4 h-9 rounded-xl bg-white/10 text-[12px]">
                  Cancel
                </button>
                <button type="submit" className="px-5 h-9 rounded-xl bg-amber-500 text-slate-950 text-[12px] font-bold">
                  Save Rank Record
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TAB: CHARTS (Weekly Subject & Time Allocation Analytics)
  // =========================================================================
  if (activeTab === 'charts') {
    const maxHours = Math.max(10, ...categoryHoursData.map((x) => x.hours));
    const totalMinutesAll = categoryHoursData.reduce((a, b) => a + b.minutes, 0);
    let runningDeg = 0;
    const conicStops = categoryHoursData.map((item) => {
      const span = totalMinutesAll > 0 ? (item.minutes / totalMinutesAll) * 360 : 0;
      const start = runningDeg;
      runningDeg += span;
      return `${item.cat.color} ${start}deg ${runningDeg}deg`;
    });

    return (
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
        {/* 5 KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: 'ACADEMIC WORK', val: `${chartsKpis.academicHrs} hrs/wk`, sub: 'Study + Tuition + MCQ Sprints', tone: 'text-emerald-300' },
            { label: 'SLOT ① WORK', val: `${chartsKpis.mcqHrs} hrs/wk`, sub: 'MCQ Speed & accuracy training', tone: 'text-purple-300' },
            { label: 'CLASSES / TUTES', val: `${chartsKpis.tutesHrs} hrs/wk`, sub: 'Theory & Revision lectures', tone: 'text-indigo-300' },
            { label: 'FREE BREAKS', val: `${chartsKpis.freeHrs} hrs/wk`, sub: 'White highlight recovery', tone: 'text-amber-300' },
            {
              label: 'COMPLETED SLOTS',
              val: `${chartsKpis.donePct}%`,
              sub: `${chartsKpis.doneCount} of ${chartsKpis.totalCount} slots checked`,
              tone: 'text-sky-300',
            },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-3.5">
              <div className="text-[10px] font-semibold tracking-wider text-white/55">{k.label}</div>
              <div className={`font-mono text-2xl font-extrabold mt-1 tabular-nums ${k.tone}`}>{k.val}</div>
              <div className="text-[10.5px] text-white/55 mt-0.5">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Interactive Visualization Card */}
        <div className="rounded-2xl bg-slate-950/32 backdrop-blur-xl border border-white/15 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[16px] font-extrabold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-300" />
                <span>Weekly Subject &amp; Time Allocation Analytics</span>
              </h2>
              <p className="text-[11px] text-white/55">
                Interactive 168-hour visual distribution based on your active schedule slots
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/12">
              {(
                [
                  { id: 'hours', label: 'Subject Hours', icon: <BarChart3 className="w-3.5 h-3.5" /> },
                  { id: 'donut', label: 'Donut Breakdown', icon: <PieChart className="w-3.5 h-3.5" /> },
                  { id: 'daily', label: 'Daily Study Load', icon: <TrendingUp className="w-3.5 h-3.5" /> },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartViewMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                    chartViewMode === m.id ? 'bg-indigo-500 text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {categoryHoursData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-[13px] text-white/60 border border-dashed border-white/15 rounded-xl">
              Add study slots in Grid or Day View to inspect weekly time allocation charts.
            </div>
          ) : chartViewMode === 'hours' ? (
            <div className="h-[250px] flex items-end gap-3 px-4 pt-6 pb-2 border border-white/10 rounded-xl bg-slate-950/35">
              {categoryHoursData.map((item) => {
                const heightPct = Math.max(4, Math.round((item.hours / maxHours) * 100));
                return (
                  <div key={item.cat.id} className="flex-1 min-w-[44px] h-full flex flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[11px] text-white/85 font-bold tabular-nums">{item.hours}h</span>
                    <div
                      className="w-full max-w-[96px] rounded-t-lg transition-all duration-500"
                      style={{ height: `${heightPct}%`, backgroundColor: item.cat.color }}
                    />
                    <span className="text-[10px] text-white/65 truncate max-w-full text-center">
                      {item.cat.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : chartViewMode === 'donut' ? (
            <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-8 border border-white/10 rounded-xl bg-slate-950/35">
              <div
                className="w-48 h-48 rounded-full flex items-center justify-center shadow-2xl"
                style={{
                  background: conicStops.length > 0 ? `conic-gradient(${conicStops.join(', ')})` : 'rgba(255,255,255,0.08)',
                }}
              >
                <div className="w-28 h-28 rounded-full bg-slate-950 border border-white/15 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-xl font-bold text-white tabular-nums">
                    {Math.round(totalMinutesAll / 60)}h
                  </span>
                  <span className="text-[10px] text-white/55">Total Weekly</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 max-w-md">
                {categoryHoursData.map((item) => (
                  <div key={item.cat.id} className="flex items-center gap-2 text-[12px]">
                    <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: item.cat.color }} />
                    <span className="text-white/85 truncate">{item.cat.label}:</span>
                    <span className="font-mono font-bold text-white">{item.hours}h</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[250px] flex items-end gap-4 px-6 pt-6 pb-3 border border-white/10 rounded-xl bg-slate-950/35">
              {dailyStudyLoad.map((d) => {
                const studyPct = Math.min(100, Math.round((d.studyHrs / 24) * 100));
                const restPct = Math.min(100 - studyPct, Math.round((d.restHrs / 24) * 100));
                return (
                  <div key={d.day} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[10.5px] text-emerald-300 font-bold">{d.studyHrs}h</span>
                    <div className="w-full max-w-[68px] h-[165px] rounded-xl bg-white/5 overflow-hidden flex flex-col justify-end border border-white/10">
                      <div style={{ height: `${restPct}%` }} className="w-full bg-slate-500/50" title={`Rest: ${d.restHrs}h`} />
                      <div style={{ height: `${studyPct}%` }} className="w-full bg-emerald-400" title={`Study: ${d.studyHrs}h`} />
                    </div>
                    <span className="text-[11px] font-semibold text-white/80">{d.day}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {categoryHoursData.map((item) => (
              <div key={item.cat.id} className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.cat.color }} />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white truncate">{item.cat.label}</div>
                  <div className="text-[10.5px] font-mono text-white/60">{item.hours} hrs</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB: POSTER (Timetable Grid PDF & High-Res Poster Exporter)
  // =========================================================================
  const isLightPoster = effectivePosterMode === 'white' || effectivePosterMode === 'sketch';
  return (
    <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll space-y-4 pr-1">
      {/* Exporter Toolbar */}
      <div className="rounded-2xl bg-slate-950/60 backdrop-blur-xl border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-bold text-white">
            Timetable Grid PDF &amp; High-Res Poster Exporter
          </h2>
          <p className="text-[11px] text-white/55">
            Export the current week&apos;s timetable grid as a print-ready sheet, high-res PNG, or clipboard summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Theme */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/12">
            {(
              [
                { id: 'active', label: 'Active Theme' },
                { id: 'white', label: 'Print White' },
                { id: 'indigo', label: 'Deep Indigo' },
                { id: 'sketch', label: 'Sketch' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPosterTheme(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  posterTheme === t.id ? 'bg-indigo-500 text-white' : 'text-white/70 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Orientation */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8 border border-white/12">
            {(
              [
                { id: 'landscape', label: 'Landscape A4' },
                { id: 'portrait', label: 'Portrait A4' },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setPosterOrientation(o.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  posterOrientation === o.id ? 'bg-sky-500 text-slate-950 font-bold' : 'text-white/70 hover:text-white'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          {/* Export Buttons */}
          <button
            type="button"
            onClick={handleDownloadPrintableHtmlPdf}
            className="h-8 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[11.5px] font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPosterPng}
            className="h-8 px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11.5px] font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-300" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-8 px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11.5px] font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Grid</span>
          </button>
          <button
            type="button"
            onClick={handleCopyPosterText}
            className="h-8 px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-[11.5px] font-semibold flex items-center gap-1.5"
          >
            {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
          </button>
        </div>
      </div>

      {/* Rendered Master 24x7 Poster */}
      <div
        className={`rounded-3xl border p-5 transition-colors ${
          isLightPoster
            ? `bg-white text-slate-900 border-slate-300 ${effectivePosterMode === 'sketch' ? 'font-mono border-2 border-dashed border-slate-800' : ''}`
            : effectivePosterMode === 'indigo'
            ? 'bg-indigo-950/90 text-white border-indigo-400/25'
            : 'bg-slate-950/80 text-white border-white/15'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-current/15 mb-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-xl bg-indigo-500 text-white font-mono text-xs font-extrabold">
              24/7
            </span>
            <div>
              <h3 className="font-display text-lg font-extrabold tracking-tight">
                MASTER 24×7 WEEKLY STUDY &amp; REVISION PLANNER
              </h3>
              <p className="text-[11px] opacity-70">
                Continuous 24-Hour Timetable Grid · {store.profile.goal || 'Biology · Chemistry · Physics · MCQ Sprints'}
              </p>
            </div>
          </div>
          <div className="text-right text-[11px] font-mono opacity-75">
            <div>{getTodayDateStr()}</div>
            <div>{scheduledSlots.length} Active Slots</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {DAYS_OF_WEEK.map((day) => {
            const slots = scheduledSlots
              .filter((t) => (t.dayOfWeek || 'Monday') === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            return (
              <div
                key={day}
                className={`rounded-2xl border p-2.5 space-y-2 ${
                  isLightPoster ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.03] border-white/12'
                }`}
              >
                <div className="text-center pb-1.5 border-b border-current/10">
                  <div className="text-[11.5px] font-extrabold uppercase tracking-wider">{day}</div>
                  <div className="text-[10px] opacity-60">{slots.length} Scheduled Slots</div>
                </div>
                <div className="space-y-1.5">
                  {slots.map((s) => {
                    const cat = getCategoryMeta(s.category);
                    const color = s.customColor || cat.color;
                    const useBlueGlass = Boolean(store.transparentSlotsMode) && !isLightPoster && !s.isFreeTime;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSlotToEdit(s)}
                        className={`w-full text-left rounded-xl border p-2 transition-transform hover:scale-[1.01] ${
                          s.isFreeTime
                            ? 'bg-white text-slate-950 border-slate-300 shadow-sm'
                            : useBlueGlass
                            ? 'backdrop-blur-md text-white'
                            : ''
                        }`}
                        style={
                          s.isFreeTime
                            ? undefined
                            : useBlueGlass
                            ? {
                                backgroundColor: BLUE_GLASS_SLOT_BG,
                                borderColor: BLUE_GLASS_SLOT_BORDER,
                              }
                            : {
                                backgroundColor: isLightPoster ? `${color}18` : `${color}22`,
                                borderColor: `${color}80`,
                              }
                        }
                      >
                        <div className="flex items-center justify-between text-[9px] font-mono opacity-75 tabular-nums">
                          <span>{formatTime12h(s.startTime)}</span>
                          <span>{formatTime12h(s.endTime)}</span>
                        </div>
                        <div className="text-[11px] font-bold leading-snug mt-0.5 line-clamp-2">{s.title}</div>
                        <div
                          className="text-[9px] font-bold uppercase tracking-wider mt-1"
                          style={{ color: s.isFreeTime ? '#475569' : useBlueGlass ? '#7dd3fc' : color }}
                        >
                          {cat.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
