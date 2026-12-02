/* Headless smoke test for the draft engine: plays N full drafts with a
   random "user" and the rule-based AI, asserting the invariants that must
   hold for a valid 18-turn HoK draft. Run with: npx tsx scripts/simulate.ts */
import {
  aiChoose,
  availableHeroes,
  currentStep,
  HEROES,
  initialState,
  scoreTeam,
  selectHero,
  DRAFT_SEQUENCE,
} from '../src/lib/draft';
import { coachFeedback } from '../src/lib/coach';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERT FAILED: ${msg}`);
}

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function playOneDraft(userSide: 'blue' | 'red'): void {
  let s = initialState();
  assert(DRAFT_SEQUENCE.length === 18, 'sequence must be 18 turns');
  assert(
    DRAFT_SEQUENCE.filter((t) => t.kind === 'ban').length === 10,
    'must have 10 ban turns',
  );
  assert(
    DRAFT_SEQUENCE.filter((t) => t.kind === 'pick').length === 8,
    'must have 8 pick turns',
  );

  let turns = 0;
  while (!s.done) {
    const step = currentStep(s);
    assert(!!step, 'step must exist while not done');
    let moves: string[];
    if (step!.side === userSide) {
      // Sample `count` distinct heroes without replacement.
      const pool = [...availableHeroes(s)];
      moves = [];
      for (let n = 0; n < step!.count; n++) {
        const idx = Math.floor(Math.random() * pool.length);
        moves.push(pool.splice(idx, 1)[0].id);
      }
    } else {
      moves = aiChoose(s);
    }
    assert(moves.length === step!.count, `turn ${step!.turn} must return ${step!.count} hero(es)`);
    for (const id of moves) {
      const before = s;
      s = selectHero(s, id);
      assert(s !== before, `selecting ${id} on turn ${step!.turn} must advance state`);
    }
    turns++;
    assert(turns <= 18, 'draft must finish within 18 turns');
  }
  assert(turns === 18, `draft must take exactly 18 turns, took ${turns}`);
  assert(s.blue.picks.length === 5, 'blue must pick 5');
  assert(s.red.picks.length === 5, 'red must pick 5');
  assert(s.blue.bans.length === 5, 'blue must ban 5');
  assert(s.red.bans.length === 5, 'red must ban 5');
  const all = [...s.blue.picks, ...s.red.picks, ...s.blue.bans, ...s.red.bans];
  assert(new Set(all).size === 20, 'all 20 decisions must be distinct heroes');
  assert(availableHeroes(s).length === HEROES.length - 20, '20 heroes must be used');

  const blueScore = scoreTeam(s.blue.picks, s.red.picks);
  const redScore = scoreTeam(s.red.picks, s.blue.picks);
  assert(blueScore.total >= 0 && blueScore.total <= 100, 'blue score in 0–100');
  assert(redScore.total >= 0 && redScore.total <= 100, 'red score in 0–100');

  const report = coachFeedback(s.blue.picks, s.red.picks, userSide);
  assert(report.bullets.length >= 3 && report.bullets.length <= 5, 'coach gives 3–5 bullets');
  assert(report.verdict.length > 0, 'coach verdict present');
  assert(report.winCondition.length > 0, 'win condition present');
}

// Illegal moves must be rejected.
{
  let s = initialState();
  const first = HEROES[0].id;
  const s1 = selectHero(s, first);
  const s2 = selectHero(s1, first);
  assert(s2 === s1, 're-selecting a used hero must be a no-op');
  void s;
}

// AI must fill its picks with legal heroes even on double-pick turns.
for (let i = 0; i < 200; i++) {
  playOneDraft(i % 2 === 0 ? 'blue' : 'red');
}

console.log('simulate.ts: 200 full drafts OK (both sides), all invariants hold.');
