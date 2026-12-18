import { useState } from 'react';
import { store, uid, useData } from '../lib/storage';
import { money, moneyInput, moneyOrHidden, parseMoney } from '../lib/finance';
import { Sheet } from './Sheet';
import { Icon } from './Icon';
import { askConfirm, notify } from './Dialog';
import type { Finance, MoneyCategory } from '../lib/types';

export const CAT_EMOJIS = ['🍔', '🛒', '🚌', '⛽', '💡', '📱', '🎮', '🎬', '🛍️', '👕', '💊', '📚', '🏠', '🐶', '🎁', '💳', '📺', '☕', '🍺', '✂️', '🏋️', '💼', '🏷️'];
const SUGGESTIONS: Omit<MoneyCategory, 'id'>[] = [
  { name: 'Lanche', emoji: '🍔' },
  { name: 'Mercado', emoji: '🛒' },
  { name: 'Transporte', emoji: '🚌' },
  { name: 'Contas', emoji: '💡' },
  { name: 'Lazer', emoji: '🎮' },
  { name: 'Assinaturas', emoji: '📺' },
  { name: 'Compras', emoji: '🛍️' },
];

const monthStart = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), 1).getTime();
};

/** Quanto saiu em cada categoria neste mês (id → centavos; '' = sem categoria). */
export function spentByCategory(f: Finance, from = monthStart()): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of f.txs) if (t.type === 'out' && t.at >= from) m.set(t.category ?? '', (m.get(t.category ?? '') ?? 0) + t.amount);
  return m;
}

/** Depois de registrar um gasto: avisa se a categoria chegou perto ou passou do limite do mês. */
export function checkBudget(categoryId?: string) {
  if (!categoryId) return;
  const f = store.get().finance;
  const c = (f.categories ?? []).find((x) => x.id === categoryId);
  if (!c?.limit) return;
  const spent = spentByCategory(f).get(c.id) ?? 0;
  const r = spent / c.limit;
  if (r >= 1) notify(`${c.emoji} Você passou do limite de ${c.name} deste mês: ${money(spent)} de ${money(c.limit)}.`);
  else if (r >= 0.8) notify(`${c.emoji} Atenção: você já usou ${Math.floor(r * 100)}% do limite de ${c.name} (${money(spent)} de ${money(c.limit)}).`);
}

/** Escolher a categoria de um gasto (com opção de criar uma nova ali mesmo). */
export function CategoryPicker({ value, onChange }: { value?: string; onChange: (id?: string) => void }) {
  const cats = useData().finance.categories ?? [];
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🏷️');
  return (
    <>
      <label className="field-label">Categoria</label>
      <div className="chips wrap">
        {cats.map((c) => (
          <button key={c.id} className={`chip ${value === c.id ? 'on' : ''}`} onClick={() => onChange(value === c.id ? undefined : c.id)}>
            {c.emoji} {c.name}
          </button>
        ))}
        <button className={`chip ${adding ? 'on' : ''}`} onClick={() => setAdding(!adding)}>
          <Icon name="plus" size={14} /> Nova
        </button>
      </div>
      {adding && (
        <div className="glass list-card">
          <input className="input" placeholder="Nome, ex.: Lanche" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} autoFocus />
          <div className="chips wrap">
            {CAT_EMOJIS.map((e) => (
              <button key={e} className={`chip emoji-chip ${emoji === e ? 'on' : ''}`} onClick={() => setEmoji(e)}>
                {e}
              </button>
            ))}
          </div>
          <button
            className="btn primary block"
            disabled={!name.trim()}
            onClick={() => {
              const c = { id: uid(), name: name.trim(), emoji };
              store.saveCategory(c);
              onChange(c.id);
              setAdding(false);
              setName('');
            }}
          >
            Criar categoria
          </button>
        </div>
      )}
    </>
  );
}

/** Cartão "Para onde foi o dinheiro" (mês atual), com os limites. */
export function SpendingCard({ onEdit }: { onEdit: () => void }) {
  const f = useData().finance;
  const cats = f.categories ?? [];
  const spent = spentByCategory(f);
  const total = [...spent.values()].reduce((s, v) => s + v, 0);
  const rows = [
    ...cats.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji, limit: c.limit, value: spent.get(c.id) ?? 0 })),
    ...(spent.get('') ? [{ id: '', name: 'Sem categoria', emoji: '❔', limit: undefined, value: spent.get('') ?? 0 }] : []),
  ]
    .filter((r) => r.value > 0 || r.limit)
    .sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...rows.map((r) => Math.max(r.value, r.limit ?? 0)));
  const hide = f.hideValues;

  return (
    <section className="glass list-card">
      <div className="chart-head">
        <strong>🧾 Para onde foi o dinheiro</strong>
        <button className="btn ghost small-btn" onClick={onEdit}>
          <Icon name="edit" size={14} /> Editar
        </button>
      </div>
      {cats.length === 0 ? (
        <p className="small muted">Crie categorias (lanche, mercado, transporte…) e escolha uma ao registrar cada saída. Você pode pôr um limite por mês em cada uma.</p>
      ) : rows.length === 0 ? (
        <p className="small muted">Nenhum gasto neste mês ainda.</p>
      ) : (
        <>
          <span className="tiny muted">Este mês · total {moneyOrHidden(total, hide)}</span>
          {rows.map((r) => {
            const over = r.limit ? r.value / r.limit : 0;
            const tone = over >= 1 ? 'var(--bad)' : over >= 0.8 ? 'var(--warn)' : 'linear-gradient(90deg, var(--accent), var(--accent-2))';
            return (
              <div key={r.id || 'none'} className="act-row">
                <span className="act-row-emoji">{r.emoji}</span>
                <div className="act-row-main">
                  <div className="act-row-top">
                    <span>{r.name}</span>
                    <span className="small muted">
                      {moneyOrHidden(r.value, hide)}
                      {r.limit ? ` / ${hide ? '••••' : money(r.limit).replace(/,00$/, '')}` : ''}
                    </span>
                  </div>
                  <div className="meter budget-meter">
                    <span style={{ width: `${Math.min(100, (r.value / (r.limit ?? max)) * 100)}%`, background: tone }} />
                  </div>
                  {r.limit && over >= 1 && <span className="tiny tone-text-bad">Passou {moneyOrHidden(r.value - r.limit, hide)} do limite</span>}
                  {r.limit && over < 1 && <span className="tiny muted">Ainda pode gastar {moneyOrHidden(r.limit - r.value, hide)}</span>}
                </div>
              </div>
            );
          })}
        </>
      )}
    </section>
  );
}

