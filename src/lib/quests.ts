import type { UserData } from './types';
import { addDays, dayKey, fromKey, startOfDay } from './date';
import { dayStats, indexLogs } from './stats';
import { hoursOf } from './sleep';
import { goalProgress } from './finance';
import { noteProgress } from './game';
import { challengeStatus, goalProgress as bigGoalProgress, habitBest } from './goals';

/** Registro feito "na hora": marcado até 45 min depois do horário informado. Registros antigos (sem `rec`) contam. */
export const LIVE_WINDOW = 45 * 60_000;
export const isLive = (l: { at: number; rec?: number }) => l.rec === undefined || Math.abs(l.rec - l.at) <= LIVE_WINDOW;

// ---------------- missões do dia ----------------

export interface MissionDef {
  id: string;
  emoji: string;
  title: string;
  hint: string;
  xp: number;
  /** Só entra no sorteio se fizer sentido para o usuário. */
  available?: (d: UserData) => boolean;
  /** Progresso no dia: [feito, alvo]. */
  progress: (d: UserData, day: Date) => [number, number];
}

const idxCache = new WeakMap<object, ReturnType<typeof indexLogs>>();
/** Índice de registros reaproveitado enquanto a lista não muda. */
export function cachedIndex(logs: UserData['logs']) {
  let idx = idxCache.get(logs);
  if (!idx) idxCache.set(logs, (idx = indexLogs(logs)));
  return idx;
}

const dayRange = (day: Date) => {
  const s = startOfDay(day).getTime();
  return [s, s + 86_400_000] as const;
};
const logsOfDay = (d: UserData, day: Date) => {
  const [s, e] = dayRange(day);
  return d.logs.filter((l) => l.at >= s && l.at < e);
};
const hasRoutine = (d: UserData) => d.activities.some((a) => !a.archivedAt && a.schedule.kind !== 'free');

export const MISSION_XP_BONUS = 30;

