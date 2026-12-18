import { useSyncExternalStore } from 'react';
import type { Activity, Challenge, CustomMission, DayReview, Finance, LongGoal, MoneyCategory, QuitHabit, Game, LogEntry, MoneyTx, Note, Reward, Settings, SleepEntry, UserData } from './types';
import { DEFAULT_GAME } from './game';
import { DEFAULT_FINANCE, balance } from './finance';
import { dayKey as dayKeyOf } from './date';

export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const DEFAULT_SETTINGS: Settings = {
  wallpaper: 'aurora',
  aiEnabled: false,
  apiKey: '',
  model: 'claude-opus-5-5',
  notifications: true,
  voiceReplies: false,
  discreet: false,
  sleepGoal: 8,
  bedtime: '23:00',
  bedtimeReminder: false,
  font: 'apple',
  accent: 'azul',
  glass: 'glass',
  corners: 'normal',
  textSize: 'normal',
  reduceMotion: false,
  closeDayReminder: false,
  closeDayTime: '21:30',
};

const emptyData = (): UserData => ({
  version: 1,
  activities: [],
  logs: [],
  chat: [],
  sleep: [],
  finance: DEFAULT_FINANCE(),
  notes: [],
  reviews: [],
  challenges: [],
  habits: [],
  goals: [],
  game: DEFAULT_GAME(),
  settings: { ...DEFAULT_SETTINGS },
});

/** Completa dados antigos/backup com os campos novos. */
function migrate(parsed: Partial<UserData>): UserData {
  const base = emptyData();
  return {
    ...base,
    ...parsed,
    finance: { ...DEFAULT_FINANCE(), ...parsed.finance },
    notes: parsed.notes ?? [],
    reviews: parsed.reviews ?? [],
    challenges: parsed.challenges ?? [],
    habits: parsed.habits ?? [],
    goals: parsed.goals ?? [],
    game: { ...DEFAULT_GAME(), ...parsed.game, xp: { ...DEFAULT_GAME().xp, ...parsed.game?.xp } },
    settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
  } as UserData;
}

const dataKey = (userId: string) => `jarvis.data.${userId}`;

/**
 * Armazenamento simples por usuário. Cada conta tem seus próprios dados,
 * guardados somente neste aparelho.
 */
class Store {
  private userId: string | null = null;
  private data: UserData = emptyData();
  private listeners = new Set<() => void>();

  load(userId: string) {
    this.userId = userId;
    try {
      const raw = localStorage.getItem(dataKey(userId));
      const parsed = raw ? (JSON.parse(raw) as UserData) : emptyData();
      this.data = migrate(parsed);
    } catch {
      this.data = emptyData();
    }
    this.emit();
  }

  unload() {
    this.userId = null;
    this.data = emptyData();
    this.emit();
  }

