# Gator Golf

Family-friendly mini-golf in a Florida swamp, by Sunny Side Studios (a brand of MOA RAMOS INC). Twenty holes, canvas graphics, no accounts and no network requests while you play.

Open `index.html` in a browser, or serve this folder:

```bash
python3 -m http.server 8765
```

Drag back from the ball and let go to putt. Sand slows the ball. Gators send it back to the tee and add a stroke. Three stars means you made par or better.

Hole layouts, friction, and scoring live in `sim.js` and are unchanged from the original build. Progress is stored in `localStorage` under the key `gg`:

```json
{ "best": { "0": 2 }, "snd": true }
```

`portal.js` and `hooks_gatorgolf.js` are the CrazyGames adapter. The SDK stays off unless the page is opened with `?portal=crazygames`.

Fredoka is bundled under `fonts/` and licensed under the SIL Open Font License (see `fonts/OFL.txt`).