export const MISSIONS: MissionDef[] = [
  {
    id: 'live3',
    emoji: '⚡',
    title: 'Marque 3 coisas na hora',
    hint: 'Registre logo depois de fazer (até 45 min), não só à noite.',
    xp: 25,
    available: (d) => d.activities.some((a) => !a.archivedAt),
    progress: (d, day) => [logsOfDay(d, day).filter((l) => l.rec !== undefined && isLive(l)).length, 3],
  },
  {
    id: 'morning',
    emoji: '🌅',
    title: 'Registre algo antes do meio-dia',
    hint: 'Qualquer atividade marcada de manhã, na hora em que fez.',
    xp: 20,
    available: (d) => d.activities.some((a) => !a.archivedAt),
    progress: (d, day) => {
      const noon = startOfDay(day).getTime() + 12 * 3600_000;
      return [logsOfDay(d, day).some((l) => (l.rec ?? l.at) < noon && isLive(l)) ? 1 : 0, 1];
    },
  },
  {
    id: 'day80',
    emoji: '🎯',
    title: 'Complete 80% da rotina',
    hint: 'Some as atividades agendadas do dia.',
    xp: 30,
    available: hasRoutine,
    progress: (d, day) => {
      const s = dayStats(d, day, cachedIndex(d.logs));
      return [Math.min(80, Math.round(s.score * 100)), 80];
    },
  },
  {
    id: 'goals2',
    emoji: '🏁',
    title: 'Bata a meta de 2 atividades',
    hint: 'Ex.: todos os copos de água e o tempo de estudo.',
    xp: 25,
    available: (d) => d.activities.filter((a) => !a.archivedAt && a.schedule.kind !== 'free').length >= 2,
    progress: (d, day) => [Math.min(2, dayStats(d, day, cachedIndex(d.logs)).items.filter((i) => i.scheduled && i.complete).length), 2],
  },
  {
    id: 'sleep',
    emoji: '😴',
    title: 'Registre como foi seu sono',
    hint: 'Toque em "Vou dormir" e em "Acordei".',
    xp: 15,
    progress: (d, day) => {
      const [s, e] = dayRange(day);
      return [d.sleep.some((x) => x.end >= s && x.end < e) ? 1 : 0, 1];
    },
  },
  {
    id: 'money',
    emoji: '💸',
    title: 'Anote uma entrada ou saída',
    hint: 'Controle o dinheiro em Finanças.',
    xp: 15,
    available: (d) => d.finance.txs.length > 0,
    progress: (d, day) => {
      const [s, e] = dayRange(day);
      return [d.finance.txs.some((t) => t.type !== 'adjust' && t.at >= s && t.at < e) ? 1 : 0, 1];
    },
  },
  {
    id: 'checks',
    emoji: '✅',
    title: 'Marque 2 quadradinhos nas notas',
    hint: 'Conclua itens das suas listas.',
    xp: 20,
    available: (d) => d.notes.some((n) => n.blocks.some((b) => b.type === 'check' && !b.doneAt)),
    progress: (d, day) => {
      const [s, e] = dayRange(day);
      let n = 0;
      for (const note of d.notes) for (const b of note.blocks) if (b.type === 'check' && b.doneAt && b.doneAt >= s && b.doneAt < e) n++;
      return [Math.min(n, 2), 2];
    },
  },
  {
    id: 'review',
    emoji: '🌙',
    title: 'Feche o dia',
    hint: 'Diga como foi seu dia em "Fechar o dia".',
    xp: 15,
    progress: (d, day) => [d.reviews.some((r) => r.day === dayKey(day)) ? 1 : 0, 1],
  },
  {
    id: 'chat',
    emoji: '🤖',
    title: 'Fale com o JARVIS',
    hint: 'Pergunte algo ou registre algo pelo chat ou por voz.',
    xp: 10,
    progress: (d, day) => {
      const [s, e] = dayRange(day);
      return [d.chat.some((m) => m.role === 'user' && m.at >= s && m.at < e) ? 1 : 0, 1];
    },
  },
  {
    id: 'spread',
    emoji: '🕒',
    title: 'Registre em 3 horários diferentes',
    hint: 'Manhã, tarde e noite: marque ao longo do dia.',
    xp: 25,
    available: (d) => d.activities.some((a) => !a.archivedAt),
    progress: (d, day) => {
      const periods = new Set(
        logsOfDay(d, day)
          .filter((l) => l.rec !== undefined && isLive(l))
          .map((l) => {
            const h = new Date(l.at).getHours();
            return h < 12 ? 0 : h < 18 ? 1 : 2;
          }),
      );
      return [periods.size, 3];
    },
  },
];

const missionById = new Map(MISSIONS.map((m) => [m.id, m]));

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Sorteia 3 missões para o dia (sempre as mesmas para o mesmo dia). Sempre inclui uma de "marcar na hora". */
/**
 * Missões do dia: as automáticas sorteadas (quantas e quais o usuário escolhe) + as criadas por ele.
 * Personalizadas entram como "c:<id>".
 */
export function pickMissions(d: UserData, day: string): string[] {
  const off = new Set(d.game.disabledMissions ?? []);
  const count = Math.max(0, Math.min(3, d.game.autoMissions ?? 3));
  const pool = MISSIONS.filter((m) => !off.has(m.id) && (!m.available || m.available(d)));
  const ranked = [...pool].sort((a, b) => hash(day + a.id) - hash(day + b.id));
  const live = ranked.find((m) => ['live3', 'morning', 'spread'].includes(m.id));
  const out = live && count > 0 ? [live.id] : [];
  for (const m of ranked) if (out.length < count && !out.includes(m.id)) out.push(m.id);
  for (const c of d.game.customMissions ?? []) out.push(`c:${c.id}`);
  return out;
}

export interface MissionState {
  def: MissionDef;
  done: number;
  target: number;
  complete: boolean;
  /** Missão criada pelo usuário (marca-se à mão). */
  custom?: string;
}

