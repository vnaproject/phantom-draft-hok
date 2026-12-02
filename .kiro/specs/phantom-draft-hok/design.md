# Design — Phantom Draft HoK

## Architecture
Single-page React + TypeScript app (Vite), no backend. All state lives in the
browser; all data is a static JSON file. Deploys as static files on Vercel.

```
src/
  data/heroes.json      # 40-hero curated pool
  lib/draft.ts          # types, 18-turn sequence, state machine, AI, scoring
  lib/coach.ts          # templated coach feedback from scores
  App.tsx               # draft board, hero picker, score panel, coach panel
  App.css
scripts/simulate.ts     # headless engine test (200 simulated drafts)
```

## Data model
```ts
Hero { id, name, role, difficulty 1–3, tags[], counters[], synergies[], note }
DraftStep { turn, side: 'blue' | 'red', kind: 'ban' | 'pick', count: 1 | 2, label }
DraftState { turnIndex, blue: { picks, bans }, red: { picks, bans }, pending[], done }
```

## Draft state machine (18 turns)
| Turns | Action |
|---|---|
| 1–4 | Blue Ban 1, Red Ban 1, Blue Ban 2, Red Ban 2 |
| 5 | Blue Pick 1 |
| 6 | Red Pick 1–2 (double pick) |
| 7 | Blue Pick 2–3 (double pick) |
| 8–9 | Red Ban 3, Blue Ban 3 |
| 10–11 | Red Pick 3, Blue Pick 4 |
| 12–13 | Red Ban 4, Blue Ban 4 |
| 14–16 | Red Pick 4, Blue Pick 5, Red Pick 5 |
| 17–18 | Blue Ban 5, Red Ban 5 |

`selectHero(state, heroId)` is the only transition: it rejects heroes already
used (picked, banned, or pending on the current turn), appends to `pending`
until the turn's `count` is met, then commits the pick/ban and advances the
turn. After turn 18 the state is `done`.

## Scoring (0–100 per team, vs the enemy's 5 picks)
- **Role coverage (0–20):** +4 per distinct role present (5 roles).
- **Synergy (0–30):** +6 per teammate pair where either lists the other in
  `synergies`, capped at 30.
- **Counter (0–30):** +6 per enemy hero countered by one of your picks,
  −3 per own hero the enemy counters, clamped to 0–30.
- **Win condition (0–20):** +10 if the team has both `early` and `late` tags
  (5 if only one), +1 per shared tag between teammate pairs, capped at 10.

## AI opponent (rule-based)
- `heroPower(h) = 2 × counters.length + synergies.length` (meta power proxy).
- **Ban:** highest score from power +10 per own pick the candidate counters
  +6 per enemy pick it synergizes with.
- **Pick:** highest score from power +12 for filling a missing role +8 per
  synergy with own picks +9 per enemy pick countered −7 per enemy pick that
  counters the candidate.

## Coach feedback (templated, deterministic)
`coachFeedback(bluePicks, redPicks, userSide)` compares both teams' score
breakdowns and emits: a verdict from the score gap, one bullet each for
synergy / counter / role coverage, a win-condition paragraph, and one
suggested adjustment (a pool hero that counters the enemy's key pick and, if
possible, fills a missing role). 3–5 bullets total.

## UI
- Setup screen: choose Blue (pick first) or Red (pick second).
- Board: Blue panel (5 pick slots + 5 ban slots) | center score panel |
  Red panel. Turn banner shows the current turn and whose move it is.
- Hero picker: role filter chips + search; tiles show initial, name, role.
  AI turns auto-play after a short delay.
- End state: coach card with verdict, win condition and bullets; restart.
- Dark theme, gold accent; no external images (role-coloured initial tiles).
