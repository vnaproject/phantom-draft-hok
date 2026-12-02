# Tasks — Phantom Draft HoK

Build order for the Kiroween deadline (5 Dec 2026 05:00 WIB). Check off as done.

- [x] 1. Repo + scaffold: public GitHub repo `vnaproject/phantom-draft-hok`,
      Vite + React + TS, MIT LICENSE.
- [x] 2. Hero data: `src/data/heroes.json` — 40 heroes, 8 per role, counters
      and synergies resolved inside the pool.
- [x] 3. Draft engine: `src/lib/draft.ts` — 18-turn sequence (10 bans +
      8 pick turns, 2 double-pick turns), state machine, rule-based AI,
      0–100 team-comp scoring.
- [x] 4. Coach feedback: `src/lib/coach.ts` — templated 3–5 bullets + verdict
      + win condition + suggested adjustment, from score breakdowns.
- [x] 5. UI: `src/App.tsx` + `src/App.css` — setup screen, draft board,
      hero picker (role filter + search), live score panel, coach card.
- [x] 6. Headless test: `scripts/simulate.ts` — 200 simulated full drafts
      (both sides) asserting 18 turns, 5 picks + 5 bans per side, 20 distinct
      heroes, scores in 0–100, 3–5 coach bullets. All pass.
- [x] 7. Production build + serve check: `npm run build` passes;
      `vite preview` serves 200 with the correct title.
- [x] 8. Specs: `.kiro/specs/phantom-draft-hok/{requirements,design,tasks}.md`
      at the repo root (not gitignored).
- [ ] 9. Push to GitHub (this commit).
- [ ] 10. Deploy to Vercel free tier and verify the live URL (user or
      follow-up agent).
- [ ] 11. Demo video (<3 min, public YouTube) + Devpost write-up of Kiro
      usage (specs / hooks / steering / MCP) — before 5 Dec 05:00 WIB.
- [ ] 12. Optional, only if time remains: expand the hero pool beyond 40.

## Notes
- Kiroween credit code (4,000 credits) is a bonus top-up only — do not wait
  for it; redeem by 4 Dec if it ever arrives.
- Do not submit anything to Devpost from this repo work; submission is the
  user's step (or a follow-up task) once the live URL + video exist.
