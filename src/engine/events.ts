// Alertes (2 au maximum), déclencheurs de « Conseil de crise » (quiz), file d'événements.

import { GLOBAL } from './params/global';
import type { AlertCandidate, LevelDef } from './levels/types';
import type { Alert, GameState } from './types';

/** Retient au plus GLOBAL.maxAlerts alertes : critiques d'abord, puis les plus anciennes. Renvoie les nouvelles critiques. */
export function updateAlerts(s: GameState, level: LevelDef, tSim: number): AlertCandidate[] {
  const candidates = level.alerts(s);
  const previous = new Map(s.alerts.map((a) => [a.code, a]));
  const all: Alert[] = candidates.map((c) => ({
    code: c.code,
    severity: c.severity,
    label: c.label,
    since: previous.get(c.code)?.since ?? tSim,
  }));
  all.sort((a, b) => (a.severity === b.severity ? a.since - b.since : a.severity === 'critical' ? -1 : 1));
  s.alerts = all.slice(0, GLOBAL.maxAlerts);
  return candidates.filter((c) => c.severity === 'critical' && !previous.has(c.code));
}

/** Quiz tous les 6 mois de jeu, ou sur une nouvelle alerte critique (au plus un tous les 3 mois). */
export function updateQuiz(s: GameState, level: LevelDef, tSim: number, newCritical: AlertCandidate[]): void {
  const monthsPlayed = tSim + 1;
  const sinceLast = monthsPlayed - s.acc.lastQuizT;
  const first = newCritical[0];
  if (first && sinceLast >= GLOBAL.quizMinGapCritical) {
    s.quizTrigger = { id: `${level.id}-q${monthsPlayed}`, t: monthsPlayed, reason: 'critical', topic: first.code };
    s.acc.lastQuizT = monthsPlayed;
    return;
  }
  if (monthsPlayed % GLOBAL.quizEveryMonths === 0) {
    const topic = s.alerts[0]?.code ?? level.id;
    s.quizTrigger = { id: `${level.id}-q${monthsPlayed}`, t: monthsPlayed, reason: 'periodic', topic };
    s.acc.lastQuizT = monthsPlayed;
  }
}
