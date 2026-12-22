import type { State } from '../engine/types.ts';
import { Art, Star } from '../themes/common.tsx';
import type { Theme } from '../themes/types.ts';

/** One slot for each target: empty, then full while its water or flower is on board, then a star. */
export function Slots({ game, theme }: { game: State; theme: Theme }) {
  const done = game.done.length;
  return (
    <div className="slots" data-testid="slots">
      {game.level.targets.map((target, i) => {
        const look = i < done ? 'done' : i < done + game.power ? 'full' : 'empty';
        return (
          <div key={target} className={`slot ${look}`} data-slot={look}>
            <div key={look} className="slot-art"><Art>{look === 'done' ? <Star x={50} y={52} r={34} color="#ffc93d" /> : <theme.PowerIcon />}</Art></div>
          </div>
        );
      })}
    </div>
  );
}
