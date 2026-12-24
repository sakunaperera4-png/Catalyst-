import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Binary,
  Calculator,
  CalendarClock,
  Coins,
  Delete,
  FlaskConical,
  HeartPulse,
  Sparkles,
} from 'lucide-react';
import { MacWindowControls } from './MacWindowHeader';

type CalcCategory = 'basic' | 'scientific' | 'finance' | 'units' | 'health';

interface CalculatorAppProps {
  isSplit?: boolean;
  isMaximized?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  onSnapLeft?: () => void;
  onSnapRight?: () => void;
  onShowToast: (msg: string) => void;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function factorial(n: number): number {
  if (n < 0 || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= Math.floor(n); i++) r *= i;
  return r;
}

function safeEvalMath(rawExpr: string, angleUnit: 'DEG' | 'RAD'): number {
  const factor = angleUnit === 'DEG' ? Math.PI / 180 : 1;
  const invFactor = angleUnit === 'DEG' ? 180 / Math.PI : 1;

  const normalized = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\^/g, '**')
    .replace(/π/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');

  const scope = {
    sin: (x: number) => Math.sin(x * factor),
    cos: (x: number) => Math.cos(x * factor),
    tan: (x: number) => Math.tan(x * factor),
    asin: (x: number) => Math.asin(x) * invFactor,
    acos: (x: number) => Math.acos(x) * invFactor,
    atan: (x: number) => Math.atan(x) * invFactor,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    ln: Math.log,
    log: Math.log10,
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    abs: Math.abs,
    exp: Math.exp,
    pow: Math.pow,
    fact: factorial,
  };

  // Validate allowed characters only
  if (/[^0-9a-zA-Z_+\-*/%().,\s]/.test(normalized)) {
    throw new Error('Unsupported symbol');
  }
  const fn = new Function(...Object.keys(scope), `"use strict"; return (${normalized});`);
  const res = fn(...Object.values(scope));
  if (typeof res !== 'number' || Number.isNaN(res)) {
    throw new Error('Invalid expression');
  }
  return res;
}

const UNIT_GROUPS: Record<
  string,
  { label: string; baseUnit: string; units: Record<string, number> }
> = {
  length: {
    label: 'Length',
    baseUnit: 'm',
    units: {
      mm: 0.001,
      cm: 0.01,
      m: 1,
      km: 1000,
      inch: 0.0254,
      ft: 0.3048,
      yd: 0.9144,
      mile: 1609.344,
    },
  },
  area: {
    label: 'Area / Sq Ft',
    baseUnit: 'm2',
    units: {
      'sq m': 1,
      'sq ft': 0.092903,
      'sq yd': 0.836127,
      acre: 4046.856,
      hectare: 10000,
      'sq km': 1e6,
    },
  },
  volume: {
    label: 'Volume',
    baseUnit: 'L',
    units: {
      mL: 0.001,
      L: 1,
      'fl oz (US)': 0.0295735,
      cup: 0.236588,
      'gal (US)': 3.78541,
      'm³': 1000,
    },
  },
  mass: {
    label: 'Weight / Mass',
    baseUnit: 'kg',
    units: {
      mg: 1e-6,
      g: 0.001,
      kg: 1,
      tonne: 1000,
      oz: 0.0283495,
      lb: 0.453592,
    },
  },
  speed: {
    label: 'Speed',
    baseUnit: 'm/s',
    units: {
      'm/s': 1,
      'km/h': 1 / 3.6,
      mph: 0.44704,
      knot: 0.514444,
    },
  },
  data: {
    label: 'Data Storage',
    baseUnit: 'MB',
    units: {
      Byte: 1 / (1024 * 1024),
      KB: 1 / 1024,
      MB: 1,
      GB: 1024,
      TB: 1024 * 1024,
    },
  },
};

const FX_TO_USD: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 84.5,
  JPY: 151.0,
  CAD: 1.4,
  AUD: 1.54,
  AED: 3.6725,
};

