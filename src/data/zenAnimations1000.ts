export type ProceduralEngineId =
  | 'lotus-mandala'
  | 'golden-spiral'
  | 'sakura-vortex'
  | 'aurora-ribbons'
  | 'starfield-warp'
  | 'hex-lattice'
  | 'ocean-sine'
  | 'firefly-swarm'
  | 'orbit-planets'
  | 'koi-ripples'
  | 'kaleidoscope'
  | 'lightning-web'
  | 'lantern-ascent'
  | 'spiro-rose'
  | 'breath-orb'
  | 'crystal-rain'
  | 'solar-corona'
  | 'lissajous'
  | 'bamboo-wind'
  | 'quantum-waves';

export interface ProceduralPalette {
  id: string;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
  isGolden?: boolean;
}

export interface Zen1000AnimationDef {
  id: string; // e.g. 'z1000-0001' .. 'z1000-1000'
  index: number; // 1..1000
  name: string;
  engine: ProceduralEngineId;
  engineLabel: string;
  palette: ProceduralPalette;
  variant: number; // 0..4
  arms: number;
  speed: number;
  phaseOffset: number;
  mood: string;
}

export const PROCEDURAL_ENGINES: Array<{ id: ProceduralEngineId; label: string; mood: string }> = [
  { id: 'lotus-mandala', label: 'Lotus Mandala', mood: 'Sacred Bloom' },
  { id: 'golden-spiral', label: 'Golden Spiral', mood: 'Fibonacci Flow' },
  { id: 'sakura-vortex', label: 'Sakura Vortex', mood: 'Kyoto Drift' },
  { id: 'aurora-ribbons', label: 'Aurora Ribbons', mood: 'Northern Light' },
  { id: 'starfield-warp', label: 'Starfield Warp', mood: 'Cosmic Focus' },
  { id: 'hex-lattice', label: 'Hex Lattice', mood: 'Crystal Calm' },
  { id: 'ocean-sine', label: 'Ocean Sine', mood: 'Tidal Rhythm' },
  { id: 'firefly-swarm', label: 'Firefly Swarm', mood: 'Warm Night' },
  { id: 'orbit-planets', label: 'Orbit Planets', mood: 'Celestial Sync' },
  { id: 'koi-ripples', label: 'Koi Ripples', mood: 'Pond Serenity' },
  { id: 'kaleidoscope', label: 'Kaleidoscope', mood: 'Prism Trance' },
  { id: 'lightning-web', label: 'Neural Arcs', mood: 'Energy Pulse' },
  { id: 'lantern-ascent', label: 'Lantern Ascent', mood: 'Golden Glow' },
  { id: 'spiro-rose', label: 'Spirograph Rose', mood: 'Math Harmony' },
  { id: 'breath-orb', label: 'Breath Orb', mood: 'Deep Prana' },
  { id: 'crystal-rain', label: 'Crystal Rain', mood: 'Mist Shimmer' },
  { id: 'solar-corona', label: 'Solar Corona', mood: 'Radiant Peak' },
  { id: 'lissajous', label: 'Lissajous Knot', mood: 'Wave Balance' },
  { id: 'bamboo-wind', label: 'Bamboo Wind', mood: 'Garden Still' },
  { id: 'quantum-waves', label: 'Quantum Field', mood: 'Wave Interference' },
];

export const PROCEDURAL_PALETTES: ProceduralPalette[] = [
  { id: 'gold', label: 'Golden Sovereign', primary: '#facc15', secondary: '#fef08a', accent: '#f59e0b', isGolden: true },
  { id: 'amber-gold', label: 'Liquid Gold', primary: '#fbbf24', secondary: '#fde68a', accent: '#d97706', isGolden: true },
  { id: 'emerald', label: 'Emerald Zen', primary: '#34d399', secondary: '#a7f3d0', accent: '#10b981' },
  { id: 'sakura', label: 'Kyoto Sakura', primary: '#f472b6', secondary: '#fbcfe8', accent: '#fb7185' },
  { id: 'sapphire', label: 'Ocean Sapphire', primary: '#38bdf8', secondary: '#bae6fd', accent: '#0284c7' },
  { id: 'amethyst', label: 'Imperial Amethyst', primary: '#a78bfa', secondary: '#ddd6fe', accent: '#7c3aed' },
  { id: 'rose-dawn', label: 'Rose Dawn', primary: '#fb7185', secondary: '#fed7aa', accent: '#f43f5e' },
  { id: 'jade', label: 'Jade Mist', primary: '#2dd4bf', secondary: '#99f6e4', accent: '#0d9488' },
  { id: 'silver', label: 'Obsidian Silver', primary: '#e2e8f0', secondary: '#f8fafc', accent: '#94a3b8' },
  { id: 'aurora', label: 'Aurora Prism', primary: '#34d399', secondary: '#38bdf8', accent: '#e879f9' },
];

