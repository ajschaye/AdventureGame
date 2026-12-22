import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { play } from '../audio/audio.ts';
import type { Trail } from '../engine/types.ts';
import { Star } from '../themes/common.tsx';
import { Friend, type FriendKind } from '../themes/friends.tsx';
import type { Theme } from '../themes/types.ts';
import { NextIcon, ReplayIcon } from '../view/Icons.tsx';
import { RoundButton } from '../view/controls.tsx';
import { reducedMotion } from '../view/particles.ts';
import type { Point } from '../view/travel.ts';
import { StickerBadge } from './StickerBadge.tsx';

/** What a win shows: a sticker, new or not, a new look from a present, or a party when every look is found. */
export type Prize =
  | { readonly kind: 'sticker'; readonly n: number; readonly fresh: boolean }
  | { readonly kind: 'look'; readonly look: number }
  | { readonly kind: 'party'; readonly look: number };

/** The celebration is the reward, so the buttons come only this long after the prize has landed. */
const NEXT_MS = 2000;
const FLY_MS = 950;

type WinProps = {
  readonly theme: Theme;
  readonly trail: Trail;
  readonly prize: Prize;
  readonly friend: FriendKind;
  /** Where on the screen the last target stands. The prize flies out of it. */
  readonly from: Point;
  readonly onNext: (button: Point) => void;
  readonly onReplay: () => void;
};

/** The saved scene stays bright. The prize and the friends come out in front of it. */
export function Win({ theme, trail, prize, friend, from, onNext, onReplay }: WinProps) {
  const [landed, setLanded] = useState(false);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const still = prize.kind === 'sticker' && !prize.fresh;

  useLayoutEffect(() => {
    if (still || reducedMotion()) return;
    const place = box.current!.getBoundingClientRect();
    const dx = from.x - place.x - place.width / 2;
    const dy = from.y - place.y - place.height / 2;
    const flight = box.current!.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(-220deg)`, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 40}px) scale(1.25) rotate(-30deg)`, offset: 0.6, easing: 'ease-in' },
        { transform: 'scale(1.1, 0.86)', offset: 0.85 },
        { transform: 'none' },
      ],
      { duration: FLY_MS, fill: 'backwards' },
    );
    return () => flight.cancel();
  }, []);

  useEffect(() => {
    const land = setTimeout(() => {
      setLanded(true);
      if (prize.kind !== 'sticker') play('burst');
    }, FLY_MS);
    return () => clearTimeout(land);
  }, []);

  // Counted from the landing itself, so a slow tablet never cuts the celebration short.
  useEffect(() => {
    if (!landed) return;
    const buttons = setTimeout(() => setReady(true), NEXT_MS);
    return () => clearTimeout(buttons);
  }, [landed]);

  const dancer = theme.friends.find((f) => f !== friend)!;
  return (
    <div className="win" data-testid="win" data-prize={prize.kind} data-landed={landed ? '' : undefined}>
      <div className="win-card">
        <div className="podium">
          <Cheer kind={friend} />
          <div className="prize-spot">
            <svg className={landed ? 'rays out' : 'rays'} viewBox="-100 -100 200 200" aria-hidden>
              {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0L-13 -100H13z" transform={`rotate(${i * 30})`} />)}
            </svg>
            <div className="prize" ref={box}>
              {prize.kind === 'sticker' ? (
                <div className={still ? 'happy-wiggle' : landed ? 'float' : ''} data-sticker={prize.n} data-set={trail} data-new={prize.fresh ? '' : undefined}>
                  <StickerBadge sticker={theme.stickers[trail][prize.n - 1]!} />
                </div>
              ) : (
                <div className="float" data-new-look={prize.kind === 'look' ? prize.look : undefined}>
                  {landed ? <Shown theme={theme} trail={trail} look={prize.look} /> : <GiftBox />}
                </div>
              )}
            </div>
          </div>
          <Cheer kind={dancer} late />
        </div>
        <div className="win-buttons">
          {ready && (
            <>
              <RoundButton testId="replay" label="Play again" className="small" onPress={onReplay}><ReplayIcon /></RoundButton>
              <RoundButton testId="next" label="Next" className="next" onPress={onNext}><NextIcon /></RoundButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const Cheer = ({ kind, late = false }: { kind: FriendKind; late?: boolean }) => (
  <svg className={late ? 'friend late' : 'friend'} viewBox="-42 -112 84 116" aria-hidden>
    <ellipse className="friend-shadow" cx={0} cy={0} rx={26} ry={5} fill="#16305a" opacity={0.2} /><g className="jumper"><Friend kind={kind} hat="party" /></g>
  </svg>
);

/** The vehicle in its new look, on a gold plate. */
const Shown = ({ theme, trail, look }: { theme: Theme; trail: Trail; look: number }) => (
  <svg className="badge reveal" viewBox="0 0 120 120" aria-hidden>
    <circle cx={60} cy={63} r={56} fill="#1c2f5c" opacity={0.18} /><circle cx={60} cy={60} r={57} fill="url(#gold)" /><circle cx={60} cy={60} r={49} fill="#fff8dc" />
    <g transform="translate(15 23) scale(.9)"><theme.Vehicle facing="right" load={2} look={theme.looks[look]!} driver={trail} /></g>
    <Star x={18} y={24} r={8} color="#ffc93d" /><Star x={104} y={30} r={6} color="#ff6fa3" /><Star x={100} y={98} r={8} color="#5cc6f8" />
  </svg>
);

export const GiftBox = ({ awake = true }: { awake?: boolean }) => {
  const [box, lid, bow] = awake ? ['#ff6fa3', '#ff8fb8', '#ffe27a'] : ['#98a6c4', '#a7b3cd', '#dbe2f0'];
  return (
    <svg className="badge" viewBox="0 0 120 120" aria-hidden>
      <ellipse cx={60} cy={108} rx={44} ry={8} fill="#1c2f5c" opacity={0.2} />
      <rect x={20} y={52} width={80} height={56} rx={9} fill={box} /><path d="M53 52h14v56H53z" fill={bow} />
      <g className="lid"><rect x={13} y={36} width={94} height={24} rx={9} fill={lid} /><path d="M53 36h14v24H53z" fill={bow} /><path d="M60 36Q28 34 33 16T60 36Q92 34 87 16T60 36z" fill="none" stroke={bow} strokeWidth={9} strokeLinejoin="round" /></g>
    </svg>
  );
};
