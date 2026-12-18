import type { Challenge, LongGoal, QuitHabit, UserData } from './types';
import { dayKey } from './date';

// ---------------- desafios ----------------

/** Progresso do desafio: dias marcados (daily) ou soma das quantidades (count). */
export function challengeProgress(c: Challenge): number {
  if (c.kind === 'daily') return new Set(c.marks.map((m) => dayKey(m.at))).size;
  return c.marks.reduce((s, m) => s + m.n, 0);
}

export const challengeMarkedToday = (c: Challenge) => c.marks.some((m) => dayKey(m.at) === dayKey(Date.now()));

export type ChallengeStatus = 'active' | 'done' | 'expired';
export function challengeStatus(c: Challenge, now = Date.now()): ChallengeStatus {
  if (c.doneAt || challengeProgress(c) >= c.target) return 'done';
  if (c.end && dayKey(now) > c.end) return 'expired';
  return 'active';
}

/** Dias que faltam até o prazo (inclui hoje). */
export function daysLeft(end: string | undefined, now = Date.now()): number | undefined {
  if (!end) return undefined;
  const [y, m, d] = end.split('-').map(Number);
  const endT = new Date(y, m - 1, d).getTime();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((endT - today.getTime()) / 86_400_000) + 1;
}

// ---------------- hábitos para largar ----------------

export const HABIT_MILESTONES: { days: number; xp: number; label: string }[] = [
  { days: 1, xp: 10, label: '1 dia' },
  { days: 3, xp: 15, label: '3 dias' },
  { days: 7, xp: 30, label: '1 semana' },
  { days: 14, xp: 40, label: '2 semanas' },
  { days: 30, xp: 80, label: '1 mês' },
  { days: 60, xp: 100, label: '2 meses' },
  { days: 90, xp: 150, label: '3 meses' },
  { days: 180, xp: 250, label: '6 meses' },
  { days: 365, xp: 500, label: '1 ano' },
];

/** Desde quando está limpo agora (início ou última recaída). */
export const habitSince = (h: QuitHabit) => Math.max(h.start, ...h.slips);

/** Maior sequência (em ms), contando a atual. */
export function habitBest(h: QuitHabit, now = Date.now()): number {
  const points = [h.start, ...h.slips.filter((s) => s >= h.start).sort((a, b) => a - b), now];
  let best = 0;
  for (let i = 1; i < points.length; i++) best = Math.max(best, points[i] - points[i - 1]);
  return best;
}

export function nextMilestone(h: QuitHabit, now = Date.now()) {
  const days = (now - habitSince(h)) / 86_400_000;
  return HABIT_MILESTONES.find((m) => m.days > days);
}

/** XP de marcos atingidos (pela maior sequência, para recaídas não gerarem pontos repetidos). */
export function habitXp(h: QuitHabit, now = Date.now()): number {
  const best = habitBest(h, now) / 86_400_000;
  return HABIT_MILESTONES.filter((m) => best >= m.days).reduce((s, m) => s + m.xp, 0);
}

// ---------------- metas grandes ----------------

export function goalProgress(g: LongGoal) {
  const done = g.steps.filter((s) => s.doneAt).length;
  return { done, total: g.steps.length, complete: g.steps.length > 0 && done === g.steps.length };
}

export function goalXp(g: LongGoal): number {
  const p = goalProgress(g);
  return p.done * g.stepXp + (p.complete ? g.bonusXp : 0);
}

/** XP total de desafios, hábitos e metas. */
export function goalsXp(d: UserData): { challenges: number; habits: number; goals: number; total: number } {
  const challenges = d.challenges.filter((c) => challengeStatus(c) === 'done').reduce((s, c) => s + c.xp, 0);
  const habits = d.habits.reduce((s, h) => s + habitXp(h), 0);
  const goals = d.goals.reduce((s, g) => s + goalXp(g), 0);
  return { challenges, habits, goals, total: challenges + habits + goals };
}