export function missionsFor(d: UserData, day: Date): MissionState[] {
  const key = dayKey(day);
  const ids = d.game.missions?.[key] ?? pickMissions(d, key);
  const checks = d.game.missionChecks?.[key] ?? [];
  const customs = new Map((d.game.customMissions ?? []).map((m) => [m.id, m]));
  const out: MissionState[] = [];
  for (const id of ids) {
    if (id.startsWith('c:')) {
      const c = customs.get(id.slice(2));
      if (!c) continue;
      const done = checks.includes(c.id) ? 1 : 0;
      out.push({ def: { id, emoji: c.emoji, title: c.title, hint: 'Toque para marcar como feita', xp: c.xp, progress: () => [done, 1] }, done, target: 1, complete: done === 1, custom: c.id });
      continue;
    }
    const def = missionById.get(id);
    if (!def) continue;
    const [done, target] = def.progress(d, day);
    out.push({ def, done, target, complete: done >= target });
  }
  return out;
}

/** XP de todas as missões já concluídas (só dias em que as missões foram sorteadas). */
export function missionXp(d: UserData): { xp: number; completed: number; fullDays: number } {
  let xp = 0;
  let completed = 0;
  let fullDays = 0;
  for (const key of Object.keys(d.game.missions ?? {})) {
    const ms = missionsFor(d, fromKey(key));
    const done = ms.filter((m) => m.complete);
    completed += done.length;
    xp += done.reduce((s, m) => s + m.def.xp, 0);
    if (ms.length && done.length === ms.length) {
      fullDays++;
      xp += MISSION_XP_BONUS;
    }
  }
  return { xp, completed, fullDays };
}

// ---------------- conquistas ----------------

export type Tier = 'bronze' | 'prata' | 'ouro';
export const TIER_XP: Record<Tier, number> = { bronze: 30, prata: 75, ouro: 200 };

export interface BadgeDef {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  tier: Tier;
  /** [atual, alvo] */
  progress: (c: BadgeCtx) => [number, number];
}

export interface BadgeCtx {
  d: UserData;
  logs: number;
  liveLogs: number;
  bestStreak: number;
  perfectDays: number;
  goodSleeps: number;
  incomes: number;
  missionsDone: number;
  missionFullDays: number;
  reviews: number;
  baseLevel: number;
  earlyLogs: number;
  timeGoals: number;
  challengesDone: number;
  goalsDone: number;
  habitBestDays: number;
}

