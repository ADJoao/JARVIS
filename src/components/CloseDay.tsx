import { useMemo, useState } from 'react';
import { store, useData } from '../lib/storage';
import { dayStats, logsOn } from '../lib/stats';
import { dayKey, fmtLongDate, fmtMinutes, startOfDay, timeToMinutes } from '../lib/date';
import { cachedIndex, MOODS, REVIEW_XP } from '../lib/quests';
import { nextTimeFor } from '../lib/times';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { MissionsCard } from './Missions';
import type { Activity } from '../lib/types';

type When = 'rotina' | 'manha' | 'tarde' | 'noite' | 'agora';
const WHEN: { id: When; label: string; hour?: number }[] = [
  { id: 'rotina', label: '🗓️ Horário da rotina' },
  { id: 'manha', label: '🌅 Manhã', hour: 9 },
  { id: 'tarde', label: '☀️ Tarde', hour: 15 },
  { id: 'noite', label: '🌙 Noite', hour: 20 },
  { id: 'agora', label: '⏱️ Agora' },
];

/** Fechar o dia: marca tudo de uma vez (com horário aproximado), escolhe o humor e ganha XP. */
export function CloseDay({ onClose }: { onClose: () => void }) {
  const data = useData();
  const today = useMemo(() => startOfDay(new Date()), []);
  const key = dayKey(today);
  const idx = cachedIndex(data.logs);
  const day = dayStats(data, today, idx);
  const extra = data.activities.filter((a) => !a.archivedAt && a.schedule.kind === 'free' && !day.items.some((i) => i.activity.id === a.id));
  const rows: { a: Activity; count: number }[] = [...day.items.map((i) => ({ a: i.activity, count: i.count })), ...extra.map((a) => ({ a, count: 0 }))];
  const existing = data.reviews.find((r) => r.day === key);
  const [mood, setMood] = useState<number | undefined>(existing?.mood);
  const [note, setNote] = useState(existing?.note ?? '');
  const [when, setWhen] = useState<When>('rotina');
  const [saved, setSaved] = useState(false);

  const timeFor = (a: Activity, doneCount: number): number => {
    const now = Date.now();
    const at = (h: number, m = 0) => Math.min(now, today.getTime() + (h * 60 + m) * 60_000);
    const w = WHEN.find((x) => x.id === when)!;
    if (w.hour !== undefined) return at(w.hour);
    if (when === 'rotina') {
      const t = nextTimeFor(a, doneCount);
      if (t) return at(0, timeToMinutes(t));
    }
    return now;
  };

  const add = (a: Activity, count: number) => {
    const at = timeFor(a, count);
    if (a.goalKind === 'minutes') store.addLog(a.id, at, 30);
    else store.addLog(a.id, at);
    navigator.vibrate?.(12);
  };
  const remove = (a: Activity) => {
    const list = logsOn(idx, a.id, today);
    const last = list.reduce<(typeof list)[number] | undefined>((m, l) => (!m || l.at > m.at ? l : m), undefined);
    if (last) store.removeLog(last.id);
  };

  if (saved) {
    const m = MOODS.find((x) => x.v === mood);
    return (
      <Sheet title="Dia fechado" onClose={onClose}>
        <div className="empty">
          <div className="empty-emoji">{m?.emoji ?? '🌙'}</div>
          <p>
            <strong>Dia fechado!</strong> +{REVIEW_XP} XP
          </p>
          <p className="small muted">
            Você completou {Math.round(day.score * 100)}% da rotina hoje. Amanhã tente marcar as coisas na hora: missões de "marcar na hora" valem mais XP. ⚡
          </p>
        </div>
        <MissionsCard compact noEdit />
        <button className="btn primary block" onClick={onClose}>
          Boa noite! 🌙
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet title="Fechar o dia" onClose={onClose}>
      <p className="small muted cap" style={{ margin: 0 }}>
        {fmtLongDate(today)} · {Math.round(day.score * 100)}% da rotina
      </p>

      <p className="field-label">Quando você fez? (para o horário ficar certo)</p>
      <div className="when-row">
        {WHEN.map((w) => (
          <button key={w.id} className={`chip ${when === w.id ? 'on' : ''}`} onClick={() => setWhen(w.id)}>
            {w.label}
          </button>
        ))}
      </div>

      <p className="field-label">O que você fez hoje</p>
      {rows.length === 0 ? (
        <p className="small muted">Você ainda não tem atividades. Crie algumas em "Todas as rotinas".</p>
      ) : (
        <div className="stack">
          {rows.map(({ a, count }) => {
            const ok = count >= a.goal;
            const isTime = a.goalKind === 'minutes';
            return (
              <div key={a.id} className="cd-row glass">
                <span style={{ fontSize: 22 }}>{a.emoji}</span>
                <span style={{ minWidth: 0 }}>
                  <span className="cd-name d-block">{a.name}</span>
                  <span className="tiny muted">{isTime ? `meta ${fmtMinutes(a.goal)} · +30 min por toque` : a.schedule.kind === 'free' ? 'sem meta' : `meta ${a.goal}`}</span>
                </span>
                <span className="cd-count">
                  <button className="cd-step" onClick={() => remove(a)} disabled={!count} aria-label={`Tirar um registro de ${a.name}`}>
                    <Icon name="minus" size={16} />
                  </button>
                  <span className={`num ${ok && a.schedule.kind !== 'free' ? 'ok' : ''}`}>{isTime ? fmtMinutes(count) : count}</span>
                  <button className="cd-step plus" onClick={() => add(a, count)} aria-label={`Marcar ${a.name}`}>
                    <Icon name="plus" size={16} />
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <p className="field-label">Como foi seu dia?</p>
      <div className="mood-row">
        {MOODS.map((m) => (
          <button key={m.v} className={`mood-btn ${mood === m.v ? 'on' : ''}`} onClick={() => setMood(m.v)}>
            <span>{m.emoji}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>
      <textarea className="input" rows={2} placeholder="Algo que queira lembrar deste dia? (opcional)" value={note} onChange={(e) => setNote(e.target.value)} />

      <MissionsCard compact noEdit />

      <button
        className="btn primary block"
        disabled={!mood}
        onClick={() => {
          store.saveReview(key, mood!, note);
          setSaved(true);
        }}
      >
        {existing ? 'Atualizar o dia' : `Fechar o dia (+${REVIEW_XP} XP)`}
      </button>
      {!mood && <p className="tiny muted center">Escolha como foi seu dia para fechar.</p>}
    </Sheet>
  );
}
