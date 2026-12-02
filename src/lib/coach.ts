import { HERO_MAP, scoreTeam, type Side } from './draft';

export interface CoachReport {
  verdict: string;
  bullets: string[];
  winCondition: string;
  suggestedSwap: string | null;
}

function heroName(id: string): string {
  return HERO_MAP[id]?.name ?? id;
}

/**
 * Templated coach feedback, generated purely from the computed draft scores.
 * No live model call — the "AI coach" layer is deterministic explanation
 * of synergy, counter matchup, role coverage and win condition.
 */
export function coachFeedback(
  bluePicks: string[],
  redPicks: string[],
  userSide: Side,
): CoachReport {
  const userPicks = userSide === 'blue' ? bluePicks : redPicks;
  const enemyPicks = userSide === 'blue' ? redPicks : bluePicks;
  const us = scoreTeam(userPicks, enemyPicks);
  const them = scoreTeam(enemyPicks, userPicks);
  const diff = us.total - them.total;

  const verdict =
    diff >= 15
      ? `Strong draft — your comp outscores the AI by ${diff} points. Play to your win condition and the game is yours to lose.`
      : diff >= 5
        ? `Slight edge — your comp leads by ${diff} points. Execution in the early skirmishes decides this one.`
        : diff >= -5
          ? `Even draft — only ${Math.abs(diff)} points apart. The team that plays its win condition cleaner takes it.`
          : diff >= -15
            ? `Uphill draft — the AI leads by ${Math.abs(diff)} points. You will need clean engages and patience.`
            : `Tough draft — the AI leads by ${Math.abs(diff)} points. Avoid fair 5v5s and look for picks.`;

  const bullets: string[] = [];

  // Synergy
  if (us.synergyPairs.length >= 3) {
    const [a, b] = us.synergyPairs[0];
    bullets.push(
      `Synergy: ${heroName(a)} + ${heroName(b)} is your strongest pairing (${us.synergyPairs.length} synergy links across the team). Play around their combined engage.`,
    );
  } else if (us.synergyPairs.length === 0) {
    bullets.push(
      'Synergy: your five heroes barely synergize with each other — the comp is five strong individuals, not a unit. Group early and fight as five to make up for it.',
    );
  } else {
    bullets.push(
      `Synergy: ${us.synergyPairs.length} synergy link(s) in your comp. Decent, but one more paired pick would have tied the team together.`,
    );
  }

  // Counter matchup
  if (us.counterWins.length > us.counterLosses.length) {
    bullets.push(
      `Counter: you counter ${us.counterWins.map(heroName).join(', ')} — your draft wins the matchup on paper. Force fights on your terms.`,
    );
  } else if (us.counterLosses.length > 0) {
    bullets.push(
      `Counter: watch out — the enemy counters ${us.counterLosses.map(heroName).join(', ')}. Keep them safe and never let the enemy engage onto them for free.`,
    );
  } else {
    bullets.push(
      'Counter: no clear counter advantage either way — the draft will be decided by execution, not by picks.',
    );
  }

  // Role coverage
  if (us.rolesMissing.length === 0) {
    bullets.push(
      'Role coverage: all five roles are covered. You have a tool for every phase of the game.',
    );
  } else {
    bullets.push(
      `Role coverage: you are missing ${us.rolesMissing.join(' + ')} — the draft leaves a hole the enemy can exploit. Cover it with vision and safe play.`,
    );
  }

  // Win condition
  const hasEarly = us.tags.includes('early');
  const hasLate = us.tags.includes('late');
  const hasDive = us.tags.includes('dive');
  const hasTeamfight = us.tags.includes('teamfight');
  const winCondition = hasEarly && hasLate
    ? 'Flexible win condition: you can fight early and still scale. Take the early objectives, then group for the late teamfight.'
    : hasEarly
      ? 'Early win condition: your comp peaks early. Invade, take the first objectives, and close before the enemy outscales you.'
      : hasLate
        ? 'Late win condition: your comp scales hard. Play safe early, protect your carries, and win the late teamfights.'
        : hasDive
          ? 'Dive win condition: your comp wants to jump the backline. Engage together — a solo dive is a free death.'
          : hasTeamfight
            ? 'Teamfight win condition: your comp wins grouped 5v5s. Never split, always fight as five.'
            : 'No clear win condition: the draft has no identity. Look for picks and punish enemy mistakes.';

  // Suggested adjustment: find a pool hero that counters an enemy pick and
  // fills a missing role (or just counters the enemy's strongest pick).
  let suggestedSwap: string | null = null;
  const enemyKey = enemyPicks[0];
  if (enemyKey) {
    const candidates = Object.values(HERO_MAP).filter(
      (h) =>
        !userPicks.includes(h.id) &&
        !enemyPicks.includes(h.id) &&
        h.counters.includes(enemyKey),
    );
    const best =
      candidates.find((h) => us.rolesMissing.includes(h.role)) ?? candidates[0];
    if (best) {
      suggestedSwap = `Suggested adjustment: ${best.name} (${best.role}) counters ${heroName(enemyKey)}${us.rolesMissing.includes(best.role) ? ' and fills your missing ' + best.role + ' slot' : ''} — consider it next draft.`;
    }
  }
  if (suggestedSwap) bullets.push(suggestedSwap);

  return { verdict, bullets: bullets.slice(0, 5), winCondition, suggestedSwap };
}
