import { play } from '../audio/audio.ts';
import { TRAILS, WORLDS } from '../engine/levels.ts';
import type { Trail } from '../engine/types.ts';
import { lookOf, updateSave, useSave } from '../save.ts';
import { Cloud, fill } from '../themes/common.tsx';
import { Animal } from '../themes/friends.tsx';
import { THEMES } from '../themes/index.tsx';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { BookIcon } from '../view/Icons.tsx';
import { middleOf, travel } from '../view/travel.ts';

/** The name of the game. The page title and the web manifest repeat it. */
export const GAME_NAME = 'Adventure Game';

const LETTERS = ['#ff5d6c', '#ff9f2e', '#ffcf3a', '#45c46f', '#2fa4f0', '#8b63e8'];

export function Title() {
  const save = useSave();
  const { trail } = save;
  let letter = 0;
  return (
    <main className="screen title" data-testid="title">
      <svg className="backdrop" viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <rect width={400} height={400} fill="url(#town-sky)" />
        <g className="cloud-a"><Cloud x={60} y={60} s={0.9} o={0.9} /></g>
        <g className="cloud-b"><Cloud x={310} y={40} s={0.7} o={0.85} /></g>
        <g className="cloud-a"><Cloud x={230} y={140} s={0.6} o={0.7} /></g>
        <path d="M0 330Q90 270 200 322T400 306V400H0z" fill="#a4e5a4" /><path d="M0 356Q110 306 236 352T400 340V400H0z" fill="#74cf7d" />
      </svg>
      <h1 aria-label={GAME_NAME}>
        {GAME_NAME.split(' ').map((word, w) => (
          <span key={word}>
            {w > 0 && ' '}
            <span className="word">
              {[...word].map((c, i) => {
                const n = letter++;
                return <span key={i} className="letter" style={{ color: LETTERS[n % LETTERS.length], animationDelay: `${n * 70}ms` }}>{c}</span>;
              })}
            </span>
          </span>
        ))}
      </h1>
      <div className="cards">
        {WORLDS.map((world) => {
          const theme = THEMES[world];
          return (
            <button
              key={world}
              type="button"
              className={`card ${world}`}
              data-testid={`world-${world}`}
              aria-label={theme.name}
              onClick={(e) => {
                play(theme.sounds.horn);
                travel({ screen: 'trail', world, trail }, 'in', middleOf(e.currentTarget));
              }}
            >
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden><theme.Postcard look={theme.looks[lookOf(save, world)]!} driver={trail} /></svg>
            </button>
          );
        })}
      </div>
      <div className="bar">
        <RoundButton testId="stickers" label="Sticker book" onPress={(at) => travel({ screen: 'stickers' }, 'in', at)}><BookIcon /></RoundButton>
        <div className="trails">
          {TRAILS.map((t) => (
            <TrailButton
              key={t}
              trail={t}
              chosen={t === trail}
              onChoose={() => {
                play(t === 'little' ? 'ball' : 'happy');
                updateSave((s) => ({ ...s, trail: t }));
              }}
            />
          ))}
        </div>
        <SoundButton />
      </div>
    </main>
  );
}

/** Under the animal, a picture of its trail: short and straight, or long and twisty. */
const PATHS: Readonly<Record<Trail, string>> = {
  little: 'M30 108Q50 102 70 108',
  big: 'M8 112Q14 98 26 104T46 110T62 102T78 110T94 102',
};

export function TrailButton({ trail, chosen, onChoose, withPath = true }: { trail: Trail; chosen: boolean; onChoose: () => void; withPath?: boolean }) {
  return (
    <button
      type="button"
      className={chosen ? 'animal chosen' : 'animal'}
      data-testid={`trail-${trail}`}
      aria-label={trail === 'little' ? 'Little trail' : 'Big trail'}
      aria-pressed={chosen}
      onClick={onChoose}
    >
      <svg viewBox={withPath ? '-6 -14 112 134' : '-4 -14 108 112'} aria-hidden>
        {withPath && (
          <g fill="none" strokeLinecap="round">
            <path d={PATHS[trail]} stroke="#737da1" strokeWidth={13} /><path d={PATHS[trail]} stroke="#ffe08a" strokeWidth={2.6} strokeDasharray="5 6" />
            <circle cx={trail === 'little' ? 70 : 94} cy={trail === 'little' ? 108 : 102} r={8} fill={fill('orange')} stroke="#fff" strokeWidth={3} />
          </g>
        )}
        <g className="hopper"><Animal trail={trail} /></g>
      </svg>
    </button>
  );
}
