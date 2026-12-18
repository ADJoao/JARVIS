import { useMemo } from 'react';
import { useData } from '../lib/storage';
import { MISSION_XP_BONUS, missionsFor } from '../lib/quests';

/** Cartão com as 3 missões do dia. */
export function MissionsCard({ day = new Date(), compact = false }: { day?: Date; compact?: boolean }) {
  const data = useData();
  const ms = useMemo(() => missionsFor(data, day), [data, day]);
  if (!ms.length) return null;
  const done = ms.filter((m) => m.complete).length;
  const all = done === ms.length;

  return (
    <section className="missions glass">
      <div className="missions-head">
        <strong>🎯 Missões de hoje</strong>
        <span className={`tiny ${all ? 'xp-text' : 'muted'}`}>{all ? `Todas feitas! +${MISSION_XP_BONUS} bônus` : `${done}/${ms.length} · bônus +${MISSION_XP_BONUS}`}</span>
      </div>
      {ms.map((m) => (
        <div key={m.def.id} className={`mission ${m.complete ? 'done' : ''}`}>
          <span className="mission-emoji">{m.complete ? '✅' : m.def.emoji}</span>
          <span className="mission-main">
            <span className="mission-title">{m.def.title}</span>
            {!compact && !m.complete && <span className="tiny muted">{m.def.hint}</span>}
            <span className="mission-bar">
              <span style={{ width: `${Math.min(1, m.done / m.target) * 100}%` }} />
            </span>
          </span>
          <span className="mission-xp">+{m.def.xp}</span>
        </div>
      ))}
    </section>
  );
}
