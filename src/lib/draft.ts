import heroesData from '../data/heroes.json';

export type Role = 'Clash Lane' | 'Jungle' | 'Mid Lane' | 'Farm Lane' | 'Roam';
export type Side = 'blue' | 'red';
export type StepKind = 'ban' | 'pick';

export interface Hero {
  id: string;
  name: string;
  role: Role;
  difficulty: 1 | 2 | 3;
  tags: string[];
  counters: string[];
  synergies: string[];
  note: string;
}

export const HEROES: Hero[] = heroesData.heroes as Hero[];
export const HERO_MAP: Record<string, Hero> = Object.fromEntries(
  HEROES.map((h) => [h.id, h]),
);

export interface DraftStep {
  turn: number;
  side: Side;
  kind: StepKind;
  /** How many heroes this side selects on this turn (1, or 2 on double-pick turns). */
  count: number;
  label: string;
}

/**
 * 18-turn draft. 10 ban turns (B1–B5 / R1–R5) + 8 pick turns.
 * Two pick turns select 2 heroes each (snake-style), so the 18 turns
 * cover 20 hero decisions: 10 bans + 10 picks (full 5v5).
 * Mirrors HoK's phased pro draft: bans → picks → mid bans → picks → final bans.
 */
export const DRAFT_SEQUENCE: DraftStep[] = [
  { turn: 1, side: 'blue', kind: 'ban', count: 1, label: 'Blue Ban 1' },
  { turn: 2, side: 'red', kind: 'ban', count: 1, label: 'Red Ban 1' },
  { turn: 3, side: 'blue', kind: 'ban', count: 1, label: 'Blue Ban 2' },
  { turn: 4, side: 'red', kind: 'ban', count: 1, label: 'Red Ban 2' },
  { turn: 5, side: 'blue', kind: 'pick', count: 1, label: 'Blue Pick 1' },
  { turn: 6, side: 'red', kind: 'pick', count: 2, label: 'Red Pick 1–2' },
  { turn: 7, side: 'blue', kind: 'pick', count: 2, label: 'Blue Pick 2–3' },
  { turn: 8, side: 'red', kind: 'ban', count: 1, label: 'Red Ban 3' },
  { turn: 9, side: 'blue', kind: 'ban', count: 1, label: 'Blue Ban 3' },
  { turn: 10, side: 'red', kind: 'pick', count: 1, label: 'Red Pick 3' },
  { turn: 11, side: 'blue', kind: 'pick', count: 1, label: 'Blue Pick 4' },
  { turn: 12, side: 'red', kind: 'ban', count: 1, label: 'Red Ban 4' },
  { turn: 13, side: 'blue', kind: 'ban', count: 1, label: 'Blue Ban 4' },
  { turn: 14, side: 'red', kind: 'pick', count: 1, label: 'Red Pick 4' },
  { turn: 15, side: 'blue', kind: 'pick', count: 1, label: 'Blue Pick 5' },
  { turn: 16, side: 'red', kind: 'pick', count: 1, label: 'Red Pick 5' },
  { turn: 17, side: 'blue', kind: 'ban', count: 1, label: 'Blue Ban 5' },
  { turn: 18, side: 'red', kind: 'ban', count: 1, label: 'Red Ban 5' },
];

export interface TeamState {
  picks: string[];
  bans: string[];
}

export interface DraftState {
  turnIndex: number; // index into DRAFT_SEQUENCE of the current turn
  blue: TeamState;
  red: TeamState;
  /** Heroes selected so far on the current turn (for 2-pick turns). */
  pending: string[];
  done: boolean;
}

export function initialState(): DraftState {
  return {
    turnIndex: 0,
    blue: { picks: [], bans: [] },
    red: { picks: [], bans: [] },
    pending: [],
    done: false,
  };
}

export function currentStep(state: DraftState): DraftStep | null {
  if (state.done || state.turnIndex >= DRAFT_SEQUENCE.length) return null;
  return DRAFT_SEQUENCE[state.turnIndex];
}

export function usedHeroIds(state: DraftState): Set<string> {
  return new Set([
    ...state.blue.picks,
    ...state.blue.bans,
    ...state.red.picks,
    ...state.red.bans,
    ...state.pending,
  ]);
}

export function availableHeroes(state: DraftState): Hero[] {
  const used = usedHeroIds(state);
  return HEROES.filter((h) => !used.has(h.id));
}

