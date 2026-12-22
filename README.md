# Adventure Game

A web game for young children, with two worlds. In **Fire Town** a fire truck fetches water and puts out fires. In
**Island Sea** a sailboat brings flowers to sleepy islands. It needs no reading, nothing can be lost, and no board can
get stuck. The chick drives the Little trail, for about age 5, and the fox drives the Big trail, for about age 7.

It replaces two earlier games, [RescueAdventureGame](https://github.com/ajschaye/RescueAdventureGame) and
[WayfinderAdventureGame](https://github.com/ajschaye/WayfinderAdventureGame).

## Run it

You need Node 22.12 or a later 22, any 24, or 26 and up.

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

## Publish it on Vercel, under the personal site

`vercel.json` holds the settings. It builds with `BASE_PATH=/games/adventure-game/`, so the game runs at that path and also
at the project's own address.

1. In Vercel, import this repo as a new project. No settings need to change. Note the address it gets.
2. In the site's `next.config.mjs`, add this inside `nextConfig`, with that address in place of `YOUR-PROJECT`:

   ```js
   rewrites: async () => [
     { source: "/games/adventure-game/:path*", destination: "https://YOUR-PROJECT.vercel.app/:path*" },
   ],
   ```

3. In the site's `content/projects.ts`, give the game's project this link:

   ```ts
   link: { label: "Play", href: "/games/adventure-game" },
   ```

The site reads each card's last commit date from GitHub, so the repo behind a card must stay public.

### Publish your own fork

Follow step 1 with your fork. The game then works at the root of your project's address, with nothing to change. To serve it
under a different path, replace `/games/adventure-game` everywhere in `vercel.json`. For any other static host, run
`npm run build` and upload `dist/`.

## How to play

Tap a place and the truck or boat finds its own way there. Dragging, swiping, the arrow keys and WASD work too. Tap
something beside the road to see its trick, and tap the truck or boat for a hint.

- A tap on a shut gate shows which button opens it. The two share a colour.
- A goose or a shark in the way leaves for a few seconds when it is bumped.
- A tunnel in town, and a whale at sea, bring you out at the other one.
- Each level gives a sticker to put on a page of the sticker book. After level 10, each present holds a new look for
  the truck or boat. Tap it on the trail to change its look.

## How it is built

- `src/engine/` holds the rules, the board generator and the solver. It is plain TypeScript with no React, page or theme.
- The generator checks each piece before it keeps it, so every board can be won from every reachable cell.
- `src/engine/levels.ts` holds the whole difficulty curve and one fixed seed per level. After a change to a level's
  numbers, run `node scripts/pick-seeds.ts`, copy the seeds in, and play the boards. The same file says which levels are at night, in rain or a party.
- `src/session/` runs one visit to a level. It owns the input, the timing and the only clock.
- `src/themes/` holds everything that differs between the worlds: drawings, sounds, stickers and spoken lines.
- `src/view/` lays out and draws the board. In landscape it turns the board a quarter; the engine never knows.
- `src/screens/` holds the title, trail, level, win and sticker screens. The address after `#` picks one.
- `src/audio/` makes every sound and both tunes in code. There are no sound files.
- Progress is saved in this browser only, and nothing is sent anywhere.
- `src/App.tsx` shows a picture button if anything breaks, so a child never meets a blank page.

## Licence

[MIT](LICENSE). The art and the sound were made in code for this game. The Fredoka font comes under the SIL Open Font
License, and React under MIT. The build puts both of those licences in `dist/third-party-licenses.txt`.
