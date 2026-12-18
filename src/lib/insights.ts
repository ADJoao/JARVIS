import type { UserData } from './types';
import { addDays, dayKey, MONTHS, startOfDay, WEEKDAYS_LONG } from './date';
import { dayStats } from './stats';
import { cachedIndex, isLive, moodOf } from './quests';
import { fmtHours, hoursOf, sleepScore } from './sleep';
import { money } from './finance';
import { challengeStatus, habitBest } from './goals';

export interface Insight {
  emoji: string;
  text: string;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Sono da noite que terminou no dia (dia → horas). */
function sleepByDay(d: UserData): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of d.sleep) m.set(dayKey(s.end), hoursOf(s));
  return m;
}

/**
 * Descobertas automáticas a partir dos seus dados (últimos 60 dias).
 * Só aparece uma descoberta quando há dados suficientes dos dois lados da comparação.
 */
export function insights(d: UserData): Insight[] {
  const out: Insight[] = [];
  const idx = cachedIndex(d.logs);
  const today = startOfDay(new Date());
  const days = Array.from({ length: 60 }, (_, i) => addDays(today, -60 + i)); // sem hoje (dia incompleto)
  const stats = days.map((day) => ({ day, key: dayKey(day), s: dayStats(d, day, idx) })).filter((x) => x.s.planned > 0);
  const sleep = sleepByDay(d);
  const moods = new Map(d.reviews.map((r) => [r.day, r.mood]));

  // 1. sono x humor
  {
    const good: number[] = [];
    const bad: number[] = [];
    for (const [k, mood] of moods) {
      const h = sleep.get(k);
      if (h === undefined) continue;
      (h >= 7 ? good : bad).push(mood);
    }
    if (good.length >= 3 && bad.length >= 3) {
      const a = avg(good);
      const b = avg(bad);
      if (Math.abs(a - b) >= 0.3)
        out.push({
          emoji: '😴',
          text:
            a > b
              ? `Nos dias em que você dorme 7h ou mais, seu humor é melhor (${moodOf(Math.round(a)).emoji} contra ${moodOf(Math.round(b)).emoji}).`
              : `Curioso: seu humor tem sido melhor nos dias em que você dorme menos de 7h.`,
        });
    }
  }

  // 2. sono x rotina
  {
    const good: number[] = [];
    const bad: number[] = [];
    for (const x of stats) {
      const h = sleep.get(x.key);
      if (h === undefined) continue;
      (h >= 7 ? good : bad).push(x.s.score);
    }
    if (good.length >= 3 && bad.length >= 3) {
      const a = avg(good);
      const b = avg(bad);
      if (Math.abs(a - b) >= 0.08)
        out.push({
          emoji: '⚡',
          text: a > b ? `Depois de uma noite de 7h ou mais você cumpre ${pct(a)} da rotina; dormindo menos, só ${pct(b)}.` : `Você tem cumprido mais da rotina nos dias em que dorme menos de 7h (${pct(b)} contra ${pct(a)}).`,
        });
    }
  }

  // 3. melhor e pior dia da semana
  if (stats.length >= 14) {
    const byWd = new Map<number, number[]>();
    for (const x of stats) byWd.set(x.day.getDay(), [...(byWd.get(x.day.getDay()) ?? []), x.s.score]);
    const ranked = [...byWd.entries()].filter(([, v]) => v.length >= 2).map(([wd, v]) => ({ wd, a: avg(v) })).sort((a, b) => b.a - a.a);
    if (ranked.length >= 3 && ranked[0].a - ranked[ranked.length - 1].a >= 0.1) {
      const best = ranked[0];
      const worst = ranked[ranked.length - 1];
      out.push({ emoji: '📅', text: `Seu melhor dia é ${WEEKDAYS_LONG[best.wd]} (${pct(best.a)} da rotina). O mais difícil é ${WEEKDAYS_LONG[worst.wd]} (${pct(worst.a)}).` });
    }
  }

  // 4. humor x rotina
  {
    const high: number[] = [];
    const low: number[] = [];
    for (const x of stats) {
      const m = moods.get(x.key);
      if (m === undefined) continue;
      if (x.s.score >= 0.8) high.push(m);
      else if (x.s.score < 0.5) low.push(m);
    }
    if (high.length >= 3 && low.length >= 3 && avg(high) - avg(low) >= 0.3)
      out.push({ emoji: '🙂', text: `Quando você cumpre 80% da rotina, seu humor fica em ${moodOf(Math.round(avg(high))).label.toLowerCase()}; abaixo de 50%, cai para ${moodOf(Math.round(avg(low))).label.toLowerCase()}.` });
  }

  // 5. marcar na hora
  {
    const since = today.getTime() - 14 * 86_400_000;
    const recent = d.logs.filter((l) => l.at >= since && l.rec !== undefined);
    if (recent.length >= 10) {
      const live = recent.filter(isLive).length / recent.length;
      out.push({
        emoji: '⏱️',
        text:
          live >= 0.6
            ? `${pct(live)} dos seus registros das últimas 2 semanas foram feitos na hora. Ótimo!`
            : `Só ${pct(live)} dos seus registros das últimas 2 semanas foram feitos na hora. Marcar logo depois de fazer rende mais XP nas missões.`,
      });
    }
  }

  // 6. atividade mais firme e mais esquecida (30 dias)
  {
    const per = new Map<string, { name: string; emoji: string; planned: number; score: number }>();
    for (const x of stats.slice(-30))
      for (const it of x.s.items) {
        if (!it.scheduled) continue;
        const cur = per.get(it.activity.id) ?? { name: it.activity.name, emoji: it.activity.emoji, planned: 0, score: 0 };
        cur.planned++;
        cur.score += Math.min(1, it.count / it.goal);
        per.set(it.activity.id, cur);
      }
    const list = [...per.values()].filter((p) => p.planned >= 5).map((p) => ({ ...p, r: p.score / p.planned })).sort((a, b) => b.r - a.r);
    if (list.length >= 2 && list[0].r - list[list.length - 1].r >= 0.2) {
      const top = list[0];
      const low = list[list.length - 1];
      out.push({ emoji: '🏆', text: `Seu ponto forte é ${top.emoji} ${top.name} (${pct(top.r)}). O que mais fica para trás é ${low.emoji} ${low.name} (${pct(low.r)}).` });
    }
  }

  // 7. gastos por dia da semana e categoria
  {
    const since = today.getTime() - 60 * 86_400_000;
    const outs = d.finance.txs.filter((t) => t.type === 'out' && t.at >= since);
    if (outs.length >= 8) {
      const byWd = new Array(7).fill(0);
      for (const t of outs) byWd[new Date(t.at).getDay()] += t.amount;
      const total = byWd.reduce((s, v) => s + v, 0);
      const wd = byWd.indexOf(Math.max(...byWd));
      if (byWd[wd] / total >= 0.25) out.push({ emoji: '💸', text: `Você gasta mais às ${WEEKDAYS_LONG[wd]}s: ${pct(byWd[wd] / total)} dos gastos dos últimos 2 meses.` });
      const cats = d.finance.categories ?? [];
      if (cats.length) {
        const byCat = new Map<string, number>();
        for (const t of outs) if (t.category) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
        const top = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
        const c = top && cats.find((x) => x.id === top[0]);
        if (c) out.push({ emoji: c.emoji, text: `Onde mais vai seu dinheiro: ${c.name}, ${money(top[1])} nos últimos 2 meses.` });
      }
    }
  }

  // 8. horário de dormir irregular
  {
    const recent = [...d.sleep].sort((a, b) => b.end - a.end).slice(0, 14);
    if (recent.length >= 7) {
      const bed = recent.map((s) => {
        const t = new Date(s.start);
        const m = t.getHours() * 60 + t.getMinutes();
        return m < 720 ? m + 720 : m - 720;
      });
      const mean = avg(bed);
      const sd = Math.sqrt(avg(bed.map((m) => (m - mean) ** 2)));
      if (sd >= 60) out.push({ emoji: '🕰️', text: `Seu horário de dormir varia bastante (cerca de ${Math.round(sd / 60 * 10) / 10}h para mais ou para menos). Dormir sempre no mesmo horário melhora a nota do sono.` });
      else if (sd <= 30) out.push({ emoji: '🕰️', text: 'Você dorme quase sempre no mesmo horário. Isso ajuda muito na qualidade do sono!' });
    }
  }

  return out;
}