/** Criar, editar e apagar categorias (com limite opcional por mês). */
export function CategoriesSheet({ onClose }: { onClose: () => void }) {
  const cats = useData().finance.categories ?? [];
  const [editing, setEditing] = useState<MoneyCategory | null>(null);
  const [limitText, setLimitText] = useState('');

  if (editing) {
    const exists = cats.some((c) => c.id === editing.id);
    return (
      <Sheet title={exists ? 'Editar categoria' : 'Nova categoria'} onClose={() => setEditing(null)}>
        <label className="field-label">Nome</label>
        <input className="input" value={editing.name} placeholder="Ex.: Lanche" maxLength={24} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
        <label className="field-label">Ícone</label>
        <div className="chips wrap">
          {CAT_EMOJIS.map((e) => (
            <button key={e} className={`chip emoji-chip ${editing.emoji === e ? 'on' : ''}`} onClick={() => setEditing({ ...editing, emoji: e })}>
              {e}
            </button>
          ))}
        </div>
        <label className="field-label">Limite por mês (opcional)</label>
        <label className="money-input out">
          <span>R$</span>
          <input inputMode="decimal" placeholder="sem limite" value={limitText} onChange={(e) => setLimitText(e.target.value.replace(/[^\d.,]/g, ''))} aria-label="Limite por mês" />
        </label>
        <p className="tiny muted">O JARVIS avisa quando você chegar a 80% e quando passar do limite.</p>
        <button
          className="btn primary block"
          disabled={!editing.name.trim()}
          onClick={() => {
            const cents = parseMoney(limitText);
            store.saveCategory({ ...editing, name: editing.name.trim(), limit: Number.isFinite(cents) && cents > 0 ? cents : undefined });
            setEditing(null);
          }}
        >
          <Icon name="check" size={18} /> Salvar
        </button>
        {exists && (
          <button
            className="btn ghost block danger-text"
            onClick={async () => {
              if (await askConfirm(`Apagar a categoria "${editing.name}"? Os gastos dela ficam sem categoria.`, { confirmLabel: 'Apagar', danger: true })) {
                store.deleteCategory(editing.id);
                setEditing(null);
              }
            }}
          >
            <Icon name="trash" size={16} /> Apagar categoria
          </button>
        )}
      </Sheet>
    );
  }

  const open = (c: MoneyCategory) => {
    setLimitText(c.limit ? moneyInput(c.limit) : '');
    setEditing(c);
  };

  return (
    <Sheet title="Categorias de gastos" onClose={onClose}>
      {cats.length === 0 && (
        <>
          <p className="small muted">Você ainda não tem categorias. Crie as suas ou comece com algumas sugestões (dá para editar e apagar depois).</p>
          <button className="btn ghost block" onClick={() => SUGGESTIONS.forEach((s) => store.saveCategory({ ...s, id: uid() }))}>
            ✨ Usar sugestões
          </button>
        </>
      )}
      {cats.map((c) => (
        <button key={c.id} className="xp-edit-row full-btn" onClick={() => open(c)}>
          <span>
            {c.emoji} {c.name}
          </span>
          <span className="small muted">
            {c.limit ? `limite ${money(c.limit).replace(/,00$/, '')}/mês` : 'sem limite'} <Icon name="edit" size={14} />
          </span>
        </button>
      ))}
      <button className="btn primary block" onClick={() => open({ id: uid(), name: '', emoji: '🏷️' })}>
        <Icon name="plus" size={18} /> Nova categoria
      </button>
    </Sheet>
  );
}

/** Trocar a categoria de um gasto já registrado. */
export function TxCategorySheet({ txId, onClose }: { txId: string; onClose: () => void }) {
  const tx = useData().finance.txs.find((t) => t.id === txId);
  if (!tx) return null;
  return (
    <Sheet title={tx.note ?? 'Saída'} onClose={onClose}>
      <p className="small muted">{money(tx.amount)}</p>
      <CategoryPicker value={tx.category} onChange={(id) => store.setTxCategory(tx.id, id)} />
      <button className="btn primary block" onClick={onClose}>
        Pronto
      </button>
    </Sheet>
  );
}
