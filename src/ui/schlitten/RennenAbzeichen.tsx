// Abzeichen fürs Schlittenfahren (Rennen-Seite) und das Sieger-Banner am Ende eines gewonnenen Rennens.
import { berechneRennenAbzeichen } from '../../lib/rennenAbzeichen';
import { t } from '../../i18n';
import { AbzeichenKachel } from '../AbzeichenKachel';
import { useRennenErgebnisse } from './meine';
import { KopfIcon } from '../nacht/KopfIcon';
import { Symbol } from '../Symbol';

export function RennenAbzeichen() {
  const ergebnisse = useRennenErgebnisse();
  const liste = berechneRennenAbzeichen(ergebnisse);
  const erreicht = liste.filter((a) => a.erreicht).length;
  return (
    <details class="abzeichen" open={erreicht > 0} aria-label={t('Rennabzeichen')}>
      <summary class="mb-3 flex min-h-[44px] cursor-pointer list-none items-center gap-2 font-display text-[26px] uppercase leading-none tracking-wide text-eis">
        <KopfIcon name="ziel" groesse={22} />
        {t('Rennabzeichen')} <span class="font-mono text-base text-dunst">{erreicht}/{liste.length}</span>
        <span class="text-base text-dunst" aria-hidden="true">▾</span>
      </summary>
      <ul class="m-0 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-3">
        {liste.map((a) => (
          <AbzeichenKachel a={a} />
        ))}
      </ul>
    </details>
  );
}

/** Erscheint am Ende, wenn man selbst gewonnen hat. */
export function SiegerBanner() {
  return (
    <div class="glas rahmen-licht mb-4 flex items-center gap-3 rounded-3xl p-4" role="status">
      <span class="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)', color: '#1a1020' }}>
        <Symbol name="pokal" groesse={26} />
      </span>
      <span class="min-w-0">
        <b class="block text-[17px] text-eis">{t('Neues Abzeichen: Sieger!')}</b>
        <span class="block text-sm text-dunst">{t('Du hast ein Rennen gewonnen.')}</span>
      </span>
    </div>
  );
}