export const BADGES: BadgeDef[] = [
  { id: 'first', emoji: '👣', name: 'Primeiro passo', desc: 'Faça seu primeiro registro', tier: 'bronze', progress: (c) => [c.logs, 1] },
  { id: 'logs100', emoji: '💯', name: 'Centenário', desc: '100 registros', tier: 'prata', progress: (c) => [c.logs, 100] },
  { id: 'logs1000', emoji: '🏛️', name: 'Mil registros', desc: '1.000 registros', tier: 'ouro', progress: (c) => [c.logs, 1000] },
  { id: 'live20', emoji: '⚡', name: 'Na hora certa', desc: '20 registros feitos na hora', tier: 'bronze', progress: (c) => [c.liveLogs, 20] },
  { id: 'live200', emoji: '🔋', name: 'Sempre ligado', desc: '200 registros feitos na hora', tier: 'ouro', progress: (c) => [c.liveLogs, 200] },
  { id: 'early', emoji: '🐓', name: 'Madrugador', desc: '10 registros antes das 8h', tier: 'prata', progress: (c) => [c.earlyLogs, 10] },
  { id: 'streak3', emoji: '🔥', name: 'Esquentando', desc: '3 dias seguidos com 80% da rotina', tier: 'bronze', progress: (c) => [c.bestStreak, 3] },
  { id: 'streak7', emoji: '🔥', name: 'Semana de fogo', desc: '7 dias seguidos com 80%', tier: 'prata', progress: (c) => [c.bestStreak, 7] },
  { id: 'streak30', emoji: '☄️', name: 'Imparável', desc: '30 dias seguidos com 80%', tier: 'ouro', progress: (c) => [c.bestStreak, 30] },
  { id: 'perfect1', emoji: '⭐', name: 'Dia perfeito', desc: 'Um dia com 100% da rotina', tier: 'bronze', progress: (c) => [c.perfectDays, 1] },
  { id: 'perfect10', emoji: '🌟', name: 'Perfeccionista', desc: '10 dias com 100%', tier: 'prata', progress: (c) => [c.perfectDays, 10] },
  { id: 'sleep7', emoji: '🛌', name: 'Bem descansado', desc: '7 noites de sono no ideal', tier: 'bronze', progress: (c) => [c.goodSleeps, 7] },
  { id: 'sleep30', emoji: '🌙', name: 'Mestre do sono', desc: '30 noites de sono no ideal', tier: 'ouro', progress: (c) => [c.goodSleeps, 30] },
  { id: 'money1', emoji: '💵', name: 'Primeira grana', desc: 'Registre uma entrada de dinheiro', tier: 'bronze', progress: (c) => [c.incomes, 1] },
  { id: 'money25', emoji: '💰', name: 'Fazendo dinheiro', desc: '25 entradas de dinheiro', tier: 'prata', progress: (c) => [c.incomes, 25] },
  {
    id: 'goal',
    emoji: '🏆',
    name: 'Meta batida',
    desc: 'Alcance sua meta de dinheiro',
    tier: 'ouro',
    progress: (c) => {
      const p = goalProgress(c.d.finance);
      return [p && p.ratio >= 1 ? 1 : 0, 1];
    },
  },
  { id: 'list', emoji: '📋', name: 'Lista zerada', desc: 'Conclua todos os itens de uma nota', tier: 'bronze', progress: (c) => [c.d.notes.some((n) => { const p = noteProgress(n); return p.total > 0 && p.done === p.total; }) ? 1 : 0, 1] },
  { id: 'focus', emoji: '⏱️', name: 'Foco total', desc: 'Bata 5 metas de tempo', tier: 'prata', progress: (c) => [c.timeGoals, 5] },
  { id: 'missions10', emoji: '🎯', name: 'Missionário', desc: 'Conclua 10 missões diárias', tier: 'bronze', progress: (c) => [c.missionsDone, 10] },
  { id: 'missions100', emoji: '🛡️', name: 'Agente especial', desc: 'Conclua 100 missões diárias', tier: 'ouro', progress: (c) => [c.missionsDone, 100] },
  { id: 'fullday', emoji: '🎖️', name: 'Tudo em dia', desc: 'Conclua as 3 missões de um dia', tier: 'prata', progress: (c) => [c.missionFullDays, 1] },
  { id: 'review7', emoji: '📔', name: 'Diário em dia', desc: 'Feche o dia 7 vezes', tier: 'bronze', progress: (c) => [c.reviews, 7] },
  { id: 'review30', emoji: '📚', name: 'Autoconhecimento', desc: 'Feche o dia 30 vezes', tier: 'prata', progress: (c) => [c.reviews, 30] },
  { id: 'shop', emoji: '🎁', name: 'Merecido', desc: 'Troque pontos por uma recompensa', tier: 'bronze', progress: (c) => [c.d.game.redemptions.length, 1] },
  { id: 'challenge1', emoji: '⚔️', name: 'Desafio aceito', desc: 'Cumpra um desafio criado por você', tier: 'prata', progress: (c) => [c.challengesDone, 1] },
  { id: 'challenge5', emoji: '🗡️', name: 'Desafiante', desc: 'Cumpra 5 desafios', tier: 'ouro', progress: (c) => [c.challengesDone, 5] },
  { id: 'bigGoal', emoji: '🧭', name: 'Objetivo alcançado', desc: 'Conclua todas as etapas de uma meta grande', tier: 'ouro', progress: (c) => [c.goalsDone, 1] },
  { id: 'quit7', emoji: '🚭', name: 'Força de vontade', desc: '7 dias sem um hábito que quer largar', tier: 'prata', progress: (c) => [Math.floor(c.habitBestDays), 7] },
  { id: 'quit30', emoji: '🦾', name: 'Livre', desc: '30 dias sem um hábito que quer largar', tier: 'ouro', progress: (c) => [Math.floor(c.habitBestDays), 30] },
  { id: 'level5', emoji: '🥉', name: 'Nível 5', desc: 'Chegue ao nível 5', tier: 'prata', progress: (c) => [c.baseLevel, 5] },
  { id: 'level10', emoji: '🥇', name: 'Nível 10', desc: 'Chegue ao nível 10', tier: 'ouro', progress: (c) => [c.baseLevel, 10] },
];

