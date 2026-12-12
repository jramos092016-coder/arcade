# Backyard Bloom

A cozy Florida idle garden by **Sunny Side Studios**, a brand of **MOA RAMOS INC**.

Plant herbs, blooms, vines, and fruit trees in a canal-side backyard. Water them, harvest for coins, and open new beds, yard decorations, and helpers. The garden keeps growing while you are away.

The garden is free. An optional Supporter Pack adds cosmetic plants and decor when a store is connected. Nothing is random, and there are no loot boxes. In this build the pack shop stays hidden because no store is connected.

## Play locally

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765`. ES modules need a local server.

## Tests

```bash
npm test
```

The tests cover harvest payouts, growth rates, purchases, offline progress, pack gating, and unlock persistence.

## Controls

- Tap or click a bed to plant the selected seed, water a growing plant, or harvest a bloom.
- **Water all** refreshes every thirsty bed.
- **Harvest** picks every ready bloom.
- Keys: `1`–`9` select seeds, `W` or Space waters all, `J` opens the journal, `M` mutes, Esc closes a panel.

## Away from the yard

Closing the page stores the time. When you return, growth is simulated for up to 8 hours, or 12 with the hammock. Without a lanai basket, ripe plants wait for you. With one, they are gathered and start again. Sun showers are not invented while you are gone.

## CrazyGames

If the host page has injected CrazyGames SDK v3, the game calls `gameplayStart` / `gameplayStop` and can offer an optional 2× harvest minute after a rewarded ad. This build does not load the SDK and never contacts the network. Without the SDK the boost stays hidden.

## Credits

Garden, interface, and audio are original. The interface uses a subset of [Inter](https://github.com/rsms/inter), licensed under the SIL Open Font License 1.1 (`fonts/OFL-Inter.txt`).
