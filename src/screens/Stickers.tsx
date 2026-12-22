import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { play } from '../audio/audio.ts';
import type { Trail, World } from '../engine/types.ts';
import { lookOf, updateSave, useSave, winsOf, withSticker, type Spot, type TrailKey } from '../save.ts';
import { THEMES } from '../themes/index.tsx';
import type { Sticker } from '../themes/types.ts';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import type { Point } from '../view/travel.ts';
import { travel } from '../view/travel.ts';
import { StickerBadge } from './StickerBadge.tsx';
import { TrailButton } from './Title.tsx';

/** Four pages, one for each trail of each world: a scene, and a tray with its ten stickers to put on it. */
export function Stickers() {
  const save = useSave();
  const [world, setWorld] = useState<World>('town');
  const [trail, setTrail] = useState<Trail>(save.trail);
  const scene = useRef<HTMLDivElement>(null);
  const theme = THEMES[world];
  const key: TrailKey = `${world}/${trail}`;
  const won = winsOf(save, world, trail);
  const placed = save.placed[key] ?? {};
  const other = THEMES[world === 'town' ? 'sea' : 'town'];

  const put = (n: number, spot: Spot | null) => {
    play(spot ? 'stick' : 'pop');
    updateSave((s) => withSticker(s, key, n, spot));
  };

  /** A sticker let go over the scene stays there. Let go anywhere else, it goes back to the tray. */
  const drop = (n: number, { x, y }: Point) => {
    const page = scene.current!.getBoundingClientRect();
    const [fx, fy] = [(x - page.x) / page.width, (y - page.y) / page.height];
    put(n, fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1 ? [fx, fy] : null);
  };

  const sticker = (n: number) => {
    const spot = placed[n];
    return (
      <Loose
        key={`${key}/${n}`}
        n={n}
        trail={trail}
        testId={`sticker-${world}-${trail}-${n}`}
        sticker={theme.stickers[trail][n - 1]!}
        won={won.includes(n)}
        spot={spot}
        onDrop={(at) => drop(n, at)}
        onTap={() => (spot ? play(theme.stickers[trail][n - 1]!.sound) : put(n, freeSpot(Object.values(placed))))}
      />
    );
  };

  const all = theme.stickers[trail].map((_, i) => i + 1);
  return (
    <main className={`screen stickers ${world}`} data-testid="stickers-screen">
      <div className="hud">
        <RoundButton testId="home" label="Home" onPress={(at) => travel({ screen: 'title' }, 'out', at)}><HomeIcon /></RoundButton>
        <RoundButton testId={`page-${other.id}`} label={other.name} className="turn-page" onPress={() => setWorld(other.id)}>
          <svg viewBox="-6 -26 112 122" aria-hidden><other.Vehicle facing="right" load={2} look={other.looks[lookOf(save, other.id)]!} driver={trail} /></svg>
        </RoundButton>
        <div className="trails small">
          {(['little', 'big'] as const).map((t) => (
            <TrailButton
              key={t}
              trail={t}
              chosen={t === trail}
              withPath={false}
              onChoose={() => {
                play('pop');
                setTrail(t);
              }}
            />
          ))}
        </div>
        <SoundButton />
      </div>
      <div className="book">
        <div className="scene" ref={scene} data-testid="scene" key={key}>
          <svg className="scene-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden><theme.Page trail={trail} /></svg>
          {all.filter((n) => placed[n]).map(sticker)}
        </div>
        <div className="tray">
          {all.map((n) => <div key={n} className="nook">{!placed[n] && sticker(n)}</div>)}
        </div>
      </div>
    </main>
  );
}

const SPOTS: readonly Spot[] = [[0.5, 0.62], [0.26, 0.74], [0.75, 0.74], [0.15, 0.45], [0.86, 0.45], [0.38, 0.38], [0.63, 0.38], [0.5, 0.86], [0.2, 0.2], [0.8, 0.2]];

/** The first of the ready places that no sticker covers yet. */
const freeSpot = (taken: readonly Spot[]): Spot => SPOTS.find(([x, y]) => taken.every(([a, b]) => Math.hypot(a - x, b - y) > 0.12)) ?? [0.5, 0.5];

/** A finger that moves less than this is a tap. */
const SLIP = 9;

type LooseProps = {
  n: number;
  trail: Trail;
  testId: string;
  sticker: Sticker;
  won: boolean;
  spot: Spot | undefined;
  onDrop: (at: Point) => void;
  onTap: () => void;
};

/** One sticker, to tap or to drag. One still to win only wobbles. */
function Loose({ n, trail, testId, sticker, won, spot, onDrop, onTap }: LooseProps) {
  const [wiggles, setWiggles] = useState(0);
  const [shift, setShift] = useState<Point | null>(null);
  const grip = useRef<{ id: number; start: Point; middle: Point; dragged: boolean } | null>(null);
  const skipClick = useRef(false);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    // The first finger keeps the sticker, whatever other fingers do.
    if (!won || (grip.current && grip.current.id !== e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { id: e.pointerId, start: { x: e.clientX, y: e.clientY }, middle: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, dragged: false };
    skipClick.current = false;
  };
  const move = (e: PointerEvent) => {
    if (grip.current?.id !== e.pointerId) return;
    const by = { x: e.clientX - grip.current.start.x, y: e.clientY - grip.current.start.y };
    if (!grip.current.dragged && Math.hypot(by.x, by.y) < SLIP) return;
    if (!grip.current.dragged) play('pop');
    grip.current.dragged = true;
    setShift(by);
  };
  const up = (e: PointerEvent) => {
    const held = grip.current;
    if (held?.id !== e.pointerId) return;
    grip.current = null;
    setShift(null);
    if (!held.dragged) return;
    skipClick.current = true;
    if (e.type === 'pointerup') onDrop({ x: held.middle.x + e.clientX - held.start.x, y: held.middle.y + e.clientY - held.start.y });
  };

  const style: CSSProperties = {
    ...(spot && { left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%` }),
    ...(shift && { translate: `${shift.x}px ${shift.y}px`, zIndex: 30 }),
  };
  return (
    <button
      type="button"
      className={`sticker ${spot ? 'placed' : ''} ${shift ? 'held' : ''}`}
      style={style}
      data-testid={testId}
      data-sticker={n}
      data-set={trail}
      data-won={won ? '' : undefined}
      data-place={spot ? `${spot[0].toFixed(3)},${spot[1].toFixed(3)}` : undefined}
      aria-label={won ? `Sticker: ${sticker.name}` : 'A sticker to win'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={() => {
        if (grip.current) return;
        if (skipClick.current) return void (skipClick.current = false);
        setWiggles(wiggles + 1);
        if (won) onTap();
        else play('no');
      }}
    >
      <div key={wiggles} className={wiggles ? (won ? 'wiggle' : 'locked-wobble') : ''}><StickerBadge sticker={sticker} asleep={!won} /></div>
    </button>
  );
}