/** Melhor sequência de dias com ≥80% e quantidade de dias 100%. */
function dayRecords(d: UserData): { best: number; perfect: number } {
  if (!d.activities.length) return { best: 0, perfect: 0 };
  const idx = cachedIndex(d.logs);
  const first = startOfDay(Math.min(...d.activities.map((a) => a.createdAt)));
  const today = startOfDay(new Date());
  let best = 0;
  let cur = 0;
  let perfect = 0;
  for (let day = first, i = 0; day.getTime() <= today.getTime() && i < 1500; day = addDays(day, 1), i++) {
    const s = dayStats(d, day, idx);
    if (!s.planned) continue;
    if (s.score >= 0.999) perfect++;
    if (s.score >= 0.8) best = Math.max(best, ++cur);
    else if (day.getTime() !== today.getTime()) cur = 0;
  }
  return { best, perfect };
}

export function badgeCtx(d: UserData, baseLevel: number, missions = missionXp(d)): BadgeCtx {
  const rec = dayRecords(d);
  const acts = new Map(d.activities.map((a) => [a.id, a]));
  // metas de tempo batidas (atividade+dia com minutos ≥ meta)
  const mins = new Map<string, number>();
  for (const l of d.logs) {
    const a = acts.get(l.activityId);
    if (a?.goalKind !== 'minutes') continue;
    const k = `${a.id}|${dayKey(l.at)}`;
    mins.set(k, (mins.get(k) ?? 0) + (l.minutes ?? 0));
  }
  const timeGoals = [...mins.entries()].filter(([k, m]) => m >= (acts.get(k.split('|')[0])?.goal ?? Infinity)).length;
  return {
    d,
    logs: d.logs.length,
    liveLogs: d.logs.filter((l) => l.rec !== undefined && isLive(l)).length,
    earlyLogs: d.logs.filter((l) => new Date(l.at).getHours() < 8 && isLive(l)).length,
    bestStreak: rec.best,
    perfectDays: rec.perfect,
    goodSleeps: d.sleep.filter((s) => {
      const h = hoursOf(s);
      return h >= 7 && h <= 9.5;
    }).length,
    incomes: d.finance.txs.filter((t) => t.type === 'in').length,
    missionsDone: missions.completed,
    missionFullDays: missions.fullDays,
    reviews: d.reviews.length,
    baseLevel,
    timeGoals,
    challengesDone: d.challenges.filter((c) => challengeStatus(c) === 'done').length,
    goalsDone: d.goals.filter((g) => bigGoalProgress(g).complete).length,
    habitBestDays: Math.max(0, ...d.habits.map((h) => habitBest(h) / 86_400_000)),
  };
}

export interface BadgeState {
  def: BadgeDef;
  done: number;
  target: number;
  unlocked: boolean;
}

export function badgeStates(c: BadgeCtx): BadgeState[] {
  return BADGES.map((def) => {
    const [done, target] = def.progress(c);
    return { def, done: Math.min(done, target), target, unlocked: done >= target };
  });
}

// ---------------- humor ----------------
export const MOODS = [
  { v: 1, emoji: '😫', label: 'Péssimo' },
  { v: 2, emoji: '😕', label: 'Ruim' },
  { v: 3, emoji: '😐', label: 'Normal' },
  { v: 4, emoji: '🙂', label: 'Bom' },
  { v: 5, emoji: '🤩', label: 'Ótimo' },
];
export const moodOf = (v: number) => MOODS.find((m) => m.v === v) ?? MOODS[2];
export const REVIEW_XP = 15;
