import { go } from '../address.ts';
import { play } from '../audio/audio.ts';
import { TRAILS, WORLDS } from '../engine/levels.ts';
import type { Trail } from '../engine/types.ts';
import { updateSave, useSave } from '../save.ts';
import { Cloud, Eyes, fill } from '../themes/common.tsx';
import { THEMES } from '../themes/index.tsx';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { BookIcon } from '../view/Icons.tsx';

/** The name of the game. The page title and the web manifest repeat it. */
export const GAME_NAME = 'Adventure Game';

const LETTERS = ['#ff5d6c', '#ff9f2e', '#ffcf3a', '#45c46f', '#2fa4f0', '#8b63e8'];

export function Title() {
  const { trail } = useSave();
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
              onClick={() => {
                play(theme.sounds.horn);
                go({ screen: 'trail', world, trail });
              }}
            >
              <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden><theme.Postcard /></svg>
            </button>
          );
        })}
      </div>
      <div className="bar">
        <RoundButton testId="stickers" label="Sticker book" onPress={() => go({ screen: 'stickers' })}><BookIcon /></RoundButton>
        <div className="trails">
          {TRAILS.map((t) => (
            <button
              key={t}
              type="button"
              className={t === trail ? 'animal chosen' : 'animal'}
              data-testid={`trail-${t}`}
              aria-label={t === 'little' ? 'Little trail' : 'Big trail'}
              aria-pressed={t === trail}
              onClick={() => {
                play(t === 'little' ? 'ball' : 'happy');
                updateSave((s) => ({ ...s, trail: t }));
              }}
            >
              <Animal trail={t} />
            </button>
          ))}
        </div>
        <SoundButton />
      </div>
    </main>
  );
}

/** A small chick for the Little trail and a fox for the Big one. */
export function Animal({ trail }: { trail: Trail }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {trail === 'little' ? (
        <g>
          <path d="M50 19q-7 -11 -1 -15q3 7 6 1q5 5 -1 14z" fill="#ff9c33" />
          <circle cx={50} cy={55} r={36} fill={fill('yellow')} />
          <ellipse cx={38} cy={33} rx={12} ry={6} fill="#fff" opacity={0.45} transform="rotate(-24 38 33)" />
          <path d="M14 58q-8 12 4 17q8 0 8 -10zM86 58q8 12 -4 17q-8 0 -8 -10z" fill="#ffc23d" />
          <Eyes x={50} y={49} r={7.500} gap={28} />
          <path d="M41 59q9 -7 18 0l-9 11z" fill="#ff8a2b" />
          <circle cx={27} cy={63} r={5} fill="#ff8fa3" opacity={0.6} /><circle cx={73} cy={63} r={5} fill="#ff8fa3" opacity={0.6} />
        </g>
      ) : (
        <g>
          <path d="M15 44L14 8q1 -5 6 -2l22 20zM85 44L86 8q-1 -5 -6 -2L58 26z" fill="#f4742b" /><path d="M21 34L20 16l13 12zM79 34L80 16L67 28z" fill="#5b3350" />
          <path d="M50 18Q92 20 91 52Q84 74 50 92Q16 74 9 52Q8 20 50 18z" fill={fill('orange')} />
          <path d="M9 52Q30 46 44 62L50 92Q16 74 9 52zM91 52Q70 46 56 62L50 92Q84 74 91 52z" fill="#fff6ea" />
          <Eyes x={50} y={50} r={7} gap={33} />
          <path d="M42 77q8 -6 16 0l-8 10z" fill="#43304f" />
          <ellipse cx={38} cy={29} rx={13} ry={5} fill="#fff" opacity={0.3} transform="rotate(-14 38 29)" />
        </g>
      )}
    </svg>
  );
}
