import { useMemo, useState } from 'react';
import { useData } from '../lib/storage';
import { insights, monthRecap, recapText } from '../lib/insights';
import { moodOf } from '../lib/quests';
import { fmtHours } from '../lib/sleep';
import { fmtDayMonth, fromKey, WEEKDAYS_SHORT } from '../lib/date';
import { money } from '../lib/finance';
import { isNative } from '../lib/notify';
import { Sheet } from './Sheet';
import { Icon } from './Icon';

async function share(text: string): Promise<string> {
  if (isNative()) {
    const { Share } = await import('@capacitor/share');
    await Share.share({ title: 'Retrospectiva do mês', text });
    return '';
  }
  if (navigator.share) {
    await navigator.share({ text }).catch(() => undefined);
    return '';
  }
  await navigator.clipboard?.writeText(text);
  return 'Copiado! Cole no WhatsApp ou onde quiser.';
}

/** Retrospectiva do mês: resumo do mês escolhido, para ver e compartilhar. */
export function MonthRecapSheet({ onClose, initial }: { onClose: () => void; initial?: { year: number; month: number } }) {
  const data = useData();
  const now = new Date();
  const [ym, setYm] = useState(initial ?? { year: now.getFullYear(), month: now.getMonth() });
  const [msg, setMsg] = useState('');
  const r = useMemo(() => monthRecap(data, ym.year, ym.month), [data, ym]);
  const hide = data.finance.hideValues;
  const isCurrent = ym.year === now.getFullYear() && ym.month === now.getMonth();
  const move = (d: number) => {
    const t = new Date(ym.year, ym.month + d, 1);
    setYm({ year: t.getFullYear(), month: t.getMonth() });
  };
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const tiles: { emoji: string; value: string; label: string }[] = [
    { emoji: '🎯', value: r.daysCounted ? pct(r.avgScore) : '—', label: 'da rotina em média' },
    { emoji: '⭐', value: String(r.perfectDays), label: 'dias perfeitos' },
    { emoji: '✅', value: String(r.logs), label: 'registros' },
    { emoji: '😴', value: r.sleepAvg ? fmtHours(r.sleepAvg) : '—', label: 'de sono por noite' },
    { emoji: '💤', value: r.sleepScoreAvg ? String(Math.round(r.sleepScoreAvg)) : '—', label: 'nota média do sono' },
    { emoji: '🙂', value: r.moodAvg ? moodOf(Math.round(r.moodAvg)).emoji : '—', label: r.moodAvg ? `humor ${moodOf(Math.round(r.moodAvg)).label.toLowerCase()}` : 'humor' },
  ];

  return (
    <Sheet title="Retrospectiva do mês" onClose={onClose}>
      <div className="month-nav">
        <button className="icon-btn glass" onClick={() => move(-1)} aria-label="Mês anterior">
          <Icon name="left" size={18} />
        </button>
        <strong className="cap">{r.title}</strong>
        <button className="icon-btn glass" onClick={() => move(1)} disabled={isCurrent} aria-label="Próximo mês">
          <Icon name="right" size={18} />
        </button>
      </div>
      {isCurrent && <p className="tiny muted center">Mês em andamento: os números ainda vão mudar.</p>}

      <div className="hist-stats">
        {tiles.map((t) => (
          <div key={t.label} className="glass">
            <span className="tiny">{t.emoji}</span>
            <strong>{t.value}</strong>
            <span className="tiny muted">{t.label}</span>
          </div>
        ))}
      </div>

      <section className="glass list-card">
        <strong>Destaques</strong>
        {r.bestDay && (
          <p className="small">
            🏅 Melhor dia: {WEEKDAYS_SHORT[r.bestDay.day.getDay()]} {fmtDayMonth(r.bestDay.day)} com {pct(r.bestDay.score)} da rotina
          </p>
        )}
        {r.topActivity && (
          <p className="small">
            🏆 Mais feito: {r.topActivity.emoji} {r.topActivity.name} ({r.topActivity.count} vezes)
          </p>
        )}
        {r.liveRatio !== undefined && <p className="small">⏱️ {pct(r.liveRatio)} dos registros feitos na hora</p>}
        {r.sleepNights > 0 && (
          <p className="small">
            🛌 {r.goodNights} de {r.sleepNights} noites no ideal (7 a 9h)
          </p>
        )}
        {(r.income > 0 || r.spent > 0) && (
          <p className="small">
            💰 Entrou {hide ? 'R$ ••••' : money(r.income)} ({r.incomes} {r.incomes === 1 ? 'entrada' : 'entradas'}) · saiu {hide ? 'R$ ••••' : money(r.spent)}
          </p>
        )}
        {r.topCategory && (
          <p className="small">
            {r.topCategory.emoji} Maior gasto: {r.topCategory.name} ({hide ? 'R$ ••••' : money(r.topCategory.amount)})
          </p>
        )}
        {r.bestMoodDay && <p className="small">🤩 Dia mais feliz: {fmtDayMonth(fromKey(r.bestMoodDay))}</p>}
        {r.challengesDone > 0 && <p className="small">⚔️ {r.challengesDone} desafio(s) cumprido(s)</p>}
        {r.stepsDone > 0 && <p className="small">🧭 {r.stepsDone} etapa(s) de metas concluída(s)</p>}
        {r.checksDone > 0 && <p className="small">📝 {r.checksDone} itens marcados nas notas</p>}
        {r.habitRecords
          .filter((h) => h.days > 0)
          .map((h) => (
            <p key={h.name} className="small">
              {h.emoji} Recorde sem {h.name.toLowerCase()}: {h.days} {h.days === 1 ? 'dia' : 'dias'}
            </p>
          ))}
        {!r.logs && !r.sleepNights && !r.income && !r.spent && <p className="small muted">Nada registrado neste mês.</p>}
      </section>

      {msg && <p className="flash">{msg}</p>}
      <button
        className="btn primary block"
        onClick={async () => {
          const m = await share(recapText(r));
          if (m) {
            setMsg(m);
            setTimeout(() => setMsg(''), 2500);
          }
        }}
      >
        <Icon name="send" size={18} /> Compartilhar retrospectiva
      </button>
    </Sheet>
  );
}

/** Cartão "Descobertas": padrões que o JARVIS encontrou nos seus dados. */
export function InsightsCard() {
  const data = useData();
  const list = useMemo(() => insights(data), [data]);
  return (
    <section className="glass list-card">
      <strong>🔍 Descobertas sobre você</strong>
      {list.length === 0 ? (
        <p className="small muted">Continue registrando (sono, humor no "Fechar o dia", rotina e gastos). Com algumas semanas de dados o JARVIS mostra padrões aqui.</p>
      ) : (
        list.map((i, k) => (
          <p key={k} className="insight">
            <span>{i.emoji}</span>
            <span>{i.text}</span>
          </p>
        ))
      )}
    </section>
  );
}
