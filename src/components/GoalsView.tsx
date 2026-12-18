import { useState } from 'react';
import { store, uid, useData } from '../lib/storage';
import {
  challengeMarkedToday,
  challengeProgress,
  challengeStatus,
  daysLeft,
  goalProgress,
  goalXp,
  habitBest,
  habitSince,
  habitXp,
  HABIT_MILESTONES,
  nextMilestone,
} from '../lib/goals';
import { dayKey, fmtDuration, fullDate } from '../lib/date';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { askConfirm } from './Dialog';
import type { Challenge, LongGoal, QuitHabit } from '../lib/types';

const EMOJIS = ['🎯', '💪', '📚', '💧', '🏃', '🧘', '💰', '🚀', '🍎', '😴', '📖', '✍️', '🎸', '🧹', '🙏', '🔥', '🥤', '🍫', '🚬', '📱', '🎮', '🍺', '🍔', '☕'];

function EmojiPick({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  return (
    <div className="chips wrap">
      {EMOJIS.map((e) => (
        <button key={e} className={`chip emoji-chip ${value === e ? 'on' : ''}`} onClick={() => onChange(e)}>
          {e}
        </button>
      ))}
    </div>
  );
}

function Stepper({ value, onChange, step = 1, min = 0, max = 100000, label }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; label: string }) {
  return (
    <div className="stepper">
      <button onClick={() => onChange(Math.max(min, value - step))} aria-label={`Menos ${label}`}>
        <Icon name="minus" size={18} />
      </button>
      <input className="stepper-input" inputMode="numeric" value={value} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0)))} aria-label={label} />
      <button onClick={() => onChange(Math.min(max, value + step))} aria-label={`Mais ${label}`}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

