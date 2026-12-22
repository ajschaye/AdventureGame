import type { ReactNode } from 'react';

/** Every drawing is 100 units to a cell. x 50 is the middle, the ground is near y 78, and tall things go above 0. */

const LINEAR: Readonly<Record<string, readonly [string, string]>> = {
  red: ['#ff7468', '#e0303f'], redDark: ['#e33c48', '#b81f36'], cream: ['#fffaf0', '#f0dfc4'], steel: ['#f4f7ff', '#bcc7e0'],
  glass: ['#e4faff', '#8fd8f5'], yellow: ['#ffe27a', '#ffb52e'], leaf: ['#8fe08a', '#3aaf6d'], leafDark: ['#5fc987', '#23875f'],
  bark: ['#b47b52', '#855335'], blue: ['#7fd4ff', '#2f95ee'], water: ['#a9ecff', '#38b0f0'], orange: ['#ffb05c', '#f4742b'],
  pink: ['#ffb3cf', '#f56a9c'], purple: ['#c3a4ff', '#8059dd'], teal: ['#7ff0dc', '#1fb3ab'], sand: ['#fff0c4', '#f0cd86'],
  stone: ['#c6cfe2', '#8391b2'], shark: ['#9db9dc', '#5a7eae'], hull: ['#ff8a70', '#e34a55'], wood: ['#dba06a', '#a96a3f'],
  sail: ['#ffffff', '#ffe5cf'], coco: ['#a8704a', '#6d4029'], flameOut: ['#ffb02e', '#f4452f'], flameIn: ['#fff3a0', '#ffb52e'],
  wallA: ['#fff2d8', '#f8d9a8'], wallB: ['#ffe0dc', '#ffb7b5'], wallC: ['#dff3ff', '#a9d8f8'], wallD: ['#ece2ff', '#c8b2f7'],
  gold: ['#fff0a0', '#f5a81c'], clam: ['#d9b8ff', '#8f62e0'], green: ['#8ff0a0', '#27b35f'],
};

const RADIAL: Readonly<Record<string, readonly [string, string, string]>> = {
  treeA: ['#b6f09a', '#58c274', '#2b9560'], treeB: ['#a5ecb0', '#3fb585', '#1f8468'], bush: ['#c2f29a', '#6ccb6e', '#3ba45f'],
  drop: ['#e6fbff', '#58c4fa', '#1f86ea'], ball: ['#fffefa', '#ffd84d', '#f5a01f'], goose: ['#ffffff', '#f6f8ff', '#cfd9ef'],
  coconut: ['#c98e63', '#8d583a', '#5f3724'], pearl: ['#ffffff', '#ffeaf5', '#d9b9e0'], rock: ['#dbe3f2', '#a3b0cd', '#7280a5'],
};

