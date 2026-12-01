// Bewerter-Tabelle (Beta): eine Tabelle wie in der Bundesliga, wer in dieser Saison am meisten bewertet hat.
import { baueBewerterTabelle, type BewerterZeile, PUNKT_BEWERTUNG, PUNKT_MIT_FOTO } from '../lib/bewerterTabelle';
import { standardSaison } from '../lib/startseite';
import { t, tn } from '../i18n';
import { Betreiber } from './bausteine';
import { useEintraege, useGeraetId } from './daten';
import { KopfIcon } from './nacht/KopfIcon';
import { PruefSiegel } from './nacht/PruefSiegel';
import { RangMedaille, useRaenge } from './nacht/RangMedaille';
import type { RangStufe } from '../lib/bewerterRang';
import { RANG_AB } from '../lib/bewerterRang';
import { Symbol } from './Symbol';

const FARBE_HOCH = 'light-dark(#177a45, #6fe0a0)';
const FARBE_RUNTER = 'light-dark(#b8283b, #ff8a98)';

function PfeilZelle({ z }: { z: BewerterZeile }) {
  const text =
    z.pfeil === 'hoch' ? t('{n} Plätze gewonnen', { n: z.diff }) : z.pfeil === 'runter' ? t('{n} Plätze verloren', { n: -z.diff }) : z.pfeil === 'neu' ? t('Neu in der Tabelle') : t('Platz unverändert');
  return (
    <span class="flex w-12 shrink-0 items-center justify-center gap-0.5 font-mono text-xs font-bold" role="img" aria-label={text} title={text}>
      {z.pfeil === 'hoch' && (
        <span style={{ color: FARBE_HOCH }}>
          ▲{z.diff}
        </span>
      )}
      {z.pfeil === 'runter' && (
        <span style={{ color: FARBE_RUNTER }}>
          ▼{-z.diff}
        </span>
      )}
      {z.pfeil === 'gleich' && <span class="text-dunst">–</span>}
      {z.pfeil === 'neu' && <span class="rounded-full border border-gold-400/70 px-1.5 text-[10px] text-gold-300">{t('NEU')}</span>}
    </span>
  );
}

const SPALTE = 'w-9 shrink-0 text-right font-mono text-sm tabular-nums';

function Zeile({ z, ich, stufe }: { z: BewerterZeile; ich: boolean; stufe: RangStufe | undefined }) {
  const rand = z.platz === 1 ? '#ffc857' : z.platz === 2 ? '#c5cde0' : z.platz === 3 ? '#d9915a' : 'transparent';
  return (
    <li class={`flex min-h-[52px] items-center gap-1.5 border-l-4 py-2 pl-2 pr-3 ${ich ? 'bg-[rgb(255_200_87/0.12)]' : ''}`} style={{ borderLeftColor: rand }} aria-current={ich ? 'true' : undefined}>
      <span class="w-8 shrink-0 text-center font-display text-xl leading-none text-eis">{z.platz}</span>
      <PfeilZelle z={z} />
      <span class="flex min-w-0 flex-1 items-center gap-1.5">
        <b class="truncate text-[16px] font-semibold text-eis">{z.name || t('Anonym')}</b>
        <RangMedaille stufe={stufe} groesse={16} />
        {z.pruefstelle && <PruefSiegel groesse={14} />}
        {ich && <span class="shrink-0 rounded-full border border-gold-300 px-1.5 text-[11px] text-gold-300">{t('du')}</span>}
      </span>
      <span class={`${SPALTE} text-dunst`}>{z.bewertungen}</span>
      <span class={`${SPALTE} text-dunst`}>{z.fotos}</span>
      <b class="w-10 shrink-0 text-right font-display text-xl leading-none text-gold-300 tabular-nums">{z.punkte}</b>
    </li>
  );
}

