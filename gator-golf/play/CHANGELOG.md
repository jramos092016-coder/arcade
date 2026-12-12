# Changelog

## Version 5

The first visit teaches the putt on hole 1. A finger shows the drag, then the line changes when it is time to let go. That putt cannot miss. Skip leaves the ball where it is. The lesson starts on its own only once, remembered on `gg.tut`. The ? button replays it. Pause shows a short picture card for the drag, the sand, and the gators. The first wall, sand trap, gator, moving gator, and mulligan each get one short line. Lesson text lives in `strings-en.json`.

## Round 4

CrazyGames `muteAudio` mutes the game when the SDK is present and that setting is on. It overrides the in-game sound button. On itch, with no SDK, nothing changes.

Hole 1 is a short first putt. A straight pull like the hand hint sinks it in one shot, and a tiny tap does not, so the first win still takes a real choice. The hand does not block the shot. Play is one click from the title. Retry reloads the hole immediately. Coming back shows one line: which hole is ready.

`sunny-analytics.js` exposes `level`, `screen`, and `firstWin`. The config holds this game's GameAnalytics key and secret. It loads the bundled SDK and sends hole start, complete (with strokes), fail, screen, and first-win events. Settings has a one-line privacy note and a stats opt-out that is saved. Opting out stops those events.

## Round 3

Progression numbers live in `progress.js`. Holes 11–20 need 15 stars and holes 16–20 need 30, on top of finishing the hole before. After 6 strokes a free dotted line points at the cup. There is no paid hint and no skip.

Stars still unlock the four free ball colors. An under-par badge appears after all 20 swamp holes are under par. Each visit records attempts, scores, chomps, and quits so a hole can be marked tough on the scorecard.

Cypress Cove is a second course of 9 holes. It stays locked until `sunnyside.gator.cypresscove` is owned, and its scores are stored in `gg.best2` so the free course record does not change. The Ball & Trail Collection adds 8 looks and 3 trails. Trails turn off when Reduce motion is on. The Supporter Pack owns both and shows a gold badge on the title.

The shop button exists only on the title and stays hidden unless `SunnyStore.available()` is true. There is no Payhip page and no iOS bridge in this build, so the shop does not appear. On CrazyGames the shop stays off even if a code file is added later. Rewarded Mulligan ads are unchanged.

## Round 2

Physics now steps at a fixed 60 Hz (at most five steps per frame), so 120 Hz phones no longer play the ball, gators, or particles at double speed. Particle motion, squash, and the sink timer use milliseconds.

- The sink celebration plays for 900 ms before the results panel. The ball drops into the cup, the flag waves, and confetti runs. The panel then scales in, stars pop 180 ms apart with a C-E-G chime, and Next stays disabled for 400 ms. Tap the panel to skip to the end state.
- Hole 1’s cup sat up and to the right, so a straight pull was not a hole-in-one. Par was 2. A looping hand shows the drag until the first shot. Round 4 moves the cup closer.
- Reduce motion follows the system setting and a Settings toggle. It freezes pond ripples and the flag, cuts confetti to one third, and turns off rings, shake, hit-stop, and the camera kick.
- Wall hits squash the ball, throw four wood chips, and shake the course (2 px cap) only on a hard hit.
- Aiming stretches the ball, pulses the arrow, and colors the guide green to yellow to red. Letting go kicks the view 3 px along the shot for 120 ms.
- A gator opens its mouth as the ball closes in. A chomp stops the action for 60 ms, splashes, and pops the ball back in. Once per hole you can ask for a Mulligan.
- Mulligan calls CrazyGames `requestAd('rewarded')`. The stroke penalty is removed only if the ad finishes. If the ad errors, nothing is granted. On itch, where the SDK is off, the existing adapter grants the Mulligan immediately so the button still works. It is not offered together with the mid-hole ad that runs when you leave a finished hole.
- Particles use a 300-slot pool and pre-drawn sprites.
- The title gator breathes and blinks.
- Stars unlock ball colors at 10, 20, 30, and 40 (orange, flamingo, gator, sunny). A “+N” star flies to the Levels button. No random rewards.
- The title has a mirrored daily hole and a streak. The level list has a scorecard with a count-up for Front 10 and Back 10.
- `happytime()` runs once, only after all 20 holes are under par, and only if the CrazyGames SDK is present.

Physics constants (friction, sand, max power, hole radius) are unchanged. Save data stays in `localStorage` key `gg`.
