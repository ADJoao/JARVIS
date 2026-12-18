import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useData, store } from '../lib/storage';
import { dayStats, indexLogs, lastLog, logsOn, streak } from '../lib/stats';
import { addDays, dayKey, fmtDuration, MONTHS, fmtLongDate, greeting, sameDay, startOfDay, startOfWeek, WEEKDAYS_SHORT } from '../lib/date';
import { Ring } from '../components/Ring';
import { Icon } from '../components/Icon';
import { ActivityCard } from '../components/ActivityCard';
import { SleepCard } from '../components/SleepCard';
import { balance, goalProgress, moneyOrHidden } from '../lib/finance';
import { levelInfo, noteProgress, xpSummary } from '../lib/game';
import { notesForToday } from './Notes';
import { MissionsCard } from '../components/Missions';
import { moodOf, REVIEW_XP } from '../lib/quests';
import { challengeMarkedToday, challengeProgress, challengeStatus, goalProgress as bigGoalProgress, habitSince } from '../lib/goals';
import { GoalCard } from '../components/GoalsView';
import { MonthRecapSheet } from '../components/MonthRecap';
import type { Activity } from '../lib/types';

interface Props {
  userName: string;
  onEdit: (a?: Activity) => void;
  onSettings: () => void;
  onSleep: (rateId?: string) => void;
  onLogs: (activityId: string) => void;
  onCalendar: () => void;
  onFinance: () => void;
  onRoutines: () => void;
  onProgress: () => void;
  onNote: (id: string) => void;
  onCloseDay: () => void;
  onGoals: () => void;
}

