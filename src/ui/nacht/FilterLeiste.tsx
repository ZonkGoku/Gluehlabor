// Filter der Rangliste in einer Leiste (Entwurf, drei Varianten per ?filter=a|b|c im Link).
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { Symbol } from '../Symbol';
import { Chips } from './Chips';
import { t } from '../../i18n';

export type Ansicht = 'gesamt' | 'deals' | 'preis';
export type QuelleF = 'alle' | 'pruefstelle' | 'community';

export interface FilterProps {
  stadt: string;
  staedte: string[];
  setStadt: (s: string) => void;
  ansicht: Ansicht;
  setAnsicht: (a: Ansicht) => void;
  saison: number | 'alle';
  standardSaison: number;
  jahre: number[];
  setSaison: (s: number | 'alle') => void;
  quelle: QuelleF;
  setQuelle: (q: QuelleF) => void;
  markt: string;
  maerkte: string[];
  setMarkt: (m: string) => void;
  suche: string;
  setSuche: (s: string) => void;
  kopfzeile: string;
}

const ANSICHT_LABEL = (a: Ansicht) => (a === 'gesamt' ? t('Beste') : a === 'deals' ? t('Top Deals') : t('Günstigste'));
/** Schaltflächen innerhalb einer Glas-Leiste: kein eigener Hintergrund, nur ein feiner Rand. */
const FLACH = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-rand px-4 text-sm font-semibold text-eis transition hover:bg-flaeche-hover';
const PILLE = 'glas inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-eis';