const VARIANT_LABELS = ['Still', 'Soft', 'Harmonic', 'Radiant', 'Hyper'];

/**
 * Generates 1,000 real, distinct, mathematically driven Zen animations:
 * 20 Engines × 10 Palettes × 5 Geometries/Tempos = 1,000 unique working animations.
 */
export const ZEN_1000_ANIMATIONS: Zen1000AnimationDef[] = (() => {
  const list: Zen1000AnimationDef[] = [];
  let counter = 1;
  for (let ei = 0; ei < PROCEDURAL_ENGINES.length; ei++) {
    const eng = PROCEDURAL_ENGINES[ei];
    for (let pi = 0; pi < PROCEDURAL_PALETTES.length; pi++) {
      const pal = PROCEDURAL_PALETTES[pi];
      for (let v = 0; v < 5; v++) {
        const id = `z1000-${String(counter).padStart(4, '0')}`;
        list.push({
          id,
          index: counter,
          name: `${VARIANT_LABELS[v]} ${eng.label} · ${pal.label.split(' ')[0]}`,
          engine: eng.id,
          engineLabel: eng.label,
          palette: pal,
          variant: v,
          arms: 3 + ((ei + v * 2) % 9),
          speed: 0.45 + v * 0.24 + (pi % 3) * 0.08,
          phaseOffset: (counter * 0.37) % (Math.PI * 2),
          mood: `${eng.mood} · #${counter}`,
        });
        counter += 1;
      }
    }
  }
  return list;
})();

const BY_ID_MAP = new Map<string, Zen1000AnimationDef>(
  ZEN_1000_ANIMATIONS.map((a) => [a.id, a])
);

export function getZen1000AnimationById(id: string): Zen1000AnimationDef | undefined {
  return BY_ID_MAP.get(id);
}

/**
 * Real-time GPU-friendly Canvas 2D renderer for every one of the 1,000 procedural animations.
 */