export function Bewerter() {
  const alle = useEintraege();
  const ich = useGeraetId();
  const rangVon = useRaenge();
  if (!alle) return null;
  const saison = standardSaison(alle, new Date().getFullYear());
  const tabelle = baueBewerterTabelle(alle, saison);
  const meine = ich ? tabelle.find((z) => z.geraete.includes(ich)) : undefined;
  return (
    <div class="nm">
      <a href="#/rangliste" class="mb-1 inline-block min-h-[44px] py-3 text-gold-300 no-underline">
        ‹ {t('Rangliste')}
      </a>
      <div class="mb-4">
        <p class="etikett !text-gold-300">
          <span class="mr-2 rounded-full border border-gold-300 px-2 py-0.5">BETA</span>
          {tn(tabelle.length, '{n} Bewerter', '{n} Bewerter')} · {saison}
        </p>
        <h1 class="mt-2 font-display text-[40px] uppercase leading-none tracking-wide text-eis">{t('Bewerter-Tabelle')}</h1>
        <p class="mt-2 text-sm text-dunst">{t('{a} Punkt je Bewertung, {b} Punkte mit Foto.', { a: PUNKT_BEWERTUNG, b: PUNKT_MIT_FOTO })}</p>
      </div>

      {meine ? (
        <div class="glas rahmen-licht mb-4 flex items-center gap-3 rounded-3xl p-4" role="status">
          <span class="font-display text-[44px] leading-none text-gold-300">{meine.platz}</span>
          <span class="min-w-0 flex-1">
            <b class="block text-[17px] text-eis">{t('Dein Platz')}</b>
            <span class="block text-sm text-dunst">
              {tn(meine.punkte, '{n} Punkt', '{n} Punkte')} · {tn(meine.bewertungen, '{n} Bewertung', '{n} Bewertungen')}
            </span>
          </span>
          <PfeilZelle z={meine} />
        </div>
      ) : (
        <a href="#/erfassen" class="glas mb-4 flex min-h-[56px] items-center gap-3 rounded-3xl p-4 text-eis no-underline">
          <Symbol name="plus" groesse={22} />
          <span class="text-[16px] font-semibold">{t('Bewerte einen Glühwein und steig in die Tabelle ein.')}</span>
        </a>
      )}

      {tabelle.length === 0 ? (
        <p class="glas rounded-3xl p-6 text-center text-dunst">{t('Noch niemand in der Tabelle.')}</p>
      ) : (
        <section class="glas overflow-hidden rounded-3xl" aria-label={t('Bewerter-Tabelle')}>
          <div class="flex items-center gap-1.5 border-b border-rand py-2 pl-2 pr-3 font-mono text-[11px] uppercase tracking-wider text-dunst" aria-hidden="true">
            <span class="w-8 shrink-0 pl-1 text-center">#</span>
            <span class="w-12 shrink-0" />
            <span class="min-w-0 flex-1">{t('Name')}</span>
            <span class="w-9 shrink-0 text-right">{t('Bew.')}</span>
            <span class="flex w-9 shrink-0 justify-end"><Symbol name="kamera" groesse={13} /></span>
            <span class="w-10 shrink-0 text-right">{t('Pkt.')}</span>
          </div>
          <ol class="m-0 list-none divide-y divide-[var(--nm-rand)] p-0">
            {tabelle.map((z) => (
              <Zeile z={z} ich={!!ich && z.geraete.includes(ich)} stufe={rangVon(z.geraete[0])} />
            ))}
          </ol>
        </section>
      )}

      <p class="mt-3 flex items-start gap-2 text-xs leading-snug text-dunst">
        <KopfIcon name="stern" groesse={14} />
        <span>{t('Die Pfeile zeigen die Veränderung seit gestern. Fotos zählen, wenn sie für alle sichtbar sind. Die Medaille neben dem Namen (Bronze, Silber, Gold) kommt von den Stufen der Abzeichen: ab {a}, {b} und {c} erreichten Stufen. Beta: Regeln können sich ändern.', { a: RANG_AB[0], b: RANG_AB[1], c: RANG_AB[2] })}</span>
      </p>
      <Betreiber />
    </div>
  );
}