function Blatt({ titel, zu, children }: { titel: string; zu: () => void; children: ComponentChildren }) {
  return (
    <div class="nm fixed inset-0 z-50 flex items-end bg-black/55" onClick={zu}>
      <div class="glas-stark max-h-[80vh] w-full overflow-y-auto rounded-t-3xl p-5 pb-8" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titel}>
        <div class="mb-3 flex items-center justify-between">
          <b class="font-display text-2xl uppercase tracking-wide text-eis">{titel}</b>
          <button type="button" onClick={zu} aria-label={t('Schließen')} class="grid size-11 place-items-center rounded-full text-dunst">
            <Symbol name="schliessen" groesse={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const ZEILE = (an: boolean) =>
  `flex min-h-[48px] w-full items-center justify-between rounded-2xl px-4 text-left text-base ${an ? 'bg-[rgb(255_200_87/0.16)] font-semibold text-gold-300' : 'text-eis'}`;

export function FilterLeiste(p: FilterProps) {
  const v = /filter=([abcd])/.exec(location.hash)?.[1] ?? 'd';
  const [blatt, setBlatt] = useState<null | 'stadt' | 'sort' | 'filter'>(null);
  const [suchOffen, setSuchOffen] = useState(false);
  const aktive = [
    p.saison !== p.standardSaison ? (p.saison === 'alle' ? t('Alle Saisons') : String(p.saison)) : null,
    p.quelle !== 'alle' ? (p.quelle === 'pruefstelle' ? t('Prüfstelle') : t('Community')) : null,
    p.markt !== 'alle' ? p.markt : null,
  ].filter(Boolean) as string[];
  const stadtText = p.stadt === 'alle' ? t('Ganz Deutschland') : p.stadt;
  const filterKnopf = (
    <button type="button" class={PILLE} onClick={() => setBlatt('filter')}>
      <Symbol name="einstellungen" groesse={16} /> {t('Filter')}
      {aktive.length > 0 && <span class="rounded-full bg-gold-400 px-1.5 font-mono text-xs text-[#1a1020]">{aktive.length}</span>}
    </button>
  );
  const stadtKnopf = (
    <button type="button" class={PILLE} onClick={() => setBlatt('stadt')}>
      <Symbol name="pin" groesse={16} /> {stadtText} <span class="rotate-90 text-dunst"><Symbol name="pfeil" groesse={12} /></span>
    </button>
  );
  const sortKnopf = (
    <button type="button" class={PILLE} onClick={() => setBlatt('sort')}>
      {ANSICHT_LABEL(p.ansicht)} <span class="rotate-90 text-dunst"><Symbol name="pfeil" groesse={12} /></span>
    </button>
  );
  const suchfeld = (klasse = '') => (
    <input
      type="search"
      class={`glas min-h-[48px] w-full rounded-full px-5 text-eis placeholder:text-dunst ${klasse}`}
      placeholder={t('Stand suchen')}
      aria-label={t('Stand suchen')}
      value={p.suche}
      onInput={(e) => p.setSuche((e.target as HTMLInputElement).value)}
    />
  );
  const kopf = v === 'd' ? (
    <div class="mb-1 mt-1 flex items-center justify-between gap-3">
      <div class="flex min-w-0 items-baseline gap-3">
        <h1 class="font-display text-[32px] uppercase leading-none tracking-wide text-eis">{t('Rangliste')}</h1>
        <span class="truncate font-mono text-[11px] uppercase tracking-wider text-gold-300">{p.kopfzeile.split(' · ')[0]}</span>
      </div>
      <span class="flex shrink-0 gap-1">
        <a href="#/entdecken" aria-label={t('Karte und Zahlen')} class="grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="uebersicht" groesse={20} /></a>
        <a href="#/bewerter" aria-label={t('Bewerter-Tabelle')} title={t('Bewerter-Tabelle')} class="grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="leute" groesse={20} /></a>
        <a href="#/fotos" aria-label={t('Fotos')} class="grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="kamera" groesse={20} /></a>
      </span>
    </div>
  ) : (
    <div class="mb-3 mt-2 flex items-end justify-between gap-3">
      <div class="min-w-0">
        <p class="etikett !text-gold-300">{p.kopfzeile}</p>
        <h1 class="mt-1 font-display text-[40px] uppercase leading-none tracking-wide text-eis">{t('Rangliste')}</h1>
      </div>
      <span class="flex shrink-0 gap-1">
        <a href="#/entdecken" aria-label={t('Karte und Zahlen')} class="glas grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="uebersicht" groesse={20} /></a>
        <a href="#/bewerter" aria-label={t('Bewerter-Tabelle')} class="glas grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="leute" groesse={20} /></a>
        <a href="#/fotos" aria-label={t('Fotos')} class="glas grid size-11 place-items-center rounded-full text-gold-300"><Symbol name="kamera" groesse={20} /></a>
      </span>
    </div>
  );
  const chipsAktiv = aktive.length > 0 && (
    <div class="mt-2 flex flex-wrap gap-2">
      {aktive.map((a) => (
        <span class="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-gold-300/70 px-3 text-sm text-gold-300">{a}</span>
      ))}
      <button type="button" class="min-h-[36px] px-2 text-sm text-dunst underline" onClick={() => { p.setSaison(p.standardSaison); p.setQuelle('alle'); p.setMarkt('alle'); }}>
        {t('Zurücksetzen')}
      </button>
    </div>
  );
  return (
    <div class="mb-4">
      {kopf}
      {v === 'a' && (
        <div class="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <button type="button" class={`${PILLE} !px-3`} aria-label={t('Stand suchen')} onClick={() => setSuchOffen(!suchOffen)}>
            <Symbol name="lupe" groesse={18} />
          </button>
          {stadtKnopf}
          {sortKnopf}
          {filterKnopf}
        </div>
      )}
      {v === 'a' && suchOffen && <div class="mt-2">{suchfeld()}</div>}
      {v === 'b' && (
        <>
          <div class="flex items-center gap-2">
            <span class="relative min-w-0 flex-1">{suchfeld('!pr-14')}</span>
            <button type="button" aria-label={t('Filter')} class={`${PILLE} !px-3.5`} onClick={() => setBlatt('filter')}>
              <Symbol name="einstellungen" groesse={20} />
              {aktive.length > 0 && <span class="rounded-full bg-gold-400 px-1.5 font-mono text-xs text-[#1a1020]">{aktive.length}</span>}
            </button>
          </div>
          <div class="mt-2 flex gap-2">
            <Chips optionen={['gesamt', 'deals', 'preis'] as const} wert={p.ansicht} onWahl={p.setAnsicht} beschriftung={t('Ansicht')} label={ANSICHT_LABEL} />
          </div>
        </>
      )}
      {v === 'c' && (
        <div class="sticky top-[var(--kopf-h,64px)] z-20 -mx-4 flex gap-2 overflow-x-auto bg-[rgb(7_11_26/0.88)] px-4 py-2 backdrop-blur-xl">
          {stadtKnopf}
          {sortKnopf}
          {filterKnopf}
        </div>
      )}
      {v === 'd' && (
        <div class="glas-stark sticky top-[calc(var(--kopf-h,64px)+8px)] z-20 mt-2 flex items-center gap-1.5 rounded-full p-1.5">
          <button type="button" class={`${FLACH} !px-3`} aria-label={t('Stand suchen')} aria-expanded={suchOffen} onClick={() => setSuchOffen(!suchOffen)}>
            <Symbol name="lupe" groesse={18} />
          </button>
          <button type="button" class={`${FLACH} min-w-0 flex-1 justify-center !px-3`} onClick={() => setBlatt('stadt')}>
            <Symbol name="pin" groesse={16} /> <span class="truncate">{p.stadt === 'alle' ? t('Deutschland') : p.stadt}</span> <span class="rotate-90 text-dunst"><Symbol name="pfeil" groesse={12} /></span>
          </button>
          <button type="button" class={`${FLACH} shrink-0`} onClick={() => setBlatt('sort')}>{ANSICHT_LABEL(p.ansicht)} <span class="rotate-90 text-dunst"><Symbol name="pfeil" groesse={12} /></span></button>
          <button type="button" class={`${FLACH} !px-3`} aria-label={t('Filter')} onClick={() => setBlatt('filter')}>
            <Symbol name="einstellungen" groesse={18} />
            {aktive.length > 0 && <span class="rounded-full bg-gold-400 px-1.5 font-mono text-xs text-[#1a1020]">{aktive.length}</span>}
          </button>
        </div>
      )}
      {v === 'd' && suchOffen && <div class="mt-1">{suchfeld()}</div>}
      {v === 'c' && <div class="mt-1">{suchfeld()}</div>}
      {chipsAktiv}

      {blatt === 'stadt' && (
        <Blatt titel={t('Stadt')} zu={() => setBlatt(null)}>
          <div class="grid gap-1">
            {['alle', ...p.staedte].map((s) => (
              <button type="button" class={ZEILE(p.stadt === s)} onClick={() => { p.setStadt(s); setBlatt(null); }}>
                {s === 'alle' ? t('Ganz Deutschland') : s}
                {p.stadt === s && <Symbol name="haken" groesse={18} />}
              </button>
            ))}
          </div>
        </Blatt>
      )}
      {blatt === 'sort' && (
        <Blatt titel={t('Sortieren')} zu={() => setBlatt(null)}>
          <div class="grid gap-1">
            {(['gesamt', 'deals', 'preis'] as Ansicht[]).map((a) => (
              <button type="button" class={ZEILE(p.ansicht === a)} onClick={() => { p.setAnsicht(a); setBlatt(null); }}>
                {ANSICHT_LABEL(a)}
                {p.ansicht === a && <Symbol name="haken" groesse={18} />}
              </button>
            ))}
          </div>
        </Blatt>
      )}
      {blatt === 'filter' && (
        <Blatt titel={t('Filter')} zu={() => setBlatt(null)}>
          <div class="grid gap-4">
            <div>
              <p class="etikett mb-2">{t('Saison')}</p>
              <Chips optionen={['alle', ...p.jahre] as (number | 'alle')[]} wert={p.saison} onWahl={p.setSaison} beschriftung={t('Saison')} label={(o) => (o === 'alle' ? t('Alle') : String(o))} />
            </div>
            <div>
              <p class="etikett mb-2">{t('Wertung von')}</p>
              <Chips optionen={['alle', 'pruefstelle', 'community'] as QuelleF[]} wert={p.quelle} onWahl={p.setQuelle} beschriftung={t('Wertung von')} label={(o) => (o === 'alle' ? t('Alle') : o === 'pruefstelle' ? t('Prüfstelle') : t('Community'))} />
            </div>
            {p.stadt !== 'alle' && p.maerkte.length > 0 && (
              <div>
                <p class="etikett mb-2">{t('Markt')}</p>
                <div class="flex flex-wrap gap-2">
                  {['alle', ...p.maerkte].map((m) => (
                    <button type="button" class={`min-h-[44px] rounded-full border-2 px-4 text-sm ${p.markt === m ? 'border-gold-400 text-gold-300' : 'border-[var(--nm-bedienung)] text-eis'}`} onClick={() => p.setMarkt(m)}>
                      {m === 'alle' ? t('Alle') : m}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button type="button" class="min-h-[52px] rounded-full font-semibold text-[#1a1020]" style={{ background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)' }} onClick={() => setBlatt(null)}>
              {t('Fertig')}
            </button>
          </div>
        </Blatt>
      )}
    </div>
  );
}