/** Progresso → Metas: desafios, hábitos para largar e metas grandes, tudo criado pelo usuário. */
export function GoalsView() {
  const data = useData();
  const [chEdit, setChEdit] = useState<Challenge | null>(null);
  const [haEdit, setHaEdit] = useState<QuitHabit | null>(null);
  const [goEdit, setGoEdit] = useState<LongGoal | null>(null);
  const [addCount, setAddCount] = useState<Challenge | null>(null);
  const [showOld, setShowOld] = useState(false);
  const now = Date.now();

  const challenges = data.challenges.filter((c) => !c.archivedAt);
  const active = challenges.filter((c) => challengeStatus(c) === 'active');
  const finished = challenges.filter((c) => challengeStatus(c) !== 'active');
  const habits = data.habits.filter((h) => !h.archivedAt);
  const goals = data.goals.filter((g) => !g.archivedAt);

  const newChallenge = (): Challenge => ({ id: uid(), title: '', emoji: '🎯', kind: 'daily', target: 7, xp: 100, marks: [], createdAt: Date.now() });
  const newHabit = (): QuitHabit => ({ id: uid(), name: '', emoji: '🥤', start: Date.now(), slips: [], createdAt: Date.now() });
  const newGoal = (): LongGoal => ({ id: uid(), title: '', emoji: '🚀', steps: [], stepXp: 50, bonusXp: 300, pinned: true, createdAt: Date.now() });

  const mark = (c: Challenge, n = 1) => {
    const next = { ...c, marks: [...c.marks, { at: Date.now(), n }] };
    if (challengeProgress(next) >= next.target && !next.doneAt) next.doneAt = Date.now();
    store.saveChallenge(next);
    navigator.vibrate?.(15);
  };

  return (
    <>
      {/* ---------------- desafios ---------------- */}
      <section className="glass list-card">
        <div className="chart-head">
          <strong>⚔️ Desafios</strong>
          <button className="btn ghost small-btn" onClick={() => setChEdit(newChallenge())}>
            <Icon name="plus" size={14} /> Criar
          </button>
        </div>
        {active.length === 0 && <p className="small muted">Crie seu próprio desafio, ex.: "7 dias sem doce", "ler 100 páginas", "treinar 12 vezes no mês". Você escolhe quanto XP ele vale.</p>}
        {active.map((c) => {
          const p = challengeProgress(c);
          const left = daysLeft(c.end, now);
          const today = challengeMarkedToday(c);
          return (
            <div key={c.id} className="goal-item">
              <button className="goal-emoji" onClick={() => setChEdit(c)} aria-label={`Editar ${c.title}`}>
                {c.emoji}
              </button>
              <div className="goal-main">
                <span className="goal-title">{c.title}</span>
                <span className="mission-bar">
                  <span style={{ width: `${Math.min(1, p / c.target) * 100}%` }} />
                </span>
                <span className="tiny muted">
                  {p}/{c.target} {c.kind === 'daily' ? 'dias' : c.unit || ''} · +{c.xp} XP{left !== undefined ? ` · ${left > 0 ? `${left} ${left === 1 ? 'dia' : 'dias'} restantes` : 'último dia'}` : ''}
                </span>
              </div>
              {c.kind === 'daily' ? (
                <button className={`round-btn ${today ? 'checked' : ''}`} disabled={today} onClick={() => mark(c)} aria-label={today ? 'Já marcado hoje' : 'Marcar hoje'}>
                  <Icon name="check" size={18} stroke={2.5} />
                </button>
              ) : (
                <button className="round-btn" onClick={() => setAddCount(c)} aria-label={`Somar em ${c.title}`}>
                  <Icon name="plus" size={18} stroke={2.5} />
                </button>
              )}
            </div>
          );
        })}
        {finished.length > 0 && (
          <button className="link-btn" onClick={() => setShowOld(!showOld)}>
            {showOld ? 'Esconder' : `Ver desafios encerrados (${finished.length})`}
          </button>
        )}
        {showOld &&
          finished.map((c) => {
            const st = challengeStatus(c);
            return (
              <button key={c.id} className="goal-item old" onClick={() => setChEdit(c)}>
                <span className="goal-emoji">{st === 'done' ? '🏆' : '⌛'}</span>
                <span className="goal-main">
                  <span className="goal-title">{c.title}</span>
                  <span className="tiny muted">{st === 'done' ? `Cumprido · +${c.xp} XP` : `Não deu desta vez (${challengeProgress(c)}/${c.target})`}</span>
                </span>
              </button>
            );
          })}
      </section>

      {/* ---------------- hábitos para largar ---------------- */}
      <section className="glass list-card">
        <div className="chart-head">
          <strong>🚫 Hábitos para largar</strong>
          <button className="btn ghost small-btn" onClick={() => setHaEdit(newHabit())}>
            <Icon name="plus" size={14} /> Criar
          </button>
        </div>
        {habits.length === 0 && <p className="small muted">Algo que você quer parar (refrigerante, rede social à noite, doce…)? O contador mostra há quanto tempo você está sem, seu recorde e dá XP a cada marco.</p>}
        {habits.map((h) => {
          const since = now - habitSince(h);
          const best = habitBest(h, now);
          const next = nextMilestone(h, now);
          return (
            <div key={h.id} className="habit-item">
              <div className="goal-item">
                <button className="goal-emoji" onClick={() => setHaEdit(h)} aria-label={`Editar ${h.name}`}>
                  {h.emoji}
                </button>
                <div className="goal-main">
                  <span className="goal-title">Sem {h.name.toLowerCase()}</span>
                  <strong className="habit-time">{fmtDuration(since)}</strong>
                  <span className="tiny muted">
                    Recorde: {fmtDuration(best)}
                    {next ? ` · próximo marco: ${next.label} (+${next.xp} XP)` : ''} · {habitXp(h, now)} XP ganhos
                  </span>
                  {h.why && <span className="tiny">💭 {h.why}</span>}
                </div>
              </div>
              <button
                className="link-btn danger-link"
                onClick={async () => {
                  if (await askConfirm(`Teve uma recaída com "${h.name}"? O contador volta para zero, mas seu recorde e o XP ganho ficam.`, { confirmLabel: 'Zerar contador', danger: true }))
                    store.saveHabit({ ...h, slips: [...h.slips, Date.now()] });
                }}
              >
                Tive uma recaída
              </button>
            </div>
          );
        })}
      </section>

      {/* ---------------- metas grandes ---------------- */}
      <section className="glass list-card">
        <div className="chart-head">
          <strong>🧭 Metas grandes</strong>
          <button className="btn ghost small-btn" onClick={() => setGoEdit(newGoal())}>
            <Icon name="plus" size={14} /> Criar
          </button>
        </div>
        {goals.length === 0 && <p className="small muted">Um objetivo de longo prazo dividido em etapas, ex.: "Faturar R$ 5 mil por mês até julho". Cada etapa concluída dá XP e completar tudo dá um bônus.</p>}
        {goals.map((g) => (
          <GoalCard key={g.id} g={g} onEdit={() => setGoEdit(g)} />
        ))}
      </section>

      {chEdit && <ChallengeEditor c={chEdit} onClose={() => setChEdit(null)} />}
      {haEdit && <HabitEditor h={haEdit} onClose={() => setHaEdit(null)} />}
      {goEdit && <GoalEditor g={goEdit} onClose={() => setGoEdit(null)} />}
      {addCount && (
        <AddAmount
          c={addCount}
          onClose={() => setAddCount(null)}
          onAdd={(n) => {
            mark(addCount, n);
            setAddCount(null);
          }}
        />
      )}
    </>
  );
}

