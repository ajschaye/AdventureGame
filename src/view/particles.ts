const MAX = 150;
const COLORS = ['#ff6fa3', '#ffd257', '#5cc6f8', '#8fe08a', '#a98bff', '#ff8f5c', '#ffffff'];

type Shape = 'dot' | 'ring' | 'petal' | 'paper' | 'star' | 'drop';

type Particle = {
  readonly shape: Shape;
  readonly color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly fall: number;
  readonly drag: number;
  size: number;
  readonly grow: number;
  turn: number;
  readonly spin: number;
  age: number;
  readonly life: number;
  readonly alpha: number;
};

const any = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!;
const between = (a: number, b: number) => a + Math.random() * (b - a);

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Everything that flies, on one canvas. It draws only while something is in the air. */
export class Particles {
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: CanvasRenderingContext2D | null;
  private live: Particle[] = [];
  private frame = 0;
  private last = 0;
  private readonly timers = new Set<number>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d');
  }

  resize(width: number, height: number): void {
    const scale = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.pen?.setTransform(scale, 0, 0, scale, 0, 0);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    // One list of ids serves both kinds of timer.
    for (const t of this.timers) clearInterval(t);
    this.timers.clear();
    this.live = [];
  }

  /** Runs `work` every `every` ms until `total` ms have passed. */
  private during(total: number, every: number, work: (done: number) => void): void {
    const start = performance.now();
    const id = window.setInterval(() => {
      const done = (performance.now() - start) / total;
      if (done >= 1) {
        clearInterval(id);
        this.timers.delete(id);
      } else work(done);
    }, every);
    this.timers.add(id);
  }

  dust(x: number, y: number, size: number): void {
    for (let i = 0; i < 3; i++) {
      this.add({ shape: 'dot', color: '#fff6e0', x: x + between(-0.12, 0.12) * size, y: y + between(-0.04, 0.06) * size, vx: between(-20, 20), vy: between(-26, -6), size: size * between(0.05, 0.09), grow: size * 0.12, life: 0.5, alpha: 0.6 });
    }
  }

  wake(x: number, y: number, size: number): void {
    this.add({ shape: 'ring', color: '#ffffff', x, y, size: size * 0.14, grow: size * 0.42, life: 0.9, alpha: 0.55 });
  }

  puff(x: number, y: number, size: number): void {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      this.add({ shape: 'dot', color: '#fff6e0', x, y, vx: Math.cos(a) * size * 1.4, vy: Math.sin(a) * size * 0.9, drag: 3, size: size * 0.08, grow: size * 0.06, life: 0.45, alpha: 0.75 });
    }
  }

  splash(x: number, y: number, size: number): void {
    for (let i = 0; i < 12; i++) {
      this.add({ shape: 'drop', color: any(['#ffffff', '#c9f4ff', '#8fe0ff']), x, y, vx: between(-1.8, 1.8) * size, vy: between(-3.6, -1.6) * size, fall: size * 9, size: size * between(0.04, 0.075), life: 0.7, alpha: 0.95 });
    }
    this.wake(x, y, size);
  }

  sparkle(x: number, y: number, size: number): void {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const v = size * between(1.2, 2.2);
      this.add({ shape: 'star', color: any(['#fff3a0', '#ffd257', '#ffffff']), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, size: size * between(0.06, 0.11), spin: between(-6, 6), life: 0.65, alpha: 1 });
    }
  }

  /** Water or petals in an arc from the vehicle to the target. */
  stream(kind: 'water' | 'petals', from: { x: number; y: number }, to: { x: number; y: number }, size: number, ms: number): void {
    const flight = kind === 'water' ? 0.42 : 0.62;
    const fall = size * (kind === 'water' ? 7 : 5);
    this.during(ms, 24, () => {
      for (let i = 0; i < (kind === 'water' ? 4 : 2); i++) {
        const spread = size * (kind === 'water' ? 0.17 : 0.34);
        const tx = to.x + between(-spread, spread);
        const ty = to.y + between(-spread, spread) - size * 0.1;
        this.add({
          shape: kind === 'water' ? 'drop' : 'petal',
          color: kind === 'water' ? any(['#d9f7ff', '#7fd4ff', '#36a6f5', '#ffffff']) : any(['#ff6fa3', '#ffb3cf', '#ffd257', '#ffffff', '#a98bff']),
          x: from.x, y: from.y, vx: (tx - from.x) / flight, vy: (ty - from.y) / flight - (fall * flight) / 2, fall,
          size: size * (kind === 'water' ? between(0.05, 0.1) : between(0.07, 0.12)), spin: between(-8, 8), turn: between(0, 6), life: flight, alpha: 0.95,
        });
      }
    });
  }

  steam(x: number, y: number, size: number, ms: number): void {
    this.during(ms, 70, () => {
      this.add({ shape: 'dot', color: '#ffffff', x: x + between(-0.3, 0.3) * size, y: y + between(-0.2, 0.2) * size, vx: between(-0.2, 0.2) * size, vy: -size * between(0.6, 1.1), size: size * between(0.1, 0.18), grow: size * 0.22, life: 0.95, alpha: 0.7 });
    });
  }

  /** Two big bursts from the bottom corners, and then a shower. */
  confetti(width: number, height: number, ms: number): void {
    const paper = { shape: 'paper' as const, alpha: 1 };
    for (const side of [0, 1]) {
      for (let i = 0; i < 26; i++) {
        this.add({ ...paper, color: any(COLORS), x: side * width, y: height * 0.8, vx: (side ? -1 : 1) * between(0.15, 0.95) * width, vy: -between(0.7, 1.55) * height, fall: height * 1.25, drag: 0.7, size: between(12, 21), turn: between(0, 6), spin: between(-8, 8), life: 2.4 });
      }
    }
    this.during(ms, 80, () => {
      for (let i = 0; i < 2; i++) {
        this.add({ ...paper, color: any(COLORS), x: between(0, width), y: -16, vx: between(-40, 40), vy: between(130, 240), fall: 30, size: between(11, 20), turn: between(0, 6), spin: between(-7, 7), life: height / 190 });
      }
    });
  }

  /** A spark that runs along a road and bursts at the end. */
  comet(road: readonly { x: number; y: number }[], size: number): void {
    const total = 260 + road.length * 70;
    let last = 0;
    this.during(total, 16, (done) => {
      for (; last < done; last += 0.02) {
        const at = last * (road.length - 1);
        const [a, b] = [road[Math.floor(at)]!, road[Math.min(road.length - 1, Math.floor(at) + 1)]!];
        const k = at % 1;
        this.add({ shape: 'star', color: any(['#fff3a0', '#ffd257', '#ffffff']), x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, vx: between(-14, 14), vy: between(-14, 14), size: size * between(0.09, 0.17), spin: 5, life: 0.5, alpha: 1 });
      }
    });
    const end = road.at(-1)!;
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      this.sparkle(end.x, end.y, size * 1.3);
    }, total);
    this.timers.add(id);
  }

  fireworks(width: number, height: number, ms: number): void {
    const burst = () => {
      const x = between(0.12, 0.88) * width;
      const y = between(0.08, 0.42) * height;
      const color = any(COLORS);
      const reach = Math.min(width, height) * between(0.45, 0.75);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        const v = reach * (i % 2 ? 1 : 0.62);
        this.add({ shape: i % 2 ? 'star' : 'dot', color: i % 2 ? color : '#fff3b8', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fall: 60, drag: 2.4, size: between(3, 7), spin: 3, life: 1.1, alpha: 1 });
      }
    };
    burst();
    this.during(ms, 420, burst);
  }

  private add(p: Pick<Particle, 'shape' | 'color' | 'x' | 'y' | 'size' | 'life' | 'alpha'> & Partial<Particle>): void {
    if (this.live.length >= MAX) return;
    this.live.push({ vx: 0, vy: 0, fall: 0, drag: 0, grow: 0, turn: 0, spin: 0, age: 0, ...p });
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  private readonly draw = (now: number): void => {
    const { pen, canvas } = this;
    const s = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    this.frame = 0;
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    this.live = this.live.filter((p) => (p.age += s) < p.life);
    for (const p of this.live) {
      const slow = Math.exp(-p.drag * s);
      p.vx *= slow;
      p.vy = p.vy * slow + p.fall * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.size += p.grow * s;
      p.turn += p.spin * s;
      const left = 1 - p.age / p.life;
      pen.globalAlpha = p.alpha * Math.min(1, left * 2.2);
      drawShape(pen, p);
    }
    pen.globalAlpha = 1;
    if (this.live.length > 0) this.frame = requestAnimationFrame(this.draw);
  };
}

