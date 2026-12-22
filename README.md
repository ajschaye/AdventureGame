# Adventure Game

A web game for young children, with two worlds. In **Fire Town** a fire truck fetches water and puts out fires. In
**Island Sea** a sailboat brings flowers to sleepy islands. It needs no reading, nothing can be lost, and no board can
get stuck. The chick opens the Little trail, for about age 5, and the fox opens the Big trail, for about age 7.

## Run it

```sh
npm ci
npm run dev
```

**On a tablet on the same Wi-Fi:** run `npm run dev -- --host` and open the `Network` address it prints.

**To put it on a website:** `npm run build` writes plain files to `dist/`. Any static host can serve them, from any folder.

| Command | What it does |
|---|---|
| `npm run typecheck` | Checks types |
| `npm test` | Runs the unit tests |
| `npm run e2e` | Runs the browser tests against the last build, in installed Chrome and Playwright's WebKit |

## How to play

Tap where to go, drag, swipe, or use the arrow keys or WASD. Tap the truck or boat for a hint. The home and sound buttons
are on every level.

## How it is built

- `src/engine/` holds the rules, the board generator and the solver. It is plain TypeScript with no React, page or theme.
- The generator checks each piece before it keeps it, so every board can be won from every reachable cell.
- `src/engine/levels.ts` holds the whole difficulty curve and one fixed seed per level. After a change to a level's
  numbers, run `node scripts/pick-seeds.ts`, copy the seeds in, and play the boards.
- `src/session/` runs one visit to a level. It owns the input, the timing and the only clock.
- `src/themes/` holds everything that differs between the worlds: drawings, sounds, stickers and spoken lines.
- `src/view/` lays out and draws the board. In landscape it turns the board a quarter; the engine never knows.
- `src/screens/` holds the title, trail, level, win and sticker screens. The address after `#` picks one.
- `src/audio/` makes every sound and both tunes in code. There are no sound files.
- Progress is saved in this browser only, and nothing is sent anywhere.
- `src/App.tsx` shows a picture button if anything breaks, so a child never meets a blank page.