export function GoalCard({ g, onEdit, compact }: { g: LongGoal; onEdit?: () => void; compact?: boolean }) {
  const p = goalProgress(g);
  const left = daysLeft(g.deadline);
  const nextStep = g.steps.find((s) => !s.doneAt);
  const toggle = (id: string) =>
    store.saveGoal({ ...g, steps: g.steps.map((s) => (s.id === id ? { ...s, doneAt: s.doneAt ? undefined : Date.now() } : s)) });
  return (
    <div className="big-goal">
      <div className="goal-item">
        <button className="goal-emoji" onClick={onEdit} aria-label={`Editar ${g.title}`}>
          {p.complete ? '🏆' : g.emoji}
        </button>
        <div className="goal-main">
          <span className="goal-title">{g.title}</span>
          <span className="mission-bar">
            <span style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} />
          </span>
          <span className="tiny muted">
            {p.done}/{p.total} etapas · {goalXp(g)} XP
            {left !== undefined && !p.complete ? ` · ${left > 0 ? `${left} dias até o prazo` : 'prazo vencido'}` : ''}
          </span>
        </div>
      </div>
      {compact
        ? nextStep && (
            <button className="step-row" onClick={() => toggle(nextStep.id)}>
              <span className="check-box" /> <span className="small">Próxima etapa: {nextStep.text}</span>
            </button>
          )
        : g.steps.map((s) => (
            <button key={s.id} className={`step-row ${s.doneAt ? 'done' : ''}`} onClick={() => toggle(s.id)}>
              <span className={`check-box ${s.doneAt ? 'on' : ''}`}>{s.doneAt && <Icon name="check" size={12} stroke={3} />}</span>
              <span className="small">{s.text}</span>
              <span className="tiny xp-text">+{g.stepXp}</span>
            </button>
          ))}
      {!compact && g.why && <span className="tiny muted">💭 {g.why}</span>}
    </div>
  );
}

function AddAmount({ c, onClose, onAdd }: { c: Challenge; onClose: () => void; onAdd: (n: number) => void }) {
  const [n, setN] = useState(1);
  return (
    <Sheet title={`${c.emoji} ${c.title}`} onClose={onClose}>
      <p className="small muted">
        Quanto você fez agora? ({challengeProgress(c)}/{c.target} {c.unit || ''})
      </p>
      <Stepper value={n} onChange={setN} min={1} label="quantidade" />
      <div className="chips wrap">
        {[1, 5, 10, 20, 50].map((v) => (
          <button key={v} className="chip" onClick={() => setN(v)}>
            {v}
          </button>
        ))}
      </div>
      <button className="btn primary block" onClick={() => onAdd(n)}>
        Somar {n} {c.unit || ''}
      </button>
    </Sheet>
  );
}

