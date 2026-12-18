import { useMemo, useState } from 'react';
import { store, uid, useData } from '../lib/storage';
import { MISSION_XP_BONUS, MISSIONS, missionsFor, pickMissions } from '../lib/quests';
import { dayKey } from '../lib/date';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import type { CustomMission } from '../lib/types';

/** Cartão com as missões do dia (automáticas + as criadas pelo usuário). */
export function MissionsCard({ day = new Date(), compact = false, noEdit = false }: { day?: Date; compact?: boolean; noEdit?: boolean }) {
  const data = useData();
  const ms = useMemo(() => missionsFor(data, day), [data, day]);
  const [edit, setEdit] = useState(false);
  const done = ms.filter((m) => m.complete).length;
  const all = ms.length > 0 && done === ms.length;
  const key = dayKey(day);

  return (
    <section className="missions glass">
      <div className="missions-head">
        <strong>🎯 Missões de hoje</strong>
        <span className="row">
          <span className={`tiny ${all ? 'xp-text' : 'muted'}`}>{ms.length === 0 ? '' : all ? `Todas feitas! +${MISSION_XP_BONUS}` : `${done}/${ms.length} · bônus +${MISSION_XP_BONUS}`}</span>
          {!noEdit && (
            <button className="icon-btn" onClick={() => setEdit(true)} aria-label="Personalizar missões">
              <Icon name="edit" size={15} />
            </button>
          )}
        </span>
      </div>
      {ms.length === 0 && <p className="small muted">Nenhuma missão hoje. Toque no lápis para criar as suas.</p>}
      {ms.map((m) => {
        const body = (
          <>
            <span className="mission-emoji">{m.complete ? '✅' : m.def.emoji}</span>
            <span className="mission-main">
              <span className="mission-title">{m.def.title}</span>
              {!compact && !m.complete && <span className="tiny muted">{m.def.hint}</span>}
              {!m.custom && (
                <span className="mission-bar">
                  <span style={{ width: `${Math.min(1, m.done / m.target) * 100}%` }} />
                </span>
              )}
            </span>
            <span className="mission-xp">+{m.def.xp}</span>
          </>
        );
        return m.custom ? (
          <button key={m.def.id} className={`mission custom ${m.complete ? 'done' : ''}`} onClick={() => store.toggleMissionCheck(key, m.custom!)}>
            {body}
          </button>
        ) : (
          <div key={m.def.id} className={`mission ${m.complete ? 'done' : ''}`}>
            {body}
          </div>
        );
      })}
      {edit && <MissionEditor onClose={() => setEdit(false)} />}
    </section>
  );
}

const EMOJIS = ['⭐', '🎯', '💪', '📚', '💧', '🧘', '🏃', '🧹', '📞', '✍️', '🍎', '🙏', '💻', '💰', '📵', '🛏️'];

function MissionEditor({ onClose }: { onClose: () => void }) {
  const data = useData();
  const g = data.game;
  const customs = g.customMissions ?? [];
  const off = new Set(g.disabledMissions ?? []);
  const count = g.autoMissions ?? 3;
  const [draft, setDraft] = useState<CustomMission>({ id: uid(), title: '', emoji: '⭐', xp: 20 });
  const today = dayKey(new Date());
  // depois de mudar as preferências, refaz o sorteio de hoje (mantendo o que já foi feito)
  const redo = () => {
    const d = store.get();
    const kept = missionsFor(d, new Date())
      .filter((m) => m.complete && !m.custom)
      .map((m) => m.def.id);
    const fresh = pickMissions(d, today).filter((id) => !kept.includes(id));
    const autoFresh = fresh.filter((id) => !id.startsWith('c:')).slice(0, Math.max(0, (d.game.autoMissions ?? 3) - kept.length));
    store.resetMissions(today, [...kept, ...autoFresh, ...fresh.filter((id) => id.startsWith('c:'))]);
  };

  return (
    <Sheet title="Personalizar missões" onClose={onClose}>
      <p className="small muted">Crie suas próprias missões diárias (você marca à mão) e escolha quais missões automáticas podem ser sorteadas.</p>

      <h3 className="section-title">Suas missões (todo dia)</h3>
      {customs.length === 0 && <p className="small muted">Ex.: "Ler 10 páginas", "Ligar para a minha avó", "Não usar o celular na cama".</p>}
      {customs.map((m) => (
        <div key={m.id} className="xp-edit-row">
          <span>
            {m.emoji} {m.title} <span className="xp-text small">+{m.xp}</span>
          </span>
          <button
            className="icon-btn"
            aria-label={`Apagar ${m.title}`}
            onClick={() => {
              store.deleteCustomMission(m.id);
            }}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      ))}
      <div className="glass list-card">
        <input className="input" placeholder="Nova missão, ex.: Ler 10 páginas" value={draft.title} maxLength={50} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <div className="chips wrap">
          {EMOJIS.map((e) => (
            <button key={e} className={`chip emoji-chip ${draft.emoji === e ? 'on' : ''}`} onClick={() => setDraft({ ...draft, emoji: e })}>
              {e}
            </button>
          ))}
        </div>
        <div className="xp-edit-row">
          <span>Vale quanto XP?</span>
          <div className="stepper compact">
            <button onClick={() => setDraft({ ...draft, xp: Math.max(5, draft.xp - 5) })} aria-label="Menos XP">
              <Icon name="minus" size={16} />
            </button>
            <span>{draft.xp}</span>
            <button onClick={() => setDraft({ ...draft, xp: Math.min(200, draft.xp + 5) })} aria-label="Mais XP">
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
        <button
          className="btn primary block"
          disabled={!draft.title.trim()}
          onClick={() => {
            store.saveCustomMission({ ...draft, title: draft.title.trim() });
            setDraft({ id: uid(), title: '', emoji: '⭐', xp: 20 });
          }}
        >
          <Icon name="plus" size={18} /> Adicionar missão
        </button>
      </div>

      <h3 className="section-title">Missões automáticas</h3>
      <div className="xp-edit-row">
        <span>Quantas sortear por dia</span>
        <div className="stepper compact">
          <button
            onClick={() => {
              store.setGame({ autoMissions: Math.max(0, count - 1) });
              redo();
            }}
            aria-label="Menos missões"
          >
            <Icon name="minus" size={16} />
          </button>
          <span>{count}</span>
          <button
            onClick={() => {
              store.setGame({ autoMissions: Math.min(3, count + 1) });
              redo();
            }}
            aria-label="Mais missões"
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>
      {MISSIONS.map((m) => (
        <div key={m.id} className="toggle-row">
          <div>
            <strong>
              {m.emoji} {m.title}
            </strong>
            <p className="muted small">
              {m.hint} · +{m.xp} XP
            </p>
          </div>
          <button
            className={`switch ${off.has(m.id) ? '' : 'on'}`}
            aria-label={m.title}
            onClick={() => {
              const next = off.has(m.id) ? [...off].filter((x) => x !== m.id) : [...off, m.id];
              store.setGame({ disabledMissions: next });
              redo();
            }}
          />
        </div>
      ))}
      <p className="tiny muted">As mudanças valem a partir de agora; o que você já cumpriu hoje continua contando.</p>
    </Sheet>
  );
}
