import { useState } from 'react';
import { go } from '../address.ts';
import { play } from '../audio/audio.ts';
import { WORLDS } from '../engine/levels.ts';
import type { World } from '../engine/types.ts';
import { useSave, winsOf } from '../save.ts';
import { THEMES } from '../themes/index.tsx';
import type { Sticker } from '../themes/types.ts';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import { StickerBadge } from './StickerBadge.tsx';

export function Stickers() {
  const save = useSave();
  return (
    <main className="screen stickers" data-testid="stickers-screen">
      <div className="hud">
        <RoundButton testId="home" label="Home" onPress={() => go({ screen: 'title' })}><HomeIcon /></RoundButton>
        <SoundButton />
      </div>
      <div className="book">
        {WORLDS.map((world) => {
          const theme = THEMES[world];
          const [little, big] = [winsOf(save, world, 'little'), winsOf(save, world, 'big')];
          return (
            <section key={world} className={`page ${world}`} aria-label={theme.name}>
              <svg className="backdrop" viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden><theme.TrailScene /></svg>
              <div className="page-grid">
                {theme.stickers.map((sticker, i) => {
                  const rim = big.includes(i + 1) ? 'gold' : little.includes(i + 1) ? 'white' : null;
                  return <Slot key={sticker.name} n={i + 1} world={world} sticker={sticker} rim={rim} />;
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}

function Slot({ n, world, sticker, rim }: { n: number; world: World; sticker: Sticker; rim: 'gold' | 'white' | null }) {
  const [wiggles, setWiggles] = useState(0);
  return (
    <button
      type="button"
      className="sticker"
      data-testid={`sticker-${world}-${n}`}
      data-sticker={n}
      data-rim={rim ?? undefined}
      aria-label={rim ? `Sticker: ${sticker.name}` : 'A sticker to win'}
      onClick={() => {
        play(rim ? sticker.sound : 'no', world);
        setWiggles(wiggles + 1);
      }}
    >
      <div key={wiggles} className={wiggles ? 'wiggle' : ''}><StickerBadge sticker={sticker} gold={rim === 'gold'} asleep={!rim} /></div>
    </button>
  );
}