function ChallengeEditor({ c, onClose }: { c: Challenge; onClose: () => void }) {
  const [v, setV] = useState(c);
  const exists = useData().challenges.some((x) => x.id === c.id);
  const set = (p: Partial<Challenge>) => setV({ ...v, ...p });
  return (
    <Sheet title={exists ? 'Editar desafio' : 'Novo desafio'} onClose={onClose}>
      <label className="field-label">Qual é o desafio?</label>
      <input className="input" placeholder="Ex.: 7 dias sem doce" value={v.title} maxLength={60} onChange={(e) => set({ title: e.target.value })} autoFocus={!exists} />
      <label className="field-label">Ícone</label>
      <EmojiPick value={v.emoji} onChange={(emoji) => set({ emoji })} />
      <label className="field-label">Como conta?</label>
      <div className="segmented">
        <button className={v.kind === 'daily' ? 'on' : ''} onClick={() => set({ kind: 'daily' })}>
          ✓ 1 vez por dia
        </button>
        <button className={v.kind === 'count' ? 'on' : ''} onClick={() => set({ kind: 'count' })}>
          ➕ Somar quantidade
        </button>
      </div>
      <label className="field-label">{v.kind === 'daily' ? 'Quantos dias?' : 'Qual o total?'}</label>
      <Stepper value={v.target} onChange={(target) => set({ target: Math.max(1, target) })} min={1} label="alvo" />
      {v.kind === 'count' && <input className="input" placeholder="Unidade (ex.: páginas, km, vezes)" value={v.unit ?? ''} maxLength={20} onChange={(e) => set({ unit: e.target.value || undefined })} />}
      <label className="field-label">Prazo (opcional)</label>
      <input type="date" className="input" value={v.end ?? ''} min={dayKey(new Date())} onChange={(e) => set({ end: e.target.value || undefined })} />
      <label className="field-label">Quanto XP vale ao cumprir?</label>
      <Stepper value={v.xp} onChange={(xp) => set({ xp })} step={25} max={5000} label="XP" />
      <button
        className="btn primary block"
        disabled={!v.title.trim()}
        onClick={() => {
          const next = { ...v, title: v.title.trim() };
          next.doneAt = challengeProgress(next) >= next.target ? (next.doneAt ?? Date.now()) : undefined;
          store.saveChallenge(next);
          onClose();
        }}
      >
        <Icon name="check" size={18} /> Salvar desafio
      </button>
      {exists && (
        <button
          className="btn ghost block danger-text"
          onClick={async () => {
            if (await askConfirm(`Apagar o desafio "${c.title}"? O XP dele também sai.`, { confirmLabel: 'Apagar', danger: true })) {
              store.deleteChallenge(c.id);
              onClose();
            }
          }}
        >
          <Icon name="trash" size={16} /> Apagar desafio
        </button>
      )}
    </Sheet>
  );
}

function HabitEditor({ h, onClose }: { h: QuitHabit; onClose: () => void }) {
  const [v, setV] = useState(h);
  const exists = useData().habits.some((x) => x.id === h.id);
  const set = (p: Partial<QuitHabit>) => setV({ ...v, ...p });
  const startDay = dayKey(v.start);
  return (
    <Sheet title={exists ? 'Editar hábito' : 'Largar um hábito'} onClose={onClose}>
      <label className="field-label">O que você quer largar?</label>
      <input className="input" placeholder="Ex.: Refrigerante" value={v.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} autoFocus={!exists} />
      <label className="field-label">Ícone</label>
      <EmojiPick value={v.emoji} onChange={(emoji) => set({ emoji })} />
      <label className="field-label">Por quê? (aparece para te lembrar)</label>
      <input className="input" placeholder="Ex.: Mais saúde e economizar" value={v.why ?? ''} maxLength={80} onChange={(e) => set({ why: e.target.value || undefined })} />
      <label className="field-label">Está sem desde</label>
      <input
        type="date"
        className="input"
        value={startDay}
        max={dayKey(new Date())}
        onChange={(e) => {
          if (!e.target.value) return;
          const [y, m, d] = e.target.value.split('-').map(Number);
          const t = e.target.value === dayKey(new Date()) ? Date.now() : new Date(y, m - 1, d, 0, 0).getTime();
          set({ start: t, slips: v.slips.filter((s) => s >= t) });
        }}
      />
      <p className="tiny muted">
        Marcos com XP: {HABIT_MILESTONES.map((m) => `${m.label} (+${m.xp})`).join(', ')}. Desde {fullDate(v.start)}.
      </p>
      <button
        className="btn primary block"
        disabled={!v.name.trim()}
        onClick={() => {
          store.saveHabit({ ...v, name: v.name.trim() });
          onClose();
        }}
      >
        <Icon name="check" size={18} /> Salvar
      </button>
      {exists && (
        <button
          className="btn ghost block danger-text"
          onClick={async () => {
            if (await askConfirm(`Apagar "${h.name}"? O XP dele também sai.`, { confirmLabel: 'Apagar', danger: true })) {
              store.deleteHabit(h.id);
              onClose();
            }
          }}
        >
          <Icon name="trash" size={16} /> Apagar
        </button>
      )}
    </Sheet>
  );
}

