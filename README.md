# Tidebound — a tide-shifting card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lebahclipper/tidebound-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lebahclipper/tidebound-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A 1-vs-AI card duel on a harbour table, where the sea itself keeps rewriting
your hand. Every card carries two values — a Low value and a High value
(11 − Low) — and a tide meter cycles Low → Rising → Mid → Falling → High and
back each round, sliding every card's active value from one face toward the
other. A card that is weak now can be the strongest in your hand two rounds
later, so the real decision is not just *which* card to play, but *when*.
One suit also rides the current each round for +2, and the meter always shows
where the tide goes next, so you can plan your timing like a sailor.

## Rules

- 40-card deck: four sea suits (⚓ Anchor, 🐚 Shell, 🌊 Wave, ⭐ Starfish),
  base values 1–10. Low = base, High = 11 − base.
- Both duelists start at 20 HP with 5 cards and draw 1 each round (max 7).
  The rival's hand stays face-down; only its size is shown.
- Each round both sides reveal one card. The higher active value (tide value
  plus the +2 current-suit bonus) wins, and the difference is damage to the
  loser. A tie deals no damage, but the tide still moves.
- Mid tide pulls every card's value to 6, so the current suit decides those
  rounds. Win by dropping the rival to 0 HP; if the deck runs out, the
  higher HP wins and equal HP is a draw.
- The rival AI plays its strongest active card 70% of the time and otherwise
  picks randomly from its top three — it never sees your hand.

## Controls

- Click a card to select it, then **Play Card** (or double-click the card).
- Keyboard: ←/→ select, Enter play, R rematch.
- **How to Play** and **Restart** are on the table; win, loss and draw
  screens offer a rematch.

## Run it

Static files only, no libraries and no network requests — it plays offline.

```sh
node serve.ts            # http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Useful query hooks:
`?seed=N` deals a fixed duel, `?shot=start|play|play2|end` freezes a frame
for screenshots, `?autoplay=1` plays a whole duel hands-free.

## Layout

- `game/` — the game (`index.html` + `src/`: cards, duel rules, rendering,
  audio, boot/input). The duel rules are DOM-free and playtestable in Node.
- `screenshots/` — 1280×720 renders of the game itself.
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `serve.ts` — tiny local static server; `shots.json` lists the shot frames.