export const CalculatorApp: React.FC<CalculatorAppProps> = ({
  isSplit = false,
  isMaximized = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onSnapLeft,
  onSnapRight,
  onShowToast,
}) => {
  const [cat, setCat] = useState<CalcCategory>('basic');

  // 1. Basic & Scientific Keypad + Memory + Rounding
  const [expr, setExpr] = useState('0');
  const [resultText, setResultText] = useState('0');
  const [memory, setMemory] = useState(0);
  const [angleUnit, setAngleUnit] = useState<'DEG' | 'RAD'>('DEG');
  const [decimals, setDecimals] = useState<number>(4);
  const [history, setHistory] = useState<string[]>([]);

  // Percent / Ratio / Fraction helper states
  const [pctA, setPctA] = useState('120');
  const [pctB, setPctB] = useState('15');
  const [fracNum, setFracNum] = useState('24');
  const [fracDen, setFracDen] = useState('36');

  // 2. Scientific Algebra / Stats / Programmer
  const [quadA, setQuadA] = useState('1');
  const [quadB, setQuadB] = useState('-5');
  const [quadC, setQuadC] = useState('6');
  const [statsInput, setStatsInput] = useState('12, 15, 18, 18, 22, 27');
  const [nVal, setNVal] = useState('10');
  const [rVal, setRVal] = useState('3');
  const [progDec, setProgDec] = useState('255');

  // 3. Finance & Business
  const [loanPrincipal, setLoanPrincipal] = useState('250000');
  const [loanRate, setLoanRate] = useState('6.5');
  const [loanYears, setLoanYears] = useState('20');
  const [invPrincipal, setInvPrincipal] = useState('10000');
  const [invMonthly, setInvMonthly] = useState('300');
  const [invRate, setInvRate] = useState('8');
  const [invYears, setInvYears] = useState('15');
  const [costPrice, setCostPrice] = useState('60');
  const [sellPrice, setSellPrice] = useState('100');
  const [fixedCost, setFixedCost] = useState('5000');
  const [taxRate, setTaxRate] = useState('10');
  const [annualSalary, setAnnualSalary] = useState('78000');

  // 4. Units & Currency & Temp & Timezone
  const [unitGroup, setUnitGroup] = useState<string>('length');
  const [unitVal, setUnitVal] = useState('10');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('mile');
  const [tempVal, setTempVal] = useState('25');
  const [tempFrom, setTempFrom] = useState<'C' | 'F' | 'K'>('C');
  const [fxAmount, setFxAmount] = useState('100');
  const [fxFrom, setFxFrom] = useState('USD');
  const [fxTo, setFxTo] = useState('EUR');

  // 5. Health, Lifestyle & Date/Time
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [ageYrs, setAgeYrs] = useState('24');
  const [sex, setSex] = useState<'m' | 'f'>('m');
  const [activityFactor, setActivityFactor] = useState('1.55');
  const [birthDate, setBirthDate] = useState('2002-05-14');
  const [dateA, setDateA] = useState('2026-01-01');
  const [dateB, setDateB] = useState('2026-12-05');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('17:30');
  const [breakMin, setBreakMin] = useState('30');

  const evaluateCurrent = (target = expr) => {
    try {
      const val = safeEvalMath(target, angleUnit);
      const rounded = Number(val.toFixed(decimals));
      const formatted = Number.isInteger(rounded) ? String(rounded) : String(rounded);
      setResultText(formatted);
      setHistory((prev) => [`${target} = ${formatted}`, ...prev].slice(0, 8));
      return formatted;
    } catch {
      setResultText('Error');
      return null;
    }
  };

  const appendToken = (tok: string) => {
    setExpr((prev) => (prev === '0' && /[0-9.(]/.test(tok) ? tok : prev + tok));
  };

  // Derived computations
  const fracSimplified = useMemo(() => {
    const a = Number(fracNum) || 0;
    const b = Number(fracDen) || 1;
    if (b === 0) return 'Undefined';
    const d = gcd(a, b);
    return `${a / d} / ${b / d}`;
  }, [fracNum, fracDen]);

  const quadRoots = useMemo(() => {
    const a = Number(quadA);
    const b = Number(quadB);
    const c = Number(quadC);
    if (!a) return 'a must be non-zero';
    const disc = b * b - 4 * a * c;
    if (disc > 0) {
      const x1 = ((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4);
      const x2 = ((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4);
      return `x₁ = ${x1},  x₂ = ${x2}`;
    }
    if (disc === 0) return `x = ${(-b / (2 * a)).toFixed(4)}`;
    const real = (-b / (2 * a)).toFixed(3);
    const imag = (Math.sqrt(-disc) / (2 * a)).toFixed(3);
    return `x = ${real} ± ${imag}i`;
  }, [quadA, quadB, quadC]);

  const statsSummary = useMemo(() => {
    const nums = statsInput
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b);
    if (nums.length === 0) return null;
    const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
    const mid = Math.floor(nums.length / 2);
    const median = nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
    const counts = new Map<number, number>();
    nums.forEach((n) => counts.set(n, (counts.get(n) || 0) + 1));
    let maxCount = 0;
    let modeVal = nums[0];
    counts.forEach((c, k) => {
      if (c > maxCount) {
        maxCount = c;
        modeVal = k;
      }
    });
    const variance = nums.reduce((s, n) => s + (n - mean) ** 2, 0) / nums.length;
    return {
      count: nums.length,
      mean: mean.toFixed(3),
      median: median.toFixed(3),
      mode: maxCount > 1 ? String(modeVal) : 'None',
      stdDev: Math.sqrt(variance).toFixed(3),
    };
  }, [statsInput]);

  const combPerm = useMemo(() => {
    const n = Math.floor(Number(nVal) || 0);
    const r = Math.floor(Number(rVal) || 0);
    if (n < r || r < 0 || n > 170) return { nCr: '—', nPr: '—', factN: '—' };
    const npr = factorial(n) / factorial(n - r);
    const ncr = npr / factorial(r);
    return {
      nCr: Math.round(ncr).toLocaleString(),
      nPr: Math.round(npr).toLocaleString(),
      factN: factorial(n).toLocaleString(),
    };
  }, [nVal, rVal]);

  const loanCalc = useMemo(() => {
    const P = Math.max(0, Number(loanPrincipal) || 0);
    const r = Math.max(0, Number(loanRate) || 0) / 100 / 12;
    const n = Math.max(1, (Number(loanYears) || 1) * 12);
    const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const total = emi * n;
    return {
      emi: emi.toFixed(2),
      total: total.toFixed(2),
      interest: (total - P).toFixed(2),
    };
  }, [loanPrincipal, loanRate, loanYears]);

  const compoundCalc = useMemo(() => {
    const P = Math.max(0, Number(invPrincipal) || 0);
    const PMT = Math.max(0, Number(invMonthly) || 0);
    const annualR = Math.max(0, Number(invRate) || 0) / 100;
    const yrs = Math.max(1, Number(invYears) || 1);
    const monthlyR = annualR / 12;
    const months = yrs * 12;
    const fvLump = P * Math.pow(1 + monthlyR, months);
    const fvSeries = monthlyR === 0 ? PMT * months : PMT * ((Math.pow(1 + monthlyR, months) - 1) / monthlyR);
    const total = fvLump + fvSeries;
    const simple = P * (1 + annualR * yrs);
    const rule72 = annualR > 0 ? (72 / (annualR * 100)).toFixed(1) : '∞';
    return { total: total.toFixed(2), simple: simple.toFixed(2), rule72 };
  }, [invPrincipal, invMonthly, invRate, invYears]);

  const unitConverted = useMemo(() => {
    const grp = UNIT_GROUPS[unitGroup];
    if (!grp) return '0';
    const val = Number(unitVal) || 0;
    const f = grp.units[unitFrom] || 1;
    const t = grp.units[unitTo] || 1;
    return ((val * f) / t).toFixed(5).replace(/\.?0+$/, '');
  }, [unitGroup, unitVal, unitFrom, unitTo]);

  const tempConverted = useMemo(() => {
    const v = Number(tempVal) || 0;
    const c = tempFrom === 'C' ? v : tempFrom === 'F' ? ((v - 32) * 5) / 9 : v - 273.15;
    return {
      C: c.toFixed(2),
      F: ((c * 9) / 5 + 32).toFixed(2),
      K: (c + 273.15).toFixed(2),
    };
  }, [tempVal, tempFrom]);

  const healthMetrics = useMemo(() => {
    const w = Math.max(20, Number(weightKg) || 70);
    const h = Math.max(80, Number(heightCm) || 175);
    const a = Math.max(5, Number(ageYrs) || 24);
    const bmi = w / ((h / 100) ** 2);
    const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'm' ? 5 : -161);
    const tdee = bmr * (Number(activityFactor) || 1.55);
    const maxHr = 220 - a;
    return {
      bmi: bmi.toFixed(1),
      bmiLabel: bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese',
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      hrZone: `${Math.round(maxHr * 0.6)} - ${Math.round(maxHr * 0.85)} bpm`,
    };
  }, [weightKg, heightCm, ageYrs, sex, activityFactor]);

  const dateStats = useMemo(() => {
    const b = new Date(birthDate);
    const now = new Date();
    let age = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;

    const da = new Date(dateA).getTime();
    const db = new Date(dateB).getTime();
    const daysBetween = !Number.isNaN(da) && !Number.isNaN(db) ? Math.round(Math.abs(db - da) / 86400000) : 0;

    const [sh, sm] = workStart.split(':').map(Number);
    const [eh, em] = workEnd.split(':').map(Number);
    const totalMin = Math.max(0, eh * 60 + em - (sh * 60 + sm) - (Number(breakMin) || 0));
    return {
      age: Number.isNaN(age) ? 0 : age,
      daysBetween,
      hoursWorked: `${Math.floor(totalMin / 60)}h ${totalMin % 60}m`,
    };
  }, [birthDate, dateA, dateB, workStart, workEnd, breakMin]);

  const progParsed = useMemo(() => {
    const n = Math.max(0, Math.floor(Number(progDec) || 0));
    return {
      bin: n.toString(2),
      oct: n.toString(8),
      dec: n.toString(10),
      hex: n.toString(16).toUpperCase(),
    };
  }, [progDec]);

  return (
    <div
      className={`soundbeats-shell relative z-10 w-full ${
        isMaximized || isSplit ? 'max-w-none' : 'max-w-[1260px]'
      } h-full max-h-[840px] flex flex-col overflow-hidden text-white`}
    >
      {onClose && onMinimize && onToggleMaximize && (
        <MacWindowControls
          title="CATALYST GLASS CALCULATOR"
          subtitle="Basic · Scientific · Finance · Converters · Health"
          isMaximized={isMaximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onSnapLeft={onSnapLeft}
          onSnapRight={onSnapRight}
        />
      )}

      {/* Top Category Switcher */}
      <div className="px-4 py-2.5 border-b border-white/12 bg-white/[0.04] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'basic', label: 'Basic & Everyday', icon: <Calculator className="w-3.5 h-3.5" /> },
              { id: 'scientific', label: 'Scientific & Stats', icon: <FlaskConical className="w-3.5 h-3.5" /> },
              { id: 'finance', label: 'Finance & Business', icon: <Coins className="w-3.5 h-3.5" /> },
              { id: 'units', label: 'Units & Currency', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
              { id: 'health', label: 'Health & Date/Time', icon: <HeartPulse className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCat(t.id)}
              className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-colors ${
                cat === t.id
                  ? 'bg-emerald-400 text-emerald-950 shadow'
                  : 'bg-white/8 hover:bg-white/15 text-white/80'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(resultText);
            onShowToast(`Copied ${resultText}`);
          }}
          className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-mono text-emerald-200 flex items-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          <span>ANS: {resultText}</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto soundbeats-scroll p-4 sm:p-5">
        {/* CATEGORY 1: BASIC & EVERYDAY MATH */}
        {cat === 'basic' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
            {/* Glass Keypad */}
            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-3">
              <div className="rounded-2xl bg-slate-950/55 border border-white/15 p-3.5 text-right space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-white/55">
                  <span>MEM: {memory}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
                      className="px-2 py-0.5 rounded bg-white/10 text-emerald-300"
                    >
                      {angleUnit}
                    </button>
                    <select
                      value={decimals}
                      onChange={(e) => setDecimals(Number(e.target.value))}
                      aria-label="Decimal rounding"
                      className="bg-white/10 rounded px-1.5 py-0.5 text-white outline-none"
                    >
                      <option value={2} className="bg-slate-900">2 dec</option>
                      <option value={4} className="bg-slate-900">4 dec</option>
                      <option value={8} className="bg-slate-900">8 dec</option>
                    </select>
                  </div>
                </div>
                <input
                  type="text"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && evaluateCurrent()}
                  aria-label="Calculator expression"
                  className="w-full bg-transparent text-right text-[14px] font-mono text-white/75 outline-none"
                />
                <div className="font-display text-3xl font-extrabold text-white tabular-nums truncate">
                  {resultText}
                </div>
              </div>

              {/* Memory & Roots Row */}
              <div className="grid grid-cols-6 gap-1.5 text-[11.5px] font-semibold">
                {[
                  { label: 'MC', fn: () => setMemory(0) },
                  { label: 'MR', fn: () => appendToken(String(memory)) },
                  { label: 'M+', fn: () => setMemory((m) => m + (Number(resultText) || 0)) },
                  { label: 'M-', fn: () => setMemory((m) => m - (Number(resultText) || 0)) },
                  { label: '√x', fn: () => appendToken('sqrt(') },
                  { label: '∛x', fn: () => appendToken('cbrt(') },
                ].map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={b.fn}
                    className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200"
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              {/* Main Pad */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'C', cls: 'bg-rose-500/25 text-rose-200', fn: () => { setExpr('0'); setResultText('0'); } },
                  { label: '(', cls: 'bg-white/10', fn: () => appendToken('(') },
                  { label: ')', cls: 'bg-white/10', fn: () => appendToken(')') },
                  { label: '÷', cls: 'bg-sky-400/25 text-sky-200', fn: () => appendToken('/') },
                  { label: '7', cls: 'bg-white/12', fn: () => appendToken('7') },
                  { label: '8', cls: 'bg-white/12', fn: () => appendToken('8') },
                  { label: '9', cls: 'bg-white/12', fn: () => appendToken('9') },
                  { label: '×', cls: 'bg-sky-400/25 text-sky-200', fn: () => appendToken('*') },
                  { label: '4', cls: 'bg-white/12', fn: () => appendToken('4') },
                  { label: '5', cls: 'bg-white/12', fn: () => appendToken('5') },
                  { label: '6', cls: 'bg-white/12', fn: () => appendToken('6') },
                  { label: '−', cls: 'bg-sky-400/25 text-sky-200', fn: () => appendToken('-') },
                  { label: '1', cls: 'bg-white/12', fn: () => appendToken('1') },
                  { label: '2', cls: 'bg-white/12', fn: () => appendToken('2') },
                  { label: '3', cls: 'bg-white/12', fn: () => appendToken('3') },
                  { label: '+', cls: 'bg-sky-400/25 text-sky-200', fn: () => appendToken('+') },
                  { label: '+/-', cls: 'bg-white/10', fn: () => setExpr((e) => (e.startsWith('-') ? e.slice(1) : `-${e}`)) },
                  { label: '0', cls: 'bg-white/12', fn: () => appendToken('0') },
                  { label: '.', cls: 'bg-white/12', fn: () => appendToken('.') },
                  { label: '=', cls: 'bg-emerald-400 text-emerald-950 font-extrabold', fn: () => evaluateCurrent() },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={btn.fn}
                    className={`h-11 rounded-xl text-[15px] font-bold hover:brightness-110 active:scale-95 transition-all ${btn.cls}`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => appendToken('^')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[12px] font-mono"
                >
                  x^y
                </button>
                <button
                  type="button"
                  onClick={() => setExpr((e) => (e.length > 1 ? e.slice(0, -1) : '0'))}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[12px] flex items-center gap-1"
                >
                  <Delete className="w-3.5 h-3.5" />
                  <span>Backspace</span>
                </button>
              </div>
            </div>

            {/* Percentages, Ratios, Fractions & History */}
            <div className="space-y-3.5">
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
                <div className="text-[13px] font-bold text-emerald-200">Percentages &amp; Ratios</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-white/65">
                    Amount / Value
                    <input
                      type="number"
                      value={pctA}
                      onChange={(e) => setPctA(e.target.value)}
                      className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-[13px]"
                    />
                  </label>
                  <label className="text-[11px] text-white/65">
                    Rate % / Value B
                    <input
                      type="number"
                      value={pctB}
                      onChange={(e) => setPctB(e.target.value)}
                      className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-[13px]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11.5px] pt-1">
                  <div className="rounded-xl bg-white/8 p-2">
                    <div className="text-white/55">{pctB}% Discount</div>
                    <div className="font-bold text-emerald-300">
                      {((Number(pctA) || 0) * (1 - (Number(pctB) || 0) / 100)).toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/8 p-2">
                    <div className="text-white/55">+ {pctB}% Tip / Markup</div>
                    <div className="font-bold text-sky-300">
                      {((Number(pctA) || 0) * (1 + (Number(pctB) || 0) / 100)).toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/8 p-2">
                    <div className="text-white/55">% Change A → B</div>
                    <div className="font-bold">
                      {Number(pctA) ? ((((Number(pctB) || 0) - Number(pctA)) / Number(pctA)) * 100).toFixed(2) : '0'}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/8 p-2">
                    <div className="text-white/55">Simplified Ratio</div>
                    <div className="font-bold">
                      {(() => {
                        const a = Number(pctA) || 0;
                        const b = Number(pctB) || 0;
                        const d = gcd(a, b);
                        return `${Math.round(a / d)} : ${Math.round(b / d)}`;
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2">
                <div className="text-[13px] font-bold text-emerald-200">Fraction Simplifier</div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={fracNum}
                    onChange={(e) => setFracNum(e.target.value)}
                    className="w-24 h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-center"
                  />
                  <span>/</span>
                  <input
                    type="number"
                    value={fracDen}
                    onChange={(e) => setFracDen(e.target.value)}
                    className="w-24 h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-center"
                  />
                  <span className="ml-auto font-display text-lg font-bold text-emerald-300">
                    = {fracSimplified}
                  </span>
                </div>
              </div>

              {history.length > 0 && (
                <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-3.5 space-y-1.5">
                  <div className="text-[11.5px] font-bold text-white/70">Recent Calculations</div>
                  {history.slice(0, 4).map((h, i) => (
                    <div key={i} className="text-[12px] font-mono text-white/80 truncate">
                      {h}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CATEGORY 2: SCIENTIFIC, ALGEBRA, STATS & PROGRAMMER */}
        {cat === 'scientific' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Trig & Logarithms */}
            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-emerald-200">
                  Trigonometry, Logs &amp; Exponents ({angleUnit})
                </span>
                <button
                  type="button"
                  onClick={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
                  className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-mono"
                >
                  Switch to {angleUnit === 'DEG' ? 'RAD' : 'DEG'}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={expr}
                  onChange={(e) => setExpr(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && evaluateCurrent()}
                  className="flex-1 h-10 px-3 rounded-xl bg-slate-950/55 border border-white/15 font-mono text-[13px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => evaluateCurrent()}
                  className="px-4 h-10 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-[12.5px]"
                >
                  Eval = {resultText}
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-[11.5px] font-mono">
                {[
                  'sin(', 'cos(', 'tan(', 'asin(', 'acos(',
                  'atan(', 'sinh(', 'cosh(', 'tanh(', 'ln(',
                  'log(', 'exp(', '10^', 'π', 'e',
                  'sqrt(', 'cbrt(', 'fact(', '^2', '^3',
                ].map((fn) => (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => appendToken(fn)}
                    className="py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                  >
                    {fn}
                  </button>
                ))}
              </div>
            </div>

            {/* Quadratic & Combinatorics */}
            <div className="space-y-3.5">
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
                <div className="text-[13px] font-bold text-sky-200">
                  Quadratic Equation Solver (ax² + bx + c = 0)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" value={quadA} onChange={(e) => setQuadA(e.target.value)} placeholder="a" className="h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
                  <input type="number" value={quadB} onChange={(e) => setQuadB(e.target.value)} placeholder="b" className="h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
                  <input type="number" value={quadC} onChange={(e) => setQuadC(e.target.value)} placeholder="c" className="h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
                </div>
                <div className="rounded-xl bg-white/8 p-2.5 font-mono text-[13px] text-emerald-200">
                  {quadRoots}
                </div>
              </div>

              {/* Statistics */}
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2">
                <div className="text-[13px] font-bold text-emerald-200">
                  Statistics &amp; Probability (Mean, Median, Mode, Std Dev)
                </div>
                <input
                  type="text"
                  value={statsInput}
                  onChange={(e) => setStatsInput(e.target.value)}
                  placeholder="Comma-separated numbers..."
                  className="w-full h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-[12.5px] font-mono"
                />
                {statsSummary && (
                  <div className="grid grid-cols-4 gap-2 text-[11.5px] pt-1">
                    <div className="rounded-xl bg-white/8 p-2"><div className="text-white/55">Mean</div><div className="font-bold">{statsSummary.mean}</div></div>
                    <div className="rounded-xl bg-white/8 p-2"><div className="text-white/55">Median</div><div className="font-bold">{statsSummary.median}</div></div>
                    <div className="rounded-xl bg-white/8 p-2"><div className="text-white/55">Mode</div><div className="font-bold">{statsSummary.mode}</div></div>
                    <div className="rounded-xl bg-white/8 p-2"><div className="text-white/55">Std Dev</div><div className="font-bold">{statsSummary.stdDev}</div></div>
                  </div>
                )}
                <div className="grid grid-cols-5 gap-2 pt-1 items-center text-[11.5px]">
                  <input type="number" value={nVal} onChange={(e) => setNVal(e.target.value)} className="h-8 px-2 rounded-lg bg-white/10 text-center" />
                  <input type="number" value={rVal} onChange={(e) => setRVal(e.target.value)} className="h-8 px-2 rounded-lg bg-white/10 text-center" />
                  <div className="rounded-lg bg-white/8 px-2 py-1">nCr: <b>{combPerm.nCr}</b></div>
                  <div className="rounded-lg bg-white/8 px-2 py-1">nPr: <b>{combPerm.nPr}</b></div>
                  <div className="rounded-lg bg-white/8 px-2 py-1 truncate">n!: <b>{combPerm.factN}</b></div>
                </div>
              </div>

              {/* Programmer Base Converter */}
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-purple-200 flex items-center gap-1.5">
                    <Binary className="w-4 h-4" />
                    <span>Programmer Base Converter</span>
                  </span>
                  <input
                    type="number"
                    value={progDec}
                    onChange={(e) => setProgDec(e.target.value)}
                    className="w-28 h-8 px-2.5 rounded-lg bg-white/10 border border-white/15 font-mono text-right"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px] font-mono">
                  <div className="rounded-lg bg-white/8 p-2"><span className="text-white/50">BIN</span><div className="font-bold truncate">{progParsed.bin}</div></div>
                  <div className="rounded-lg bg-white/8 p-2"><span className="text-white/50">OCT</span><div className="font-bold">{progParsed.oct}</div></div>
                  <div className="rounded-lg bg-white/8 p-2"><span className="text-white/50">DEC</span><div className="font-bold">{progParsed.dec}</div></div>
                  <div className="rounded-lg bg-white/8 p-2"><span className="text-white/50">HEX</span><div className="font-bold text-emerald-300">{progParsed.hex}</div></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORY 3: FINANCE & BUSINESS */}
        {cat === 'finance' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
              <div className="text-[13.5px] font-bold text-emerald-200">Loan &amp; Mortgage EMI</div>
              <label className="block text-[11px] text-white/65">Principal ($)
                <input type="number" value={loanPrincipal} onChange={(e) => setLoanPrincipal(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-white/65">APR (%)
                  <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
                <label className="text-[11px] text-white/65">Years
                  <input type="number" value={loanYears} onChange={(e) => setLoanYears(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
              </div>
              <div className="rounded-xl bg-white/10 p-3 space-y-1 text-[12px]">
                <div className="flex justify-between"><span>Monthly EMI:</span><b className="text-emerald-300">${loanCalc.emi}</b></div>
                <div className="flex justify-between"><span>Total Interest:</span><b>${loanCalc.interest}</b></div>
                <div className="flex justify-between"><span>Total Paid:</span><b>${loanCalc.total}</b></div>
              </div>
            </div>

            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
              <div className="text-[13.5px] font-bold text-sky-200">Compound Interest &amp; Retirement</div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-white/65">Start ($)
                  <input type="number" value={invPrincipal} onChange={(e) => setInvPrincipal(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
                <label className="text-[11px] text-white/65">Monthly Add ($)
                  <input type="number" value={invMonthly} onChange={(e) => setInvMonthly(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
                <label className="text-[11px] text-white/65">Return %
                  <input type="number" step="0.1" value={invRate} onChange={(e) => setInvRate(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
                <label className="text-[11px] text-white/65">Years
                  <input type="number" value={invYears} onChange={(e) => setInvYears(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15 text-white" />
                </label>
              </div>
              <div className="rounded-xl bg-white/10 p-3 space-y-1 text-[12px]">
                <div className="flex justify-between"><span>Compound Total:</span><b className="text-emerald-300">${compoundCalc.total}</b></div>
                <div className="flex justify-between"><span>Simple Interest Total:</span><b>${compoundCalc.simple}</b></div>
                <div className="flex justify-between"><span>Rule of 72 (Doubles in):</span><b>{compoundCalc.rule72} yrs</b></div>
              </div>
            </div>

            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
              <div className="text-[13.5px] font-bold text-amber-200">Margin, Tax, Break-Even &amp; Pay</div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-white/65">Cost ($)
                  <input type="number" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Sell Price ($)
                  <input type="number" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Fixed Cost ($)
                  <input type="number" value={fixedCost} onChange={(e) => setFixedCost(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">VAT / Tax (%)
                  <input type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
              </div>
              <label className="block text-[11px] text-white/65">Annual Salary ($)
                <input type="number" value={annualSalary} onChange={(e) => setAnnualSalary(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
              </label>
              <div className="rounded-xl bg-white/10 p-3 space-y-1 text-[11.5px]">
                <div className="flex justify-between">
                  <span>Profit Margin / Markup:</span>
                  <b>
                    {Number(sellPrice) ? (((Number(sellPrice) - Number(costPrice)) / Number(sellPrice)) * 100).toFixed(1) : '0'}% /{' '}
                    {Number(costPrice) ? (((Number(sellPrice) - Number(costPrice)) / Number(costPrice)) * 100).toFixed(1) : '0'}%
                  </b>
                </div>
                <div className="flex justify-between">
                  <span>Break-Even Units:</span>
                  <b>
                    {Number(sellPrice) > Number(costPrice)
                      ? Math.ceil(Number(fixedCost) / (Number(sellPrice) - Number(costPrice)))
                      : 'N/A'}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span>Price + {taxRate}% Tax:</span>
                  <b>${(Number(sellPrice) * (1 + Number(taxRate) / 100)).toFixed(2)}</b>
                </div>
                <div className="flex justify-between">
                  <span>Hourly (40h/wk):</span>
                  <b className="text-emerald-300">${((Number(annualSalary) || 0) / 2080).toFixed(2)}/hr</b>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORY 4: UNIT, TEMPERATURE & CURRENCY CONVERTERS */}
        {cat === 'units' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-3">
              <div className="text-[13.5px] font-bold text-emerald-200">
                Length, Area, Volume, Mass, Speed &amp; Storage
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(UNIT_GROUPS).map(([k, grp]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      const keys = Object.keys(grp.units);
                      setUnitGroup(k);
                      setUnitFrom(keys[0]);
                      setUnitTo(keys[1] || keys[0]);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      unitGroup === k ? 'bg-emerald-400 text-emerald-950' : 'bg-white/10 text-white/75'
                    }`}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={unitVal}
                  onChange={(e) => setUnitVal(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 font-mono"
                />
                <select
                  value={unitFrom}
                  onChange={(e) => setUnitFrom(e.target.value)}
                  className="h-10 px-2.5 rounded-xl bg-slate-900 border border-white/15"
                >
                  {Object.keys(UNIT_GROUPS[unitGroup].units).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
                <select
                  value={unitTo}
                  onChange={(e) => setUnitTo(e.target.value)}
                  className="h-10 px-2.5 rounded-xl bg-slate-900 border border-white/15"
                >
                  {Object.keys(UNIT_GROUPS[unitGroup].units).map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div className="rounded-xl bg-white/10 p-3 font-display text-xl font-bold text-emerald-300">
                {unitVal} {unitFrom} = {unitConverted} {unitTo}
              </div>
            </div>

            <div className="space-y-3.5">
              {/* Temperature */}
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
                <div className="text-[13px] font-bold text-sky-200">Temperature (°C · °F · K)</div>
                <div className="flex items-center gap-2">
                  <input type="number" value={tempVal} onChange={(e) => setTempVal(e.target.value)} className="w-28 h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
                  <select value={tempFrom} onChange={(e) => setTempFrom(e.target.value as 'C' | 'F' | 'K')} className="h-9 px-2.5 rounded-xl bg-slate-900 border border-white/15">
                    <option value="C">°C Celsius</option>
                    <option value="F">°F Fahrenheit</option>
                    <option value="K">K Kelvin</option>
                  </select>
                  <div className="ml-auto text-[12px] font-mono text-white/90">
                    {tempConverted.C}°C · {tempConverted.F}°F · {tempConverted.K}K
                  </div>
                </div>
              </div>

              {/* Currency & World Time */}
              <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-2.5">
                <div className="text-[13px] font-bold text-amber-200">Currency Converter</div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} className="h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
                  <select value={fxFrom} onChange={(e) => setFxFrom(e.target.value)} className="h-9 px-2 rounded-xl bg-slate-900 border border-white/15">
                    {Object.keys(FX_TO_USD).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={fxTo} onChange={(e) => setFxTo(e.target.value)} className="h-9 px-2 rounded-xl bg-slate-900 border border-white/15">
                    {Object.keys(FX_TO_USD).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="rounded-xl bg-white/10 p-2.5 font-display text-base font-bold text-emerald-300">
                  {fxAmount} {fxFrom} ≈ {(((Number(fxAmount) || 0) / FX_TO_USD[fxFrom]) * FX_TO_USD[fxTo]).toFixed(2)} {fxTo}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CATEGORY 5: HEALTH, LIFESTYLE & DATE/TIME */}
        {cat === 'health' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-3">
              <div className="text-[13.5px] font-bold text-rose-200 flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4" />
                <span>BMI, BMR, Daily Calories &amp; Heart Rate</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="text-[11px] text-white/65">Weight (kg)
                  <input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Height (cm)
                  <input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Age
                  <input type="number" value={ageYrs} onChange={(e) => setAgeYrs(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Sex
                  <select value={sex} onChange={(e) => setSex(e.target.value as 'm' | 'f')} className="mt-1 w-full h-9 px-2 rounded-xl bg-slate-900 border border-white/15">
                    <option value="m">Male</option>
                    <option value="f">Female</option>
                  </select>
                </label>
              </div>
              <label className="block text-[11px] text-white/65">Activity Level
                <select value={activityFactor} onChange={(e) => setActivityFactor(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-slate-900 border border-white/15">
                  <option value="1.2">Sedentary (1.2x)</option>
                  <option value="1.375">Light Exercise (1.375x)</option>
                  <option value="1.55">Moderate (1.55x)</option>
                  <option value="1.725">Active (1.725x)</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-white/60 text-[11px]">BMI</div>
                  <div className="text-lg font-bold text-emerald-300">{healthMetrics.bmi} ({healthMetrics.bmiLabel})</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-white/60 text-[11px]">Target Heart Rate</div>
                  <div className="text-lg font-bold text-rose-300">{healthMetrics.hrZone}</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-white/60 text-[11px]">BMR (Resting)</div>
                  <div className="text-base font-bold">{healthMetrics.bmr} kcal/day</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <div className="text-white/60 text-[11px]">Daily Calories (TDEE)</div>
                  <div className="text-base font-bold text-sky-300">{healthMetrics.tdee} kcal/day</div>
                </div>
              </div>
            </div>

            <div className="rounded-[22px] bg-white/[0.06] border border-white/15 p-4 space-y-3">
              <div className="text-[13.5px] font-bold text-emerald-200 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4" />
                <span>Age, Days Between Dates &amp; Hours Worked</span>
              </div>
              <label className="block text-[11px] text-white/65">Birth Date
                <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="mt-1 w-full h-9 px-2.5 rounded-xl bg-white/10 border border-white/15" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-white/65">From Date
                  <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">To Date
                  <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px] text-white/65">Start
                  <input type="time" value={workStart} onChange={(e) => setWorkStart(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">End
                  <input type="time" value={workEnd} onChange={(e) => setWorkEnd(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
                <label className="text-[11px] text-white/65">Break (min)
                  <input type="number" value={breakMin} onChange={(e) => setBreakMin(e.target.value)} className="mt-1 w-full h-9 px-2 rounded-xl bg-white/10 border border-white/15" />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[12px]">
                <div className="rounded-xl bg-white/10 p-2.5"><div className="text-white/55 text-[10.5px]">Exact Age</div><b>{dateStats.age} yrs</b></div>
                <div className="rounded-xl bg-white/10 p-2.5"><div className="text-white/55 text-[10.5px]">Days Span</div><b>{dateStats.daysBetween} days</b></div>
                <div className="rounded-xl bg-white/10 p-2.5"><div className="text-white/55 text-[10.5px]">Hours Worked</div><b className="text-emerald-300">{dateStats.hoursWorked}</b></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
