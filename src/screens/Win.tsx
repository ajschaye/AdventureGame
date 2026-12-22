import { useEffect, useRef, useState, type ReactNode } from 'react';
import { play } from '../audio/audio.ts';
import { Friend, type FriendKind } from '../themes/common.tsx';
import type { Sticker, Theme } from '../themes/types.ts';
import { NextIcon, ReplayIcon } from '../view/Icons.tsx';
import { StickerBadge } from './StickerBadge.tsx';

/** The celebration is the reward, so a finger that is still mashing cannot skip it. */
const GUARD_MS = 800;

type WinProps = {
  readonly theme: Theme;
  readonly sticker: Sticker;
  readonly gold: boolean;
  readonly friend: FriendKind;
  readonly onNext: () => void;
  readonly onReplay: () => void;
};

export function Win({ theme, sticker, gold, friend, onNext, onReplay }: WinProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), GUARD_MS);
    return () => clearTimeout(id);
  }, []);
  const other = theme.friends[(theme.friends.indexOf(friend) + 1) % theme.friends.length]!;
  return (
    <div className="win" data-testid="win">
      <svg className="rays" viewBox="-100 -100 200 200" aria-hidden>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0L-13 -100H13z" fill="#fff" transform={`rotate(${i * 30})`} />)}
      </svg>
      <div className="win-card">
        <div className="podium">
          <Cheer kind={friend} />
          <div className="prize" data-sticker={theme.stickers.indexOf(sticker) + 1} data-rim={gold ? 'gold' : 'white'}><StickerBadge sticker={sticker} gold={gold} /></div>
          <Cheer kind={other} late />
        </div>
        <div className="win-buttons">
          <GuardedButton ready={ready} testId="replay" label="Play again" className="small" onPress={onReplay}><ReplayIcon /></GuardedButton>
          <GuardedButton ready={ready} testId="next" label="Next" className="next" onPress={onNext}><NextIcon /></GuardedButton>
        </div>
      </div>
    </div>
  );
}

const Cheer = ({ kind, late = false }: { kind: FriendKind; late?: boolean }) => (
  <svg className={late ? 'friend late' : 'friend'} viewBox="-42 -100 84 102" aria-hidden><Friend kind={kind} /></svg>
);

type GuardedProps = { ready: boolean; testId: string; label: string; className: string; onPress: () => void; children: ReactNode };

/** Acts only on a press that began on it after the guard time. A key press has no pointer, so it needs only the time. */
function GuardedButton({ ready, testId, label, className, onPress, children }: GuardedProps) {
  const pressed = useRef(false);
  return (
    <button
      type="button"
      className={`round ${className}`}
      data-testid={testId}
      aria-label={label}
      disabled={!ready}
      onPointerDown={() => (pressed.current = ready)}
      onClick={(e) => {
        if (!ready || (e.detail > 0 && !pressed.current)) return;
        play('pop');
        onPress();
      }}
    >
      {children}
    </button>
  );
}
