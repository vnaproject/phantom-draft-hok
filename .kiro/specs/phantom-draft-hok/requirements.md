# Requirements — Phantom Draft HoK

Kiroween 2026, Frankenstein category. Submission due 5 Dec 2026 05:00 WIB
(4 Dec 2026 14:00 PT). Built with Kiro, spec-driven.

## 1. Concept
An Honor of Kings ban/pick simulator. The user drafts against a rule-based AI
opponent through a full 18-step draft, then receives a team-comp score and
coach feedback on synergy, counters and win condition — hero data, draft logic
and AI coach stitched into one app.

## 2. Functional requirements
1. **Full 18-step draft vs AI.** 10 ban turns (B1–B5 / R1–R5) + 8 pick turns.
   Two pick turns select 2 heroes each (snake-style), so the 18 turns cover
   20 hero decisions: 10 bans + 10 picks (full 5v5). The user may play Blue
   (picks first) or Red (picks second); the AI plays the other side.
2. **Live team-comp score after each pick.** Scored 0–100 from: role coverage
   (0–20), synergy (0–30), counter matchup (0–30), win condition (0–20).
   Both teams' scores are always visible.
3. **Coach feedback at draft end.** 3–5 bullets covering synergy, counter
   matchup, role coverage, win condition, plus one suggested adjustment.
   Templated from computed scores — no live model call per move.
4. **Hero data file (JSON).** Curated 40-hero pool, 8 per role (Clash Lane,
   Jungle, Mid Lane, Farm Lane, Roam). Each hero: id, name, role, difficulty,
   tags, counters, synergies, one-line note. All counter/synergy references
   must resolve to heroes inside the pool.
5. **Rule-based AI opponent.** Bans the highest-threat heroes (heroes that
   counter its picks, synergize with the user's picks, or have high meta
   power). Picks to fill missing roles first, then synergy with its own team,
   then counters against the user's picks.
6. **No illegal draft states.** A hero can never be picked and banned, picked
   twice, or picked after being banned. A draft always ends after exactly 18
   turns with 5 picks + 5 bans per side.

## 3. Non-functional requirements
7. Runs locally (`npm run dev`) and builds to static files (`npm run build`)
   deployable on the Vercel free tier. No paid service, no API key, no account.
8. Public repo with a `.kiro/` folder at the root (not gitignored) holding
   these specs; open-source LICENSE.
9. Headless engine test: simulated full drafts must pass all invariants in
   requirement 6 plus score ranges 0–100 and 3–5 coach bullets.

## 4. Out of scope (honest cuts for ~3 days)
- Full 117-hero roster (40-hero pool first; expand only if time remains).
- Live model calls for the AI opponent or coach (rule-based + templated).
- Accounts, match history, ranked ladder, multiplayer.