function drawShape(pen: CanvasRenderingContext2D, p: Particle): void {
  pen.fillStyle = p.color;
  pen.beginPath();
  switch (p.shape) {
    case 'dot':
      pen.arc(p.x, p.y, p.size, 0, 7);
      return pen.fill();
    case 'ring':
      pen.strokeStyle = p.color;
      pen.lineWidth = Math.max(1.5, p.size * 0.1);
      pen.ellipse(p.x, p.y, p.size, p.size * 0.45, 0, 0, 7);
      return pen.stroke();
    case 'drop':
      pen.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.8, Math.atan2(p.vy, p.vx), 0, 7);
      return pen.fill();
    case 'petal':
      pen.ellipse(p.x, p.y, p.size, p.size * 0.55, p.turn, 0, 7);
      return pen.fill();
    case 'paper': {
      const h = p.size * Math.abs(Math.cos(p.turn * 1.7));
      pen.save();
      pen.translate(p.x, p.y);
      pen.rotate(p.turn);
      pen.fillRect(-p.size / 2, -h / 2, p.size, Math.max(1.5, h));
      return pen.restore();
    }
    case 'star': {
      for (let i = 0; i < 8; i++) {
        const a = p.turn + (i * Math.PI) / 4;
        const d = i % 2 ? p.size * 0.38 : p.size;
        pen.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      }
      return pen.fill();
    }
  }
}