function GoalEditor({ g, onClose }: { g: LongGoal; onClose: () => void }) {
  const [v, setV] = useState(g);
  const [step, setStep] = useState('');
  const exists = useData().goals.some((x) => x.id === g.id);
  const set = (p: Partial<LongGoal>) => setV({ ...v, ...p });
  const addStep = () => {
    if (!step.trim()) return;
    set({ steps: [...v.steps, { id: uid(), text: step.trim() }] });
    setStep('');
  };
  return (
    <Sheet title={exists ? 'Editar meta' : 'Nova meta grande'} onClose={onClose}>
      <label className="field-label">Qual é o objetivo?</label>
      <input className="input" placeholder="Ex.: Faturar R$ 5 mil por mês" value={v.title} maxLength={70} onChange={(e) => set({ title: e.target.value })} autoFocus={!exists} />
      <label className="field-label">Ícone</label>
      <EmojiPick value={v.emoji} onChange={(emoji) => set({ emoji })} />
      <label className="field-label">Por quê? (opcional)</label>
      <input className="input" placeholder="Ex.: Ter minha própria renda" value={v.why ?? ''} maxLength={80} onChange={(e) => set({ why: e.target.value || undefined })} />
      <label className="field-label">Prazo (opcional)</label>
      <input type="date" className="input" value={v.deadline ?? ''} onChange={(e) => set({ deadline: e.target.value || undefined })} />

      <label className="field-label">Etapas</label>
      {v.steps.map((s, i) => (
        <div key={s.id} className="step-edit">
          <span className="tiny muted">{i + 1}.</span>
          <input className="input" value={s.text} onChange={(e) => set({ steps: v.steps.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)) })} />
          <button className="icon-btn" aria-label="Remover etapa" onClick={() => set({ steps: v.steps.filter((x) => x.id !== s.id) })}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
      <div className="step-edit">
        <span className="tiny muted">{v.steps.length + 1}.</span>
        <input className="input" placeholder="Ex.: Criar a página de vendas" value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addStep()} />
        <button className="icon-btn" aria-label="Adicionar etapa" onClick={addStep}>
          <Icon name="plus" size={18} />
        </button>
      </div>

      <div className="row-2">
        <div>
          <label className="field-label">XP por etapa</label>
          <Stepper value={v.stepXp} onChange={(stepXp) => set({ stepXp })} step={10} max={2000} label="XP por etapa" />
        </div>
        <div>
          <label className="field-label">Bônus no fim</label>
          <Stepper value={v.bonusXp} onChange={(bonusXp) => set({ bonusXp })} step={50} max={10000} label="bônus" />
        </div>
      </div>
      <div className="toggle-row">
        <div>
          <strong>Mostrar na tela Hoje</strong>
          <p className="muted small">Aparece com a próxima etapa para você não esquecer.</p>
        </div>
        <button className={`switch ${v.pinned ? 'on' : ''}`} aria-label="Mostrar na tela Hoje" onClick={() => set({ pinned: !v.pinned })} />
      </div>
      <button
        className="btn primary block"
        disabled={!v.title.trim()}
        onClick={() => {
          const pending = step.trim() ? [...v.steps, { id: uid(), text: step.trim() }] : v.steps;
          store.saveGoal({ ...v, title: v.title.trim(), steps: pending.filter((s) => s.text.trim()) });
          onClose();
        }}
      >
        <Icon name="check" size={18} /> Salvar meta
      </button>
      {exists && (
        <button
          className="btn ghost block danger-text"
          onClick={async () => {
            if (await askConfirm(`Apagar a meta "${g.title}"? O XP dela também sai.`, { confirmLabel: 'Apagar', danger: true })) {
              store.deleteGoal(g.id);
              onClose();
            }
          }}
        >
          <Icon name="trash" size={16} /> Apagar meta
        </button>
      )}
    </Sheet>
  );
}