  get = () => this.data;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  update(fn: (d: UserData) => UserData) {
    this.data = fn(this.data);
    try {
      if (this.userId) localStorage.setItem(dataKey(this.userId), JSON.stringify(this.data));
    } catch (e) {
      console.warn('Não foi possível salvar os dados', e);
    }
    this.emit();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  // ---- atalhos ----
  saveActivity(a: Activity) {
    this.update((d) => {
      const exists = d.activities.some((x) => x.id === a.id);
      return {
        ...d,
        activities: exists ? d.activities.map((x) => (x.id === a.id ? a : x)) : [...d.activities, a],
      };
    });
  }

  archiveActivity(id: string) {
    this.update((d) => ({
      ...d,
      activities: d.activities.map((a) => (a.id === id ? { ...a, archivedAt: Date.now() } : a)),
    }));
  }

  restoreActivity(id: string) {
    this.update((d) => ({
      ...d,
      activities: d.activities.map((a) => (a.id === id ? { ...a, archivedAt: undefined } : a)),
    }));
  }

  deleteActivity(id: string) {
    this.update((d) => ({
      ...d,
      activities: d.activities.filter((a) => a.id !== id),
      logs: d.logs.filter((l) => l.activityId !== id),
    }));
  }

  addLog(activityId: string, at = Date.now(), minutes?: number): LogEntry {
    const rec = Date.now();
    const log: LogEntry = minutes ? { id: uid(), activityId, at, minutes, rec } : { id: uid(), activityId, at, rec };
    this.update((d) => ({ ...d, logs: [...d.logs, log] }));
    return log;
  }

  removeLog(id: string) {
    this.update((d) => ({ ...d, logs: d.logs.filter((l) => l.id !== id) }));
  }

  // ---- sono ----
  startSleep(at = Date.now()) {
    this.update((d) => ({ ...d, sleepingSince: at }));
  }

  cancelSleep() {
    this.update((d) => ({ ...d, sleepingSince: undefined }));
  }

  /** Registra uma noite de sono (e encerra o "Vou dormir" em andamento). */
  /** Motivo para não aceitar uma noite (ou undefined se estiver ok). */
  sleepProblem(start: number, end: number, ignoreId?: string): string | undefined {
    if (end <= start) return 'O horário de acordar precisa ser depois do de dormir.';
    if (end - start > 20 * 3600_000) return 'Mais de 20 horas de sono? Confira os horários.';
    if (end > Date.now() + 60_000) return 'O horário de acordar ainda não chegou.';
    if (this.data.sleep.some((s) => s.id !== ignoreId && start < s.end && end > s.start)) return 'Esse horário se sobrepõe a outra noite já registrada.';
    return undefined;
  }

  addSleep(start: number, end: number, quality?: number): SleepEntry | undefined {
    if (this.sleepProblem(start, end)) return undefined;
    const entry = { id: uid(), start, end, quality };
    this.update((d) => ({
      ...d,
      sleepingSince: undefined,
      sleep: [...d.sleep, entry].sort((a, b) => a.start - b.start),
    }));
    return entry;
  }

  /** Corrige os horários de uma noite já registrada. */
  replaceSleep(id: string, start: number, end: number, quality?: number): boolean {
    if (this.sleepProblem(start, end, id)) return false;
    this.update((d) => ({
      ...d,
      sleep: d.sleep.map((s) => (s.id === id ? { ...s, start, end, quality } : s)).sort((a, b) => a.start - b.start),
    }));
    return true;
  }

  updateSleep(id: string, patch: Partial<SleepEntry>) {
    this.update((d) => ({ ...d, sleep: d.sleep.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  }

  removeSleep(id: string) {
    this.update((d) => ({ ...d, sleep: d.sleep.filter((s) => s.id !== id) }));
  }

  // ---- finanças ----
  addTx(type: MoneyTx['type'], amount: number, note?: string, at = Date.now(), category?: string): MoneyTx {
    const tx: MoneyTx = { id: uid(), type, amount, note: note?.trim() || undefined, at };
    if (category) tx.category = category;
    this.update((d) => ({ ...d, finance: { ...d.finance, txs: [...d.finance.txs, tx] } }));
    return tx;
  }

  /** Corrige o saldo para um valor exato (gera uma "correção" que não conta como faturamento). */
  setBalance(cents: number) {
    const diff = cents - balance(this.data.finance);
    if (diff) this.addTx('adjust', diff, 'Saldo ajustado');
  }

  removeTx(id: string) {
    this.update((d) => ({ ...d, finance: { ...d.finance, txs: d.finance.txs.filter((t) => t.id !== id) } }));
  }

  addExpected(name: string, amount: number, label?: string) {
    const e = { id: uid(), name: name.trim() || 'Venda', amount, label, createdAt: Date.now() };
    this.update((d) => ({ ...d, finance: { ...d.finance, expected: [...(d.finance.expected ?? []), e] } }));
    return e;
  }

  removeExpected(id: string) {
    this.update((d) => ({ ...d, finance: { ...d.finance, expected: (d.finance.expected ?? []).filter((e) => e.id !== id) } }));
  }

  /** O dinheiro previsto entrou: vira uma entrada de verdade (com o valor real) e sai da lista. */
  receiveExpected(id: string, amount: number): MoneyTx | undefined {
    const e = (this.data.finance.expected ?? []).find((x) => x.id === id);
    if (!e) return undefined;
    this.removeExpected(id);
    return this.addTx('in', amount, e.name);
  }

  setFinance(patch: Partial<Finance>) {
    this.update((d) => ({ ...d, finance: { ...d.finance, ...patch } }));
  }

  // ---- notas ----
  saveNote(n: Note) {
    const note = { ...n, updatedAt: Date.now() };
    this.update((d) => ({
      ...d,
      notes: d.notes.some((x) => x.id === n.id) ? d.notes.map((x) => (x.id === n.id ? note : x)) : [note, ...d.notes],
    }));
  }

  deleteNote(id: string) {
    this.update((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }));
  }

  saveCategory(c: MoneyCategory) {
    this.update((d) => {
      const list = d.finance.categories ?? [];
      const categories = list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [...list, c];
      return { ...d, finance: { ...d.finance, categories } };
    });
  }

  deleteCategory(id: string) {
    this.update((d) => ({
      ...d,
      finance: {
        ...d.finance,
        categories: (d.finance.categories ?? []).filter((c) => c.id !== id),
        txs: d.finance.txs.map((t) => (t.category === id ? { ...t, category: undefined } : t)),
      },
    }));
  }

  setTxCategory(id: string, category?: string) {
    this.update((d) => ({ ...d, finance: { ...d.finance, txs: d.finance.txs.map((t) => (t.id === id ? { ...t, category } : t)) } }));
  }

  // ---- desafios, hábitos e metas ----
  saveChallenge(c: Challenge) {
    this.update((d) => ({ ...d, challenges: upsert(d.challenges, c) }));
  }
  deleteChallenge(id: string) {
    this.update((d) => ({ ...d, challenges: d.challenges.filter((c) => c.id !== id) }));
  }
  saveHabit(h: QuitHabit) {
    this.update((d) => ({ ...d, habits: upsert(d.habits, h) }));
  }
  deleteHabit(id: string) {
    this.update((d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) }));
  }
  saveGoal(g: LongGoal) {
    this.update((d) => ({ ...d, goals: upsert(d.goals, g) }));
  }
  deleteGoal(id: string) {
    this.update((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) }));
  }

  // ---- missões personalizadas ----
  saveCustomMission(m: CustomMission) {
    this.update((d) => {
      const list = d.game.customMissions ?? [];
      const isNew = !list.some((x) => x.id === m.id);
      const today = dayKeyOf(Date.now());
      const missions = { ...d.game.missions };
      // missão nova já aparece hoje
      if (isNew && missions[today]) missions[today] = [...missions[today], `c:${m.id}`];
      return { ...d, game: { ...d.game, missions, customMissions: isNew ? [...list, m] : list.map((x) => (x.id === m.id ? m : x)) } };
    });
  }
  deleteCustomMission(id: string) {
    this.update((d) => ({ ...d, game: { ...d.game, customMissions: (d.game.customMissions ?? []).filter((m) => m.id !== id) } }));
  }
  toggleMissionCheck(day: string, id: string) {
    this.update((d) => {
      const cur = d.game.missionChecks?.[day] ?? [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return { ...d, game: { ...d.game, missionChecks: { ...d.game.missionChecks, [day]: next } } };
    });
  }
  /** Refaz o sorteio das missões automáticas de hoje (após mudar as preferências). */
  resetMissions(day: string, ids: string[]) {
    this.update((d) => ({ ...d, game: { ...d.game, missions: { ...d.game.missions, [day]: ids } } }));
  }

  // ---- fechar o dia ----
  saveReview(day: string, mood: number, note?: string) {
    const r: DayReview = { id: uid(), day, mood, note: note?.trim() || undefined, at: Date.now() };
    this.update((d) => ({ ...d, reviews: [...d.reviews.filter((x) => x.day !== day), r] }));
    return r;
  }

  /** Sorteia (uma vez) as missões do dia e guarda, para não mudarem durante o dia. */
  ensureMissions(day: string, ids: string[]) {
    if (this.data.game.missions?.[day]) return;
    this.update((d) => ({ ...d, game: { ...d.game, missions: { ...d.game.missions, [day]: ids } } }));
  }

  // ---- pontos e lojinha ----
  setGame(patch: Partial<Game>) {
    this.update((d) => ({ ...d, game: { ...d.game, ...patch } }));
  }

  saveReward(r: Reward) {
    this.update((d) => ({
      ...d,
      game: {
        ...d.game,
        rewards: d.game.rewards.some((x) => x.id === r.id) ? d.game.rewards.map((x) => (x.id === r.id ? r : x)) : [...d.game.rewards, r],
      },
    }));
  }

  deleteReward(id: string) {
    this.update((d) => ({ ...d, game: { ...d.game, rewards: d.game.rewards.filter((r) => r.id !== id) } }));
  }

  redeem(r: Reward) {
    const red = { id: uid(), rewardId: r.id, name: r.name, emoji: r.emoji, cost: r.cost, message: r.message, at: Date.now() };
    this.update((d) => ({ ...d, game: { ...d.game, redemptions: [...d.game.redemptions, red] } }));
    return red;
  }

  undoRedeem(id: string) {
    this.update((d) => ({ ...d, game: { ...d.game, redemptions: d.game.redemptions.filter((r) => r.id !== id) } }));
  }

  setSettings(patch: Partial<Settings>) {
    this.update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }

  exportJson(): string {
    return JSON.stringify(this.data, null, 2);
  }

  importJson(json: string) {
    const parsed = JSON.parse(json) as UserData;
    if (!Array.isArray(parsed.activities) || !Array.isArray(parsed.logs))
      throw new Error('Arquivo de backup inválido.');
    this.update(() => migrate(parsed));
  }
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}

export const store = new Store();

export function useData(): UserData {
  return useSyncExternalStore(store.subscribe, store.get);
}
