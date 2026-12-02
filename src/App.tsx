import { useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import {
  HEROES,
  aiChoose,
  availableHeroes,
  currentStep,
  initialState,
  scoreTeam,
  selectHero,
  type DraftState,
  type Hero,
  type Role,
  type Side,
} from './lib/draft';
import { coachFeedback } from './lib/coach';

const ROLES: Role[] = ['Clash Lane', 'Jungle', 'Mid Lane', 'Farm Lane', 'Roam'];
const ROLE_SHORT: Record<Role, string> = {
  'Clash Lane': 'CLASH',
  Jungle: 'JGL',
  'Mid Lane': 'MID',
  'Farm Lane': 'FARM',
  Roam: 'ROAM',
};
const ROLE_COLOR: Record<Role, string> = {
  'Clash Lane': '#e5484d',
  Jungle: '#46a758',
  'Mid Lane': '#8e4ec6',
  'Farm Lane': '#f5d90a',
  Roam: '#3e9bff',
};

function HeroTile({
  hero,
  onClick,
  disabled,
  selected,
}: {
  hero: Hero;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      className={`hero-tile${selected ? ' selected' : ''}`}
      style={{ ['--role-color' as string]: ROLE_COLOR[hero.role] }}
      onClick={onClick}
      disabled={disabled}
      title={`${hero.name} — ${hero.role}. ${hero.note}`}
    >
      <span className="hero-initial">{hero.name.charAt(0)}</span>
      <span className="hero-name">{hero.name}</span>
      <span className="hero-role">{ROLE_SHORT[hero.role]}</span>
    </button>
  );
}

function ScoreBar({ label, value, max = 30 }: { label: string; value: number; max?: number }) {
  return (
    <div className="score-row">
      <span className="score-label">{label}</span>
      <div className="score-track">
        <div className="score-fill" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
      <span className="score-value">{value}</span>
    </div>
  );
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [userSide, setUserSide] = useState<Side>('blue');
  const [state, setState] = useState<DraftState>(initialState());
  const [roleFilter, setRoleFilter] = useState<Role | 'All'>('All');
  const [search, setSearch] = useState('');
  const [aiThinking, setAiThinking] = useState(false);
  const lockRef = useRef('');

  const step = currentStep(state);

  // AI auto-plays its own turns.
  useEffect(() => {
    if (!started || !step || state.done || step.side === userSide) {
      setAiThinking(false);
      return;
    }
    const key = `${state.turnIndex}-${state.pending.length}`;
    if (lockRef.current === key) return;
    lockRef.current = key;
    setAiThinking(true);
    const t = setTimeout(() => {
      let s = state;
      for (const id of aiChoose(s)) s = selectHero(s, id);
      setState(s);
      setAiThinking(false);
    }, 900);
    return () => clearTimeout(t);
  }, [state, started, step, userSide]);

  const available = useMemo(() => {
    const list = availableHeroes(state);
    return list.filter(
      (h) =>
        (roleFilter === 'All' || h.role === roleFilter) &&
        h.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [state, roleFilter, search]);

  const blueScore = scoreTeam(state.blue.picks, state.red.picks);
  const redScore = scoreTeam(state.red.picks, state.blue.picks);
  const report = state.done
    ? coachFeedback(state.blue.picks, state.red.picks, userSide)
    : null;

  function start(side: Side) {
    setUserSide(side);
    setState(initialState());
    lockRef.current = '';
    setStarted(true);
  }

  function restart() {
    setState(initialState());
    lockRef.current = '';
    setSearch('');
    setRoleFilter('All');
  }

  function onHeroClick(hero: Hero) {
    if (!step || step.side !== userSide || state.done) return;
    setState((s) => selectHero(s, hero.id));
  }

  const isUserTurn = !!step && step.side === userSide && !state.done;
  const turnText = state.done
    ? 'Draft complete'
    : aiThinking
      ? `AI is thinking… (${step?.label})`
      : isUserTurn
        ? `Your turn — ${step?.label}${step && step.count > 1 ? ` (pick ${state.pending.length + 1} of ${step.count})` : ''}`
        : `${step?.label}`;

  return (
    <div className="app">
      <header className="header">
        <h1>
          Phantom Draft <span>HoK</span>
        </h1>
        <p className="subtitle">
          Honor of Kings 18-step ban/pick simulator — draft against a rule-based AI,
          then get your team-comp score and coach feedback.
        </p>
      </header>

      {!started ? (
        <section className="setup card">
          <h2>Choose your side</h2>
          <p>
            You draft against the AI through all 18 turns: 10 bans (B1–B5 / R1–R5)
            and 8 pick turns for a full 5v5. Live team-comp scores update after
            every pick; the coach breaks down synergy, counters and win condition
            at the end.
          </p>
          <div className="setup-buttons">
            <button type="button" className="btn btn-blue" onClick={() => start('blue')}>
              Play Blue — pick first
            </button>
            <button type="button" className="btn btn-red" onClick={() => start('red')}>
              Play Red — pick second
            </button>
          </div>
          <p className="fineprint">
            40-hero curated pool (8 per role) · rule-based AI opponent · scores are
            computed from synergy, counter and role data in the pool — no account,
            no API key, no cost.
          </p>
        </section>
      ) : (
        <>
          <div className="turn-banner">
            <span className="turn-pill">Turn {state.done ? 18 : (step?.turn ?? 18)} / 18</span>
            <span className="turn-text">{turnText}</span>
            <button type="button" className="btn btn-ghost" onClick={restart}>
              Restart draft
            </button>
          </div>

          <div className="board">
            <TeamPanel side="blue" state={state} isUser={userSide === 'blue'} score={blueScore.total} />
            <div className="center-col">
              <div className="score-card card">
                <h3>Team-comp score</h3>
                <div className="score-duel">
                  <div className="score-team blue">
                    <span className="score-big">{blueScore.total}</span>
                    <span>Blue</span>
                  </div>
                  <span className="vs">vs</span>
                  <div className="score-team red">
                    <span className="score-big">{redScore.total}</span>
                    <span>Red</span>
                  </div>
                </div>
                <ScoreBar label="Blue role coverage" value={blueScore.roleCoverage} max={20} />
                <ScoreBar label="Blue synergy" value={blueScore.synergy} />
                <ScoreBar label="Blue counter" value={blueScore.counter} />
                <ScoreBar label="Blue win condition" value={blueScore.winCondition} max={20} />
                <ScoreBar label="Red role coverage" value={redScore.roleCoverage} max={20} />
                <ScoreBar label="Red synergy" value={redScore.synergy} />
                <ScoreBar label="Red counter" value={redScore.counter} />
                <ScoreBar label="Red win condition" value={redScore.winCondition} max={20} />
                <p className="fineprint">
                  {blueScore.rolesMissing.length === 0
                    ? 'Blue: all roles covered.'
                    : `Blue missing: ${blueScore.rolesMissing.join(', ')}.`}{' '}
                  {redScore.rolesMissing.length === 0
                    ? 'Red: all roles covered.'
                    : `Red missing: ${redScore.rolesMissing.join(', ')}.`}
                </p>
              </div>

              {report && (
                <div className="coach-card card">
                  <h3>Coach feedback</h3>
                  <p className="verdict">{report.verdict}</p>
                  <p className="wincon">
                    <strong>Win condition:</strong> {report.winCondition}
                  </p>
                  <ul>
                    {report.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  <button type="button" className="btn btn-gold" onClick={restart}>
                    Draft again
                  </button>
                </div>
              )}
            </div>
            <TeamPanel side="red" state={state} isUser={userSide === 'red'} score={redScore.total} />
          </div>

          {!state.done && (
            <section className="picker card">
              <div className="picker-controls">
                <div className="role-filters">
                  {(['All', ...ROLES] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`chip${roleFilter === r ? ' active' : ''}`}
                      onClick={() => setRoleFilter(r)}
                    >
                      {r === 'All' ? 'All roles' : ROLE_SHORT[r]}
                    </button>
                  ))}
                </div>
                <input
                  className="search"
                  type="search"
                  placeholder="Search hero…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="hero-grid">
                {available.map((h) => (
                  <HeroTile
                    key={h.id}
                    hero={h}
                    onClick={() => onHeroClick(h)}
                    disabled={!isUserTurn}
                    selected={state.pending.includes(h.id)}
                  />
                ))}
                {available.length === 0 && (
                  <p className="empty">No heroes match this filter.</p>
                )}
              </div>
              <p className="fineprint">
                {isUserTurn
                  ? 'Click a hero to select it. Banned or picked heroes disappear from the pool.'
                  : aiThinking
                    ? 'Waiting for the AI…'
                    : 'Draft finished — see the coach feedback above.'}
              </p>
            </section>
          )}
        </>
      )}

      <footer className="footer">
        Phantom Draft HoK · Kiroween 2026 (Frankenstein) · Built with Kiro (spec-driven)
        · Hero data is a curated 40-hero pool for the hackathon build.
      </footer>
    </div>
  );
}

function TeamPanel({
  side,
  state,
  isUser,
  score,
}: {
  side: Side;
  state: DraftState;
  isUser: boolean;
  score: number;
}) {
  const team = side === 'blue' ? state.blue : state.red;
  const slots = [0, 1, 2, 3, 4];
  return (
    <div className={`team-panel card ${side}`}>
      <h3>
        {side === 'blue' ? 'Blue' : 'Red'} {isUser ? '(You)' : '(AI)'} · {score}
      </h3>
      <div className="slots">
        {slots.map((i) => {
          const id = team.picks[i];
          const hero = id ? HEROES.find((h) => h.id === id) : undefined;
          return (
            <div key={i} className="slot pick-slot">
              {hero ? (
                <>
                  <span className="slot-initial">{hero.name.charAt(0)}</span>
                  <span className="slot-name">{hero.name}</span>
                  <span className="slot-role">{ROLE_SHORT[hero.role]}</span>
                </>
              ) : (
                <span className="slot-empty">Pick {i + 1}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="bans">
        <span className="bans-label">Bans</span>
        <div className="ban-slots">
          {slots.map((i) => {
            const id = team.bans[i];
            const hero = id ? HEROES.find((h) => h.id === id) : undefined;
            return (
              <div key={i} className="slot ban-slot" title={hero?.name ?? `Ban ${i + 1}`}>
                {hero ? hero.name.charAt(0) : '—'}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
