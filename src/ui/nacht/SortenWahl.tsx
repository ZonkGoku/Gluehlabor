// Sortenwahl (Erfassen und Ändern): die drei häufigsten groß, die übrigen vier hinter „Andere Sorte“.
import { useState } from 'preact/hooks';
import { t } from '../../i18n';
import type { Sorte } from '../../lib/modell';
import { SorteIcon } from './SorteIcon';

export const SORTE_LABEL: Record<Sorte, string> = {
  rot: 'Rot',
  weiss: 'Weiß',
  kirsch: 'Kirsch',
  winzer: 'Winzer',
  feuerzangen: 'Feuerzange',
  alkoholfrei: 'Alkoholfrei',
  sonstiges: 'Sonstiges',
};

export function SortenWahl({ sorte, setze }: { sorte?: Sorte; setze: (x: Sorte) => void }) {
  const [mehr, setMehr] = useState(() => sorte !== undefined && !['rot', 'weiss', 'alkoholfrei'].includes(sorte));
  const knopf = (x: Sorte, klasse: string) => (
    <button type="button" role="radio" aria-checked={sorte === x} class={`${klasse} !bg-transparent ${sorte === x ? '!border-[var(--nm-stern)] !bg-[rgb(255_200_87/0.16)] shadow-[inset_0_0_0_2px_var(--nm-stern)]' : ''}`} onClick={() => setze(x)}>
      <SorteIcon sorte={x} groesse={36} />
      <span>{t(SORTE_LABEL[x])}</span>
    </button>
  );
  const kachel = 'flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-[var(--nm-bedienung)] px-1 text-xs font-semibold text-eis';
  return (
    <div class="nm mb-2" role="radiogroup" aria-label={t('Sorte')}>
      <p class="mt-1 text-sm font-semibold text-eis">
        {t('Welche Sorte?')} <span class="font-normal text-dunst">({t('freiwillig')})</span>
      </p>
      <div class="mt-2 grid grid-cols-3 gap-2">{(['rot', 'weiss', 'alkoholfrei'] as Sorte[]).map((x) => knopf(x, kachel))}</div>
      <button type="button" class="mt-1 min-h-[44px] !bg-transparent px-1 text-sm font-semibold text-gold-300 underline" onClick={() => setMehr(!mehr)}>
        {mehr ? t('Weniger') : t('Andere Sorte')}
      </button>
      {mehr && <div class="grid grid-cols-4 gap-2">{(['kirsch', 'winzer', 'feuerzangen', 'sonstiges'] as Sorte[]).map((x) => knopf(x, kachel))}</div>}
    </div>
  );
}