export function Defs({ children }: { children: ReactNode }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {Object.entries(LINEAR).map(([id, [a, b]]) => (
          <linearGradient key={id} id={id} x1="0.2" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        {Object.entries(RADIAL).map(([id, [a, b, c]]) => (
          <radialGradient key={id} id={id} cx="0.34" cy="0.28" r="0.8">
            <stop offset="0" stopColor={a} />
            <stop offset="0.5" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </radialGradient>
        ))}
        <linearGradient id="rainbow" x1="0" y1="0" x2="1" y2="0.25">
          {['#ff6b6b', '#ffa63d', '#ffdf4d', '#57cf7a', '#45b2f5', '#a077ee'].map((c, i) => <stop key={c} offset={i / 5} stopColor={c} />)}
        </linearGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.75" /><stop offset="1" stopColor="#fff3b0" stopOpacity="0" /></linearGradient>
        {children}
      </defs>
    </svg>
  );
}

export const fill = (name: string) => `url(#${name})`;

export function Shadow({ x = 50, y = 80, rx = 34, ry = 9, o = 0.18 }: { x?: number; y?: number; rx?: number; ry?: number; o?: number }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#16305a" opacity={o} />;
}

type EyesProps = { x: number; y: number; r?: number; gap?: number; look?: readonly [number, number]; mood?: 'open' | 'happy' | 'worried' };

export function Eyes({ x, y, r = 6, gap = 15, look = [0, 0], mood = 'open' }: EyesProps) {
  const both = [x - gap / 2, x + gap / 2];
  if (mood === 'happy') {
    return (
      <g fill="none" stroke="#2c2f52" strokeWidth={r * 0.55} strokeLinecap="round">
        {both.map((cx) => <path key={cx} d={`M${cx - r * 0.8} ${y + r * 0.3}q${r * 0.8} ${-r * 1.3} ${r * 1.6} 0`} />)}
      </g>
    );
  }
  return (
    <g>
      <g className="blink">
        {both.map((cx) => (
          <g key={cx}>
            <ellipse cx={cx} cy={y} rx={r} ry={r * 1.12} fill="#fff" />
            <circle cx={cx + look[0] * r * 0.35} cy={y + look[1] * r * 0.35 + r * 0.1} r={r * 0.62} fill="#2c2f52" />
            <circle cx={cx + look[0] * r * 0.35 - r * 0.2} cy={y + look[1] * r * 0.35 - r * 0.18} r={r * 0.22} fill="#fff" />
          </g>
        ))}
      </g>
      {mood === 'worried' && (
        <g stroke="#2c2f52" strokeWidth={r * 0.4} strokeLinecap="round">
          <path d={`M${both[0]! - r} ${y - r * 1.2}l${r * 1.6} ${-r * 0.7}`} />
          <path d={`M${both[1]! + r} ${y - r * 1.2}l${-r * 1.6} ${-r * 0.7}`} />
        </g>
      )}
    </g>
  );
}

export function Smile({ x, y, w = 10, open = false, color = '#2c2f52' }: { x: number; y: number; w?: number; open?: boolean; color?: string }) {
  return open ? (
    <path d={`M${x - w / 2} ${y}h${w}q0 ${w * 0.8} ${-w / 2} ${w * 0.8}t${-w / 2} ${-w * 0.8}z`} fill="#8b2140" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
  ) : (
    <path d={`M${x - w / 2} ${y}q${w / 2} ${w * 0.6} ${w} 0`} fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" />
  );
}

export function Flower({ x, y, r = 8, color = '#ff6fa3', heart = '#ffe27a' }: { x: number; y: number; r?: number; color?: string; heart?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-r * 0.62} rx={r * 0.46} ry={r * 0.62} fill={color} transform={`rotate(${a})`} />)}
      <circle r={r * 0.36} fill={heart} />
    </g>
  );
}

export function Star({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.5 : r;
    return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
  });
  return <path d={`M${points.join('L')}Z`} fill={color} stroke={color} strokeWidth={r * 0.28} strokeLinejoin="round" />;
}

export function Palm({ x, y, lean = 8, tall = 62, coconuts = true, dry = false }: { x: number; y: number; lean?: number; tall?: number; coconuts?: boolean; dry?: boolean }) {
  const tx = x + lean;
  const ty = y - tall;
  return (
    <g>
      <path d={`M${x - 5} ${y}Q${x - 1} ${y - tall * 0.5} ${tx - 3} ${ty}h6Q${x + 7} ${y - tall * 0.5} ${x + 6} ${y}z`} fill={fill('bark')} />
      <g className="sway">
        {[-168, -138, -96, -40, -8, 24, 158].map((a, i) => (
          <path key={a} d="M0 0Q16 -13 36 5Q18 1 0 5z" fill={dry ? (i % 2 ? '#c79a55' : '#e3bd72') : i % 2 ? '#2f9f6a' : '#56c777'} transform={`translate(${tx} ${ty}) rotate(${a})`} />
        ))}
        {coconuts && [-5, 4].map((d) => <circle key={d} cx={tx + d} cy={ty + 5} r={4.6} fill="#8a5636" />)}
      </g>
    </g>
  );
}

export function Cloud({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="#fff">
      <path d="M-46 10a17 17 0 0 1 6 -33a27 27 0 0 1 50 -8a21 21 0 0 1 32 22a13 13 0 0 1 -3 19z" />
      <path d="M-46 10q44 8 85 0q8 -4 6 -11q-40 12 -97 -1q-3 8 6 12z" fill="#d8ecfa" />
    </g>
  );
}

/** Wraps a drawing in its own SVG, one cell in size, that may draw outside its box. */
export function Art({ children, size = 1 }: { children: ReactNode; size?: number }) {
  return (
    <svg className="art" viewBox={`0 0 ${size * 100} ${size * 100}`} aria-hidden>
      {children}
    </svg>
  );
}