// ---------------- retrospectiva do mês ----------------

export interface MonthRecap {
  title: string;
  start: Date;
  daysCounted: number;
  avgScore: number;
  perfectDays: number;
  bestDay?: { day: Date; score: number };
  logs: number;
  liveRatio?: number;
  topActivity?: { name: string; emoji: string; count: number };
  sleepNights: number;
  sleepAvg?: number;
  sleepScoreAvg?: number;
  goodNights: number;
  income: number;
  spent: number;
  incomes: number;
  topCategory?: { name: string; emoji: string; amount: number };
  moodAvg?: number;
  moodCount: number;
  bestMoodDay?: string;
  challengesDone: number;
  stepsDone: number;
  habitRecords: { name: string; emoji: string; days: number }[];
  checksDone: number;
}

export function monthRecap(d: UserData, year: number, month: number): MonthRecap {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  const s = start.getTime();
  const e = Math.min(end.getTime(), Date.now());
  const inMonth = (t: number) => t >= s && t < e;
  const idx = cachedIndex(d.logs);
  const today = startOfDay(new Date()).getTime();

  const dayList: { day: Date; score: number }[] = [];
  for (let day = start; day.getTime() < end.getTime() && day.getTime() <= today; day = addDays(day, 1)) {
    const st = dayStats(d, day, idx);
    if (st.planned) dayList.push({ day, score: st.score });
  }
  const best = [...dayList].sort((a, b) => b.score - a.score)[0];

  const logs = d.logs.filter((l) => inMonth(l.at));
  const withRec = logs.filter((l) => l.rec !== undefined);
  const counts = new Map<string, number>();
  for (const l of logs) counts.set(l.activityId, (counts.get(l.activityId) ?? 0) + 1);
  const topId = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  const topAct = topId && d.activities.find((a) => a.id === topId[0]);

  const nights = d.sleep.filter((x) => inMonth(x.end));
  const goal = d.settings.sleepGoal;

  const txs = d.finance.txs.filter((t) => inMonth(t.at));
  const outs = txs.filter((t) => t.type === 'out');
  const byCat = new Map<string, number>();
  for (const t of outs) if (t.category) byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
  const topCat = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
  const cat = topCat && (d.finance.categories ?? []).find((c) => c.id === topCat[0]);

  const reviews = d.reviews.filter((r) => {
    const [y, m] = r.day.split('-').map(Number);
    return y === year && m === month + 1;
  });
  const bestMood = [...reviews].sort((a, b) => b.mood - a.mood || b.at - a.at)[0];

  let checksDone = 0;
  for (const n of d.notes) for (const b of n.blocks) if (b.type === 'check' && b.doneAt && inMonth(b.doneAt)) checksDone++;

  return {
    title: `${MONTHS[month]} de ${year}`,
    start,
    daysCounted: dayList.length,
    avgScore: avg(dayList.map((x) => x.score)),
    perfectDays: dayList.filter((x) => x.score >= 0.999).length,
    bestDay: best,
    logs: logs.length,
    liveRatio: withRec.length >= 5 ? withRec.filter(isLive).length / withRec.length : undefined,
    topActivity: topAct ? { name: topAct.name, emoji: topAct.emoji, count: topId[1] } : undefined,
    sleepNights: nights.length,
    sleepAvg: nights.length ? avg(nights.map(hoursOf)) : undefined,
    sleepScoreAvg: nights.length ? avg(nights.map((n) => sleepScore(n, d.sleep, goal).score)) : undefined,
    goodNights: nights.filter((n) => hoursOf(n) >= 7 && hoursOf(n) <= 9.5).length,
    income: txs.filter((t) => t.type === 'in').reduce((sum, t) => sum + t.amount, 0),
    incomes: txs.filter((t) => t.type === 'in').length,
    spent: outs.reduce((sum, t) => sum + t.amount, 0),
    topCategory: cat ? { name: cat.name, emoji: cat.emoji, amount: topCat[1] } : undefined,
    moodAvg: reviews.length ? avg(reviews.map((r) => r.mood)) : undefined,
    moodCount: reviews.length,
    bestMoodDay: bestMood?.day,
    challengesDone: d.challenges.filter((c) => challengeStatus(c) === 'done' && inMonth(c.doneAt ?? c.marks.reduce((m, x) => Math.max(m, x.at), 0))).length,
    stepsDone: d.goals.reduce((sum, g) => sum + g.steps.filter((st) => st.doneAt && inMonth(st.doneAt)).length, 0),
    habitRecords: d.habits.map((h) => ({ name: h.name, emoji: h.emoji, days: Math.floor(habitBest(h) / 86_400_000) })),
    checksDone,
  };
}

