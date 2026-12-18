import { store, useData, DEFAULT_SETTINGS } from '../lib/storage';
import { ACCENTS, FONTS, WALLPAPERS } from '../lib/catalog';
import { Icon } from './Icon';
import type { Settings } from '../lib/types';

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="radiogroup">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Ajustes → Aparência: papel de parede, fonte, cor, vidro, cantos, tamanho do texto e animações. */
export function Appearance() {
  const s = useData().settings;
  const set = (p: Partial<Settings>) => store.setSettings(p);

  return (
    <>
      <h3 className="section-title">
        <Icon name="palette" size={16} /> Aparência
      </h3>

      <div className="look-preview glass">
        <span className="tiny muted cap">Prévia</span>
        <h3>Bom dia! Vamos nessa 🚀</h3>
        <p className="small muted" style={{ margin: 0 }}>
          Assim ficam os textos, as cores e os cartões do seu JARVIS.
        </p>
        <span className="meter">
          <span style={{ width: '68%' }} />
        </span>
        <div className="row">
          <button className="btn primary small">Botão</button>
          <span className="pill">🔥 5 dias seguidos</span>
        </div>
      </div>

      <p className="look-label">Papel de parede</p>
      <div className="wallpapers">
        {WALLPAPERS.map((w) => (
          <button key={w.id} className={`wallpaper ${s.wallpaper === w.id ? 'on' : ''}`} style={{ background: w.css }} onClick={() => set({ wallpaper: w.id })}>
            <span>{w.name}</span>
          </button>
        ))}
      </div>

      <p className="look-label">Fonte (tipografia)</p>
      <div className="font-grid">
        {FONTS.map((f) => (
          <button key={f.id} className={`font-opt ${s.font === f.id ? 'on' : ''}`} onClick={() => set({ font: f.id })}>
            <strong style={{ fontFamily: f.css }}>Aa {f.name}</strong>
            <span className="tiny muted">{f.hint}</span>
          </button>
        ))}
      </div>

      <p className="look-label">Cor de destaque</p>
      <div className="accent-row">
        {ACCENTS.map((c) => (
          <button
            key={c.id}
            className={`accent-dot ${s.accent === c.id ? 'on' : ''}`}
            style={{ background: `linear-gradient(135deg, ${c.a}, ${c.b})` }}
            aria-label={c.name}
            title={c.name}
            onClick={() => set({ accent: c.id })}
          />
        ))}
      </div>

      <p className="look-label">Cartões</p>
      <Seg
        value={s.glass}
        onChange={(glass) => set({ glass })}
        options={[
          { id: 'glass', label: 'Vidro' },
          { id: 'strong', label: 'Vidro forte' },
          { id: 'solid', label: 'Sólido' },
        ]}
      />

      <p className="look-label">Cantos</p>
      <Seg
        value={s.corners}
        onChange={(corners) => set({ corners })}
        options={[
          { id: 'round', label: 'Redondos' },
          { id: 'normal', label: 'Padrão' },
          { id: 'square', label: 'Retos' },
        ]}
      />

      <p className="look-label">Tamanho do texto</p>
      <Seg
        value={s.textSize}
        onChange={(textSize) => set({ textSize })}
        options={[
          { id: 'small', label: 'Pequeno' },
          { id: 'normal', label: 'Normal' },
          { id: 'large', label: 'Grande' },
        ]}
      />

      <div className="toggle-row">
        <div>
          <strong>Menos animações</strong>
          <p className="muted small">Deixa o app mais rápido em celulares simples.</p>
        </div>
        <button className={`switch ${s.reduceMotion ? 'on' : ''}`} aria-label="Menos animações" onClick={() => set({ reduceMotion: !s.reduceMotion })} />
      </div>

      <button
        className="btn ghost block"
        onClick={() =>
          set({
            wallpaper: DEFAULT_SETTINGS.wallpaper,
            font: DEFAULT_SETTINGS.font,
            accent: DEFAULT_SETTINGS.accent,
            glass: DEFAULT_SETTINGS.glass,
            corners: DEFAULT_SETTINGS.corners,
            textSize: DEFAULT_SETTINGS.textSize,
            reduceMotion: false,
          })
        }
      >
        Voltar ao visual padrão
      </button>
    </>
  );
}
