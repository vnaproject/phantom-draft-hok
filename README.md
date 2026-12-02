# Phantom Draft HoK

Honor of Kings 18-step ban/pick simulator — draft against a rule-based AI opponent, get a live team-comp score after every pick, and receive coach feedback on synergy, counters and win condition at the end.

Built for **Kiroween 2026 (Frankenstein category)** with Kiro, spec-driven. Specs live in [`.kiro/specs/phantom-draft-hok/`](.kiro/specs/phantom-draft-hok/).

## Play it

```bash
npm install
npm run dev
```

Production build: `npm run build` (static output in `dist/`, deployable on the Vercel free tier).

## How a draft works

18 turns: 10 bans (B1–B5 / R1–R5) + 8 pick turns for a full 5v5. Two pick turns select 2 heroes each (snake-style), mirroring HoK's phased pro draft — bans, picks, mid bans, picks, final bans. You play Blue (pick first) or Red (pick second); the AI plays the other side.

**Team-comp score (0–100)** — role coverage (0–20), synergy (0–30), counter matchup (0–30), win condition (0–20) — updates live after every pick.

**Coach feedback** — 3–5 bullets on synergy, counters, role coverage and win condition, plus one suggested adjustment, generated from the computed scores.

## Hero pool

A curated 40-hero pool (8 per role: Clash Lane, Jungle, Mid Lane, Farm Lane, Roam) in [`src/data/heroes.json`](src/data/heroes.json), each with counters, synergies and tags. A working draft with 40 heroes beats a broken one with 117.

## Engine test

```bash
npx tsx scripts/simulate.ts
```

Plays 200 full drafts (both sides) and asserts: exactly 18 turns, 5 picks + 5 bans per side, 20 distinct heroes, scores in 0–100, 3–5 coach bullets.

## Tech

Vite + React + TypeScript, no backend, no API key, no account, no cost. The AI opponent is rule-based (role need + synergy + counter scoring); the coach is templated from the score breakdowns.
