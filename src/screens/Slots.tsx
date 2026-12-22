import type { State } from '../engine/types.ts';
import { Art, Star } from '../themes/common.tsx';
import type { Theme } from '../themes/types.ts';

/**
 * One slot for each delivery: empty, then full while its water or flower is on board, then a star. A level with
 * nothing to fetch has no slots, so no full one turns up without a reason.
 */
export function Slots({ game, theme }: { game: State; theme: Theme }) {
  const done = game.given.reduce((sum, n) => sum + n, 0);
  const needs = game.level.targets.reduce((sum, t) => sum + t.needs, 0);
  if (game.level.pickups.length === 0) return null;
  return (
    <div className="slots" data-testid="slots">
      {Array.from({ length: needs }, (_, i) => {
        const look = i < done ? 'done' : i < done + game.power ? 'full' : 'empty';
        return (
          <div key={i} className={`slot ${look}`} data-slot={look}>
            <div key={look} className="slot-art"><Art>{look === 'done' ? <Star x={50} y={52} r={34} color="#ffc93d" /> : <theme.PowerIcon />}</Art></div>
          </div>
        );
      })}
    </div>
  );
}
