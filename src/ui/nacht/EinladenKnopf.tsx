// „Einladen“: öffnet das Teilen-Menü des Telefons (AirDrop, Quick Share, WhatsApp …); ohne Menü wird der Link kopiert, und wenn auch das nicht geht, steht er zum Markieren da.
import { useState } from 'preact/hooks';
import { teile, type Einladung } from '../../daten/teilen';
import { t } from '../../i18n';
import { Symbol } from '../Symbol';

export function EinladenKnopf({ einladung, art = 'gold', beschriftung }: { einladung: Einladung; art?: 'gold' | 'rand'; beschriftung?: string }) {
  const [zustand, setZustand] = useState<'' | 'kopiert' | 'manuell'>('');
  const los = () => {
    // teile() ruft das Menü sofort auf (vor dem ersten await), so bleibt der Tipp als Auslöser gültig
    void teile(einladung).then((r) => {
      if (r === 'kopiert') {
        setZustand('kopiert');
        setTimeout(() => setZustand(''), 2500);
      } else if (r === 'manuell') setZustand('manuell');
    });
  };
  const klasse =
    art === 'gold'
      ? 'flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 font-semibold text-[#1a1020]'
      : 'flex min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-[var(--nm-bedienung)] px-6 font-semibold text-eis';
  return (
    <div class="grid justify-items-center gap-2">
      <button type="button" class={klasse} style={art === 'gold' ? { background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)' } : undefined} onClick={los}>
        <Symbol name="teilen" groesse={18} /> {zustand === 'kopiert' ? t('Link kopiert') : (beschriftung ?? t('Einladen'))}
      </button>
      {zustand === 'manuell' && (
        <label class="grid w-full max-w-xs gap-1 text-left text-sm text-dunst">
          {t('Link zum Kopieren')}
          <input class="feld min-h-[44px] text-[15px]" readOnly value={einladung.url} onFocus={(e) => (e.target as HTMLInputElement).select()} />
        </label>
      )}
    </div>
  );
}