export function drawProceduralZenAnimation(
  ctx: CanvasRenderingContext2D,
  def: Zen1000AnimationDef,
  timeSec: number,
  w: number,
  h: number
): void {
  const cx = w / 2;
  const cy = h / 2;
  const rMax = Math.min(w, h) * 0.45;
  const t = timeSec * def.speed + def.phaseOffset;
  const { primary, secondary, accent } = def.palette;
  const arms = def.arms;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(cx, cy);

  switch (def.engine) {
    case 'lotus-mandala': {
      const layers = 2 + (def.variant % 2);
      for (let l = 0; l < layers; l++) {
        ctx.save();
        ctx.rotate(t * (l % 2 === 0 ? 0.32 : -0.24));
        const count = arms + l * 2;
        const rad = rMax * (0.48 + l * 0.22);
        for (let i = 0; i < count; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / count);
          ctx.beginPath();
          ctx.ellipse(0, -rad * 0.56, rad * 0.16, rad * 0.42, 0, 0, Math.PI * 2);
          ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
          ctx.globalAlpha = 0.72 - l * 0.15;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      break;
    }

    case 'golden-spiral': {
      ctx.beginPath();
      const dots = 42 + def.variant * 8;
      for (let i = 0; i < dots; i++) {
        const ang = i * 2.399963 + t * 0.45;
        const rad = Math.sqrt(i / dots) * rMax;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad;
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.25);
        ctx.fillStyle = i % 3 === 0 ? secondary : i % 2 === 0 ? primary : accent;
        ctx.globalAlpha = 0.35 + pulse * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, 1.4 + pulse * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'sakura-vortex': {
      const petals = 18 + def.variant * 4;
      for (let i = 0; i < petals; i++) {
        const progress = ((t * 0.16 + i / petals) % 1);
        const ang = progress * Math.PI * 4 + (i * Math.PI * 2) / petals;
        const rad = (1 - progress) * rMax * 1.02;
        ctx.save();
        ctx.translate(Math.cos(ang) * rad, Math.sin(ang) * rad);
        ctx.rotate(ang + t);
        ctx.fillStyle = i % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.85;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'aurora-ribbons': {
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const yOff = (k - 1) * (rMax * 0.28);
        for (let x = -rMax; x <= rMax; x += 6) {
          const y =
            yOff +
            Math.sin((x / rMax) * (2.2 + def.variant * 0.4) + t + k * 1.3) * (rMax * 0.22);
          if (x === -rMax) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = k === 0 ? primary : k === 1 ? secondary : accent;
        ctx.lineWidth = 3.2 - k * 0.6;
        ctx.globalAlpha = 0.68;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      break;
    }

    case 'starfield-warp': {
      const stars = 28 + def.variant * 6;
      for (let i = 0; i < stars; i++) {
        const ang = (i * 1.91 + def.phaseOffset) % (Math.PI * 2);
        const z = ((t * 0.4 + i / stars) % 1);
        const r1 = z * rMax * 0.96;
        const r2 = Math.min(rMax, r1 + 4 + z * 14);
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.strokeStyle = i % 3 === 0 ? secondary : primary;
        ctx.globalAlpha = z * 0.9;
        ctx.lineWidth = 0.8 + z * 1.8;
        ctx.stroke();
      }
      break;
    }

    case 'hex-lattice': {
      for (let ring = 1; ring <= 3; ring++) {
        ctx.save();
        ctx.rotate(t * (ring % 2 === 0 ? 0.25 : -0.2));
        const rad = (rMax * ring) / 3.1;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const ang = (i * Math.PI) / 3;
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = ring === 1 ? secondary : ring === 2 ? primary : accent;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'ocean-sine': {
      for (let wIdx = 0; wIdx < 4; wIdx++) {
        ctx.beginPath();
        const rad = rMax * (0.45 + wIdx * 0.14);
        for (let i = 0; i <= 64; i++) {
          const ang = (i / 64) * Math.PI * 2;
          const mod = Math.sin(ang * arms + t * (1.2 + wIdx * 0.25)) * 6;
          const x = Math.cos(ang) * (rad + mod);
          const y = Math.sin(ang) * (rad + mod);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wIdx % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = 0.7 - wIdx * 0.12;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      break;
    }

    case 'firefly-swarm': {
      const count = 16 + def.variant * 4;
      for (let i = 0; i < count; i++) {
        const ax = Math.sin(t * (0.6 + (i % 5) * 0.13) + i * 2.1) * rMax * 0.78;
        const ay = Math.cos(t * (0.5 + (i % 4) * 0.17) + i * 1.4) * rMax * 0.78;
        const blink = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = i % 2 === 0 ? secondary : primary;
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(ax, ay, 1.8 + blink * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'orbit-planets': {
      const rings = 3 + (def.variant % 2);
      for (let i = 1; i <= rings; i++) {
        const rad = (rMax * i) / (rings + 0.2);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.strokeStyle = secondary;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1;
        ctx.stroke();
        const ang = t * (0.9 / i) + i * 1.7;
        ctx.fillStyle = i % 2 === 0 ? accent : primary;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 3.2 + (rings - i) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'koi-ripples': {
      const n = 4 + (def.variant % 3);
      for (let i = 0; i < n; i++) {
        const p = (t * 0.28 + i / n) % 1;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + p * rMax, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.lineWidth = 2.2 - p * 1.2;
        ctx.stroke();
      }
      break;
    }

    case 'kaleidoscope': {
      ctx.rotate(t * 0.25);
      for (let i = 0; i < arms; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / arms);
        ctx.beginPath();
        const swing = Math.sin(t * 1.4) * rMax * 0.25;
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(swing, -rMax * 0.55, 0, -rMax * 0.9);
        ctx.quadraticCurveTo(-swing, -rMax * 0.55, 0, 0);
        ctx.strokeStyle = i % 2 === 0 ? primary : accent;
        ctx.fillStyle = secondary;
        ctx.globalAlpha = 0.22;
        ctx.fill();
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'lightning-web': {
      for (let i = 0; i < arms; i++) {
        const ang = (i * Math.PI * 2) / arms + t * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let s = 1; s <= 4; s++) {
          const rad = (rMax * s) / 4.2;
          const jitter = Math.sin(t * 6 + i * 3 + s * 4) * 7;
          ctx.lineTo(
            Math.cos(ang) * rad + Math.cos(ang + Math.PI / 2) * jitter,
            Math.sin(ang) * rad + Math.sin(ang + Math.PI / 2) * jitter
          );
        }
        ctx.strokeStyle = i % 2 === 0 ? secondary : primary;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      break;
    }

    case 'lantern-ascent': {
      const count = 12 + def.variant * 2;
      for (let i = 0; i < count; i++) {
        const p = (t * 0.22 + i / count) % 1;
        const x = Math.sin(p * Math.PI * 3 + i * 1.7) * rMax * 0.68;
        const y = rMax * 0.85 - p * rMax * 1.7;
        ctx.fillStyle = i % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.roundRect(x - 3.5, y - 5, 7, 10, 3);
        ctx.fill();
      }
      break;
    }

    case 'spiro-rose': {
      ctx.beginPath();
      const k = 2 + (def.variant % 5);
      for (let i = 0; i <= 120; i++) {
        const ang = (i / 120) * Math.PI * 2;
        const rad = Math.cos(k * ang + t * 0.6) * rMax * 0.86;
        const x = Math.cos(ang + t * 0.15) * rad;
        const y = Math.sin(ang + t * 0.15) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = primary;
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      break;
    }

    case 'breath-orb': {
      const pulse = 0.52 + 0.38 * Math.sin(t * 0.95);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rMax * pulse);
      g.addColorStop(0, secondary);
      g.addColorStop(0.55, primary);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, rMax * pulse, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crystal-rain': {
      const drops = 18 + def.variant * 3;
      for (let i = 0; i < drops; i++) {
        const x = ((i / drops) * 2 - 1) * rMax * 0.82;
        const p = (t * 0.5 + (i * 0.37) % 1) % 1;
        const y = -rMax * 0.9 + p * rMax * 1.8;
        ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.82;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 10);
        ctx.stroke();
      }
      break;
    }

    case 'solar-corona': {
      const rays = arms + 6;
      ctx.rotate(t * 0.2);
      for (let i = 0; i < rays; i++) {
        const ang = (i * Math.PI * 2) / rays;
        const len = rMax * (0.62 + 0.28 * Math.sin(t * 2.5 + i * 1.3));
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rMax * 0.25, Math.sin(ang) * rMax * 0.25);
        ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
        ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      break;
    }

    case 'lissajous': {
      ctx.beginPath();
      const fx = 2 + (def.variant % 3);
      const fy = 3 + ((def.variant + 1) % 3);
      for (let i = 0; i <= 100; i++) {
        const a = (i / 100) * Math.PI * 2;
        const x = Math.sin(a * fx + t * 0.7) * rMax * 0.78;
        const y = Math.sin(a * fy) * rMax * 0.78;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = secondary;
      ctx.globalAlpha = 0.78;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'bamboo-wind': {
      const stalks = 5 + (def.variant % 3);
      for (let i = 0; i < stalks; i++) {
        const bx = ((i / (stalks - 1)) * 2 - 1) * rMax * 0.65;
        const sway = Math.sin(t * 1.1 + i * 0.6) * 14;
        ctx.beginPath();
        ctx.moveTo(bx, rMax * 0.78);
        ctx.quadraticCurveTo(bx + sway * 0.4, 0, bx + sway, -rMax * 0.78);
        ctx.strokeStyle = i % 2 === 0 ? primary : accent;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      break;
    }

    case 'quantum-waves':
    default: {
      for (let i = 0; i < 3; i++) {
        const offX = Math.cos(t * 0.9 + (i * Math.PI * 2) / 3) * (rMax * 0.24);
        const offY = Math.sin(t * 0.9 + (i * Math.PI * 2) / 3) * (rMax * 0.24);
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.arc(offX, offY, r * rMax * 0.22, 0, Math.PI * 2);
          ctx.strokeStyle = i === 0 ? primary : i === 1 ? secondary : accent;
          ctx.globalAlpha = 0.55 - r * 0.1;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      break;
    }
  }

  ctx.restore();
}