/** Texto para compartilhar (WhatsApp etc.). */
export function recapText(r: MonthRecap): string {
  const lines = [`📅 Minha retrospectiva de ${r.title} (JARVIS)`, ''];
  if (r.daysCounted) lines.push(`🎯 Rotina: ${pct(r.avgScore)} em média · ${r.perfectDays} dias perfeitos`);
  lines.push(`✅ ${r.logs} registros`);
  if (r.topActivity) lines.push(`🏆 Mais feito: ${r.topActivity.emoji} ${r.topActivity.name} (${r.topActivity.count}x)`);
  if (r.sleepAvg) lines.push(`😴 Sono: ${fmtHours(r.sleepAvg)} por noite · nota média ${Math.round(r.sleepScoreAvg ?? 0)}`);
  if (r.income || r.spent) lines.push(`💰 Entrou ${money(r.income)} · saiu ${money(r.spent)}`);
  if (r.moodAvg) lines.push(`🙂 Humor médio: ${moodOf(Math.round(r.moodAvg)).emoji} ${moodOf(Math.round(r.moodAvg)).label}`);
  if (r.challengesDone) lines.push(`⚔️ ${r.challengesDone} desafio(s) cumprido(s)`);
  if (r.stepsDone) lines.push(`🧭 ${r.stepsDone} etapa(s) de metas concluída(s)`);
  return lines.join('\n');
}