function useNow(ms = 30_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function Today({ userName, onEdit, onSettings, onSleep, onLogs, onCalendar, onFinance, onRoutines, onProgress, onNote, onCloseDay, onGoals }: Props) {
  const data = useData();
  const now = useNow();
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const idx = useMemo(() => indexLogs(data.logs), [data.logs]);
  const day = useMemo(() => dayStats(data, selected, idx), [data, selected, idx]);
  const week = useMemo(() => {
    const s = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => dayStats(data, addDays(s, i), idx));
  }, [data, idx]);
  const fire = useMemo(() => streak(data, idx), [data, idx]);

  const xp = useMemo(() => xpSummary(data), [data]);
  const lv = levelInfo(xp.total);
  const todayNotes = notesForToday(data.notes);

  const trackers = data.activities.filter((a) => !a.archivedAt && (a.alertHours || a.schedule.kind === 'free'));
  const isToday = sameDay(selected, new Date());
  const first = userName.split(' ')[0];

  return (
    <div className="screen with-fab">
      <header className="top">
        <div>
          <p className="muted small cap">{fmtLongDate(selected)}</p>
          <h1>
            {greeting()}, <span className="grad-text">{first}</span>
          </h1>
          <button className="level-chip" onClick={onProgress} aria-label="Ver nível e pontos">
            🏅 Nível {lv.level} · <span className="xp-text">⭐ {xp.points.toLocaleString('pt-BR')} pts</span>
            <span className="level-chip-bar">
              <span style={{ width: `${lv.ratio * 100}%` }} />
            </span>
          </button>
        </div>
        <div className="row">
          <button className="icon-btn glass" onClick={onCalendar} aria-label="Abrir agenda do mês">
            <Icon name="calendar" size={20} />
          </button>
          <button className="avatar glass" onClick={onSettings} aria-label="Ajustes">
            {first.slice(0, 1).toUpperCase()}
          </button>
        </div>
      </header>

      <section className="hero glass">
        <Ring value={day.score} size={128} stroke={12}>
          <strong className="ring-value">{Math.round(day.score * 100)}%</strong>
          <span className="muted tiny">{isToday ? 'hoje' : 'no dia'}</span>
        </Ring>
        <div className="hero-info">
          <p className="hero-big">
            {day.completed}
            <span className="muted"> / {day.planned}</span>
          </p>
          <p className="muted small">atividades concluídas</p>
          <div className="pill-row">
            <span className="pill">
              <Icon name="flame" size={14} /> {fire} {fire === 1 ? 'dia' : 'dias'} seguidos
            </span>
          </div>
        </div>
      </section>

      <div className="week-strip">
        {week.map((d) => {
          const on = sameDay(d.date, selected);
          const future = d.date.getTime() > Date.now();
          return (
            <button key={d.date.toISOString()} className={`week-day ${on ? 'on' : ''}`} onClick={() => setSelected(d.date)}>
              <span className="tiny muted">{WEEKDAYS_SHORT[d.date.getDay()]}</span>
              <Ring value={future ? 0 : d.score} size={36} stroke={4}>
                <span className="tiny">{d.date.getDate()}</span>
              </Ring>
            </button>
          );
        })}
      </div>

      {isToday && <MissionsCard compact />}

      {isToday && <CloseDayButton onOpen={onCloseDay} now={now} />}

      {isToday && <RecapBanner />}

      {isToday && <GoalsMini onOpen={onGoals} now={now} />}

      {isToday && <SleepCard now={now} onOpen={onSleep} />}

      {isToday && <MoneyMini onOpen={onFinance} />}

      {trackers.length > 0 && isToday && (
        <>
          <h3 className="section-title">Tempo desde o último</h3>
          <div className="tracker-row scroll-x">
            {trackers.map((a) => {
              const last = lastLog(data, a.id);
              const ms = last ? now - last.at : 0;
              const over = Boolean(a.alertHours && last && ms > a.alertHours * 3600_000);
              const ratio = a.alertHours && last ? Math.min(ms / (a.alertHours * 3600_000), 1) : 0;
              return (
                <div
                  key={a.id}
                  className={`tracker glass ${over ? 'over' : ''}`}
                  style={{ '--c': a.color, '--p': ratio } as CSSProperties}
                  role="button"
                  tabIndex={0}
                  onClick={() => onLogs(a.id)}
                  onKeyDown={(e) => e.key === 'Enter' && onLogs(a.id)}
                >
                  <div className="tracker-top">
                    <span className="tracker-emoji">{a.emoji}</span>
                    <button
                      className="round-btn small"
                      onClick={(e) => {
                        e.stopPropagation();
                        store.addLog(a.id);
                        navigator.vibrate?.(15);
                      }}
                      aria-label={`Registrar ${a.name} agora`}
                    >
                      <Icon name="plus" size={16} stroke={2.5} />
                    </button>
                  </div>
                  <div className="tracker-time">{last ? fmtDuration(ms) : '—'}</div>
                  <div className="tiny muted">{last ? `sem ${a.name.toLowerCase()}` : 'toque e diga quando foi'}</div>
                  {a.alertHours && <div className="tracker-bar" />}
                </div>
              );
            })}
          </div>
        </>
      )}

      {isToday && todayNotes.length > 0 && (
        <>
          <h3 className="section-title">📝 Notas para hoje</h3>
          <div className="stack">
            {todayNotes.map((n) => {
              const p = noteProgress(n);
              return (
                <button key={n.id} className="note-card glass" onClick={() => onNote(n.id)}>
                  <span className="note-emoji">{n.emoji}</span>
                  <span className="note-main">
                    <span className="note-title">{n.title || 'Sem título'}</span>
                    {p.total > 0 && (
                      <>
                        <span className="tiny muted">
                          {p.done}/{p.total} concluídos
                        </span>
                        <span className="meter note-meter">
                          <span style={{ width: `${(p.done / p.total) * 100}%` }} />
                        </span>
                      </>
                    )}
                  </span>
                  <Icon name="right" size={18} />
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="section-head">
        <h3 className="section-title">{isToday ? 'Sua rotina de hoje' : `Rotina de ${fmtLongDate(selected)}`}</h3>
        <button className="link-btn" onClick={onRoutines}>
          Todas as rotinas <Icon name="right" size={14} />
        </button>
      </div>
      {day.items.length === 0 ? (
        <div className="empty glass">
          <div className="empty-emoji">🌤️</div>
          <p>{data.activities.length ? 'Nada agendado para esse dia.' : 'Você ainda não tem atividades.'}</p>
          <button className="btn primary" onClick={() => onEdit()}>
            <Icon name="plus" size={18} /> Criar atividade
          </button>
        </div>
      ) : (
        <div className="stack">
          {day.items.map((it) => (
            <ActivityCard key={it.activity.id} item={it} date={selected} logs={logsOn(idx, it.activity.id, selected)} onEdit={() => onEdit(it.activity)} />
          ))}
        </div>
      )}

      <button className="fab" onClick={() => onEdit()} aria-label="Nova atividade">
        <Icon name="plus" size={28} stroke={2.5} />
      </button>
    </div>
  );
}

 /** Desafios ativos, hábitos para largar e metas fixadas, em versão compacta. */
function GoalsMini({ onOpen, now }: { onOpen: () => void; now: number }) {
  const data = useData();
  const ch = data.challenges.filter((c) => !c.archivedAt && challengeStatus(c, now) === 'active');
  const habits = data.habits.filter((h) => !h.archivedAt);
  const goals = data.goals.filter((g) => !g.archivedAt && g.pinned && !bigGoalProgress(g).complete);
  if (!ch.length && !habits.length && !goals.length) return null;
  return (
    <section className="glass list-card">
      <div className="chart-head">
        <strong>🧭 Metas e desafios</strong>
        <button className="link-btn" onClick={onOpen}>
          Ver tudo <Icon name="right" size={14} />
        </button>
      </div>
      {ch.map((c) => {
        const p = challengeProgress(c);
        const marked = challengeMarkedToday(c);
        return (
          <div key={c.id} className="goal-item">
            <span className="goal-emoji">{c.emoji}</span>
            <span className="goal-main">
              <span className="goal-title">{c.title}</span>
              <span className="mission-bar">
                <span style={{ width: `${Math.min(1, p / c.target) * 100}%` }} />
              </span>
              <span className="tiny muted">
                {p}/{c.target} {c.kind === 'daily' ? 'dias' : c.unit || ''}
              </span>
            </span>
            {c.kind === 'daily' ? (
              <button
                className={`round-btn ${marked ? 'checked' : ''}`}
                disabled={marked}
                aria-label={marked ? 'Já marcado hoje' : `Marcar ${c.title} hoje`}
                onClick={() => {
                  const next = { ...c, marks: [...c.marks, { at: Date.now(), n: 1 }] };
                  if (challengeProgress(next) >= next.target) next.doneAt = Date.now();
                  store.saveChallenge(next);
                }}
              >
                <Icon name="check" size={18} stroke={2.5} />
              </button>
            ) : (
              <button className="round-btn" aria-label={`Somar em ${c.title}`} onClick={onOpen}>
                <Icon name="plus" size={18} stroke={2.5} />
              </button>
            )}
          </div>
        );
      })}
      {habits.map((h) => (
        <div key={h.id} className="goal-item">
          <span className="goal-emoji">{h.emoji}</span>
          <span className="goal-main">
            <span className="goal-title">Sem {h.name.toLowerCase()}</span>
            <span className="small habit-mini">{fmtDuration(now - habitSince(h))}</span>
          </span>
        </div>
      ))}
      {goals.map((g) => (
        <GoalCard key={g.id} g={g} compact />
      ))}
    </section>
  );
}

/** Nos primeiros dias do mês: convite para ver a retrospectiva do mês passado. */
function RecapBanner() {
  const data = useData();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem('jarvis.recapSeen') === recapKey();
    } catch {
      return false;
    }
  });
  const now = new Date();
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const hasData = data.logs.some((l) => l.at >= prev.getTime() && l.at < new Date(now.getFullYear(), now.getMonth(), 1).getTime());
  if (now.getDate() > 5 || !hasData || hidden) return null;
  const close = () => {
    try {
      localStorage.setItem('jarvis.recapSeen', recapKey());
    } catch {
      /* sem armazenamento: só esconde agora */
    }
    setHidden(true);
  };
  return (
    <>
      <button className="close-day-btn glass-strong" onClick={() => setOpen(true)}>
        <span className="cd-emoji">📅</span>
        <span className="cd-main">
          <strong>Sua retrospectiva de {MONTHS[prev.getMonth()]} está pronta</strong>
          <span className="tiny muted">Veja como foi seu mês</span>
        </span>
        <Icon name="right" size={18} />
      </button>
      {open && (
        <MonthRecapSheet
          initial={{ year: prev.getFullYear(), month: prev.getMonth() }}
          onClose={() => {
            setOpen(false);
            close();
          }}
        />
      )}
    </>
  );
}
const recapKey = () => {
  const n = new Date();
  return `${n.getFullYear()}-${n.getMonth()}`;
};

/** Atalho para "Fechar o dia" (fica em destaque à noite). */
function CloseDayButton({ onOpen, now }: { onOpen: () => void; now: number }) {
  const reviews = useData().reviews;
  const r = reviews.find((x) => x.day === dayKey(now));
  const evening = new Date(now).getHours() >= 18;
  return (
    <button className={`close-day-btn ${evening && !r ? 'glass-strong' : 'glass'}`} onClick={onOpen}>
      <span className="cd-emoji">{r ? moodOf(r.mood).emoji : '🌙'}</span>
      <span className="cd-main">
        <strong>{r ? 'Dia fechado' : 'Fechar o dia'}</strong>
        <span className="tiny muted">
          {r ? `Humor: ${moodOf(r.mood).label} · toque para mudar` : `Marque tudo o que fez de uma vez e diga como foi · +${REVIEW_XP} XP`}
        </span>
      </span>
      <Icon name="right" size={18} />
    </button>
  );
}

/** Resumo do dinheiro na tela Hoje (respeita o "esconder valores"). */
function MoneyMini({ onOpen }: { onOpen: () => void }) {
  const f = useData().finance;
  const p = goalProgress(f);
  if (!f.txs.length && !f.goal) return null;
  return (
    <button className="glass money-mini" onClick={onOpen}>
      <span className="tx-icon in">
        <Icon name="wallet" size={18} />
      </span>
      <span className="money-mini-main">
        <span className="money-mini-top">
          <span className="small muted">Saldo</span>
          <strong>{moneyOrHidden(balance(f), f.hideValues)}</strong>
        </span>
        {p && (
          <>
            <span className="goal-meter">
              <span style={{ width: `${Math.min(p.ratio, 1) * 100}%` }} />
            </span>
            <span className="tiny muted">
              {f.goalName}: {Math.floor(p.ratio * 100)}%
            </span>
          </>
        )}
      </span>
      <Icon name="right" size={18} />
    </button>
  );
}