/** Apply one hero selection. Returns a new state (or the same state if illegal). */
export function selectHero(state: DraftState, heroId: string): DraftState {
  const step = currentStep(state);
  if (!step) return state;
  if (usedHeroIds(state).has(heroId)) return state;
  const team = step.side === 'blue' ? state.blue : state.red;
  const pending = [...state.pending, heroId];
  if (pending.length < step.count) {
    return { ...state, pending };
  }
  const nextTeam: TeamState =
    step.kind === 'ban'
      ? { ...team, bans: [...team.bans, ...pending] }
      : { ...team, picks: [...team.picks, ...pending] };
  const nextIndex = state.turnIndex + 1;
  return {
    turnIndex: nextIndex,
    blue: step.side === 'blue' ? nextTeam : state.blue,
    red: step.side === 'red' ? nextTeam : state.red,
    pending: [],
    done: nextIndex >= DRAFT_SEQUENCE.length,
  };
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export interface ScoreBreakdown {
  total: number;
  roleCoverage: number; // 0–20
  synergy: number; // 0–30
  counter: number; // 0–30
  winCondition: number; // 0–20
  rolesPresent: Role[];
  rolesMissing: Role[];
  synergyPairs: [string, string][];
  counterWins: string[]; // enemy hero ids this team counters
  counterLosses: string[]; // own hero ids the enemy counters
  tags: string[];
}

const ROLES: Role[] = ['Clash Lane', 'Jungle', 'Mid Lane', 'Farm Lane', 'Roam'];

export function scoreTeam(own: string[], enemy: string[]): ScoreBreakdown {
  const ownHeroes = own.map((id) => HERO_MAP[id]).filter(Boolean);
  const enemyHeroes = enemy.map((id) => HERO_MAP[id]).filter(Boolean);

  const rolesPresent = ROLES.filter((r) => ownHeroes.some((h) => h.role === r));
  const rolesMissing = ROLES.filter((r) => !rolesPresent.includes(r));
  const roleCoverage = rolesPresent.length * 4;

  const synergyPairs: [string, string][] = [];
  for (let i = 0; i < ownHeroes.length; i++) {
    for (let j = i + 1; j < ownHeroes.length; j++) {
      const a = ownHeroes[i];
      const b = ownHeroes[j];
      if (a.synergies.includes(b.id) || b.synergies.includes(a.id)) {
        synergyPairs.push([a.id, b.id]);
      }
    }
  }
  const synergy = Math.min(30, synergyPairs.length * 6);

  const counterWins: string[] = [];
  const counterLosses: string[] = [];
  for (const e of enemyHeroes) {
    if (ownHeroes.some((h) => h.counters.includes(e.id))) counterWins.push(e.id);
  }
  for (const o of ownHeroes) {
    if (enemyHeroes.some((h) => h.counters.includes(o.id))) counterLosses.push(o.id);
  }
  const counter = Math.max(
    0,
    Math.min(30, counterWins.length * 6 - counterLosses.length * 3),
  );

  const tags = [...new Set(ownHeroes.flatMap((h) => h.tags))];
  const hasEarly = tags.includes('early');
  const hasLate = tags.includes('late');
  const sharedTagPairs = ownHeroes.reduce((n, h, i) => {
    let c = n;
    for (let j = i + 1; j < ownHeroes.length; j++) {
      c += h.tags.filter((t) => ownHeroes[j].tags.includes(t)).length;
    }
    return c;
  }, 0);
  const winCondition = Math.min(
    20,
    (hasEarly && hasLate ? 10 : hasEarly || hasLate ? 5 : 0) +
      Math.min(10, sharedTagPairs),
  );

  return {
    total: Math.max(0, Math.min(100, roleCoverage + synergy + counter + winCondition)),
    roleCoverage,
    synergy,
    counter,
    winCondition,
    rolesPresent,
    rolesMissing,
    synergyPairs,
    counterWins,
    counterLosses,
    tags,
  };
}

// ---------------------------------------------------------------------------
// Rule-based AI opponent
// ---------------------------------------------------------------------------

/** Rough "meta power" of a hero: how many pool heroes it counters + synergizes with. */
export function heroPower(hero: Hero): number {
  return hero.counters.length * 2 + hero.synergies.length;
}

function scorePickFor(
  candidate: Hero,
  ownPicks: string[],
  enemyPicks: string[],
  ownBans: string[],
): number {
  let s = heroPower(candidate);
  const ownHeroes = ownPicks.map((id) => HERO_MAP[id]);
  const enemyHeroes = enemyPicks.map((id) => HERO_MAP[id]);
  // Prefer filling a missing role.
  if (!ownHeroes.some((h) => h.role === candidate.role)) s += 12;
  // Synergy with teammates.
  for (const h of ownHeroes) {
    if (h.synergies.includes(candidate.id) || candidate.synergies.includes(h.id)) s += 8;
  }
  // Counters an enemy pick.
  for (const h of enemyHeroes) {
    if (candidate.counters.includes(h.id)) s += 9;
    if (h.counters.includes(candidate.id)) s -= 7;
  }
  void ownBans;
  return s;
}

function scoreBanFor(
  candidate: Hero,
  aiPicks: string[],
  enemyPicks: string[],
): number {
  let s = heroPower(candidate);
  // Ban heroes that counter what the AI already picked or plans to pick.
  for (const id of aiPicks) {
    if (candidate.counters.includes(id)) s += 10;
  }
  // Ban heroes that synergize strongly with enemy picks.
  for (const id of enemyPicks) {
    const h = HERO_MAP[id];
    if (h && (h.synergies.includes(candidate.id) || candidate.synergies.includes(id))) {
      s += 6;
    }
  }
  // Ban heroes that counter the AI's likely next role pick.
  if (candidate.counters.length >= 2) s += 2;
  return s;
}

/** Pick the AI's move(s) for the current turn. Returns 1–2 hero ids. */
export function aiChoose(state: DraftState): string[] {
  const step = currentStep(state);
  if (!step) return [];
  const aiTeam = step.side === 'blue' ? state.blue : state.red;
  const enemyTeam = step.side === 'blue' ? state.red : state.blue;
  const available = availableHeroes(state);
  const chosen: string[] = [];
  const taken = new Set<string>();
  for (let n = 0; n < step.count; n++) {
    const pool = available.filter((h) => !taken.has(h.id));
    if (pool.length === 0) break;
    let best: Hero | null = null;
    let bestScore = -Infinity;
    for (const h of pool) {
      const score =
        step.kind === 'ban'
          ? scoreBanFor(h, [...aiTeam.picks, ...chosen], enemyTeam.picks)
          : scorePickFor(
              h,
              [...aiTeam.picks, ...chosen],
              enemyTeam.picks,
              aiTeam.bans,
            );
      if (score > bestScore) {
        bestScore = score;
        best = h;
      }
    }
    if (!best) break;
    chosen.push(best.id);
    taken.add(best.id);
  }
  return chosen;
}
