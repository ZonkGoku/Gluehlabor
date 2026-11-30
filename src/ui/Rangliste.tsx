// Rangliste „Night Market": die ersten drei als Sammelkarten zum Wischen, danach die Liste.
import { useState } from 'preact/hooks';
import { standardSaison } from '../lib/startseite';
import { schluessel } from '../lib/ortssuche';
import { filtere, saisons } from '../lib/auswertung';
import { baueStaende, type Quelle } from '../lib/staende';
import { stadtVon } from '../lib/orte';
import { Betreiber } from './bausteine';
import { useAktuell } from './hooks';
import { useEintraege, useGewichte, useSaison } from './daten';
import { useEinblenden } from './nacht/bewegung';
import { DealMarke } from './nacht/DealMarke';
import { PruefSiegel } from './nacht/PruefSiegel';
import { FilterLeiste } from './nacht/FilterLeiste';
import { guenstigste, preisKlasse, referenzVon } from '../lib/preisklasse';
import { DealZeile, PreisZeile, StandZeile } from './nacht/StandKarten';
import { MARKTLISTE } from './stammdaten';
import { t, tn } from '../i18n';

export function Rangliste() {
  useAktuell();
  const alle = useEintraege();
  const gewichte = useGewichte();
  // Standard ist die laufende Saison (2026); ältere Saisons stehen unter „Mehr Filter".
  const [saison, setSaison] = useSaison(alle);
  const [stadt, setStadt] = useState<string>('alle');
  const [markt, setMarkt] = useState<string>('alle');
  const [suche, setSuche] = useState('');
  const [quelle, setQuelle] = useState<Quelle>('alle');
  const [ansicht, setAnsicht] = useState<'gesamt' | 'deals' | 'preis'>(() => (location.hash.includes('deals') ? 'deals' : 'gesamt'));
  const wurzel = useEinblenden<HTMLDivElement>();
  if (!alle) return null;

  const jahre = [...new Set([...saisons(alle), new Date().getFullYear()])].sort();
  // Märkte nach Stadt gruppiert; „stadt:<Name>" filtert eine ganze Stadt.
  const gruppen = new Map<string, Set<string>>();
  for (const e of alle) {
    const st = stadtVon(MARKTLISTE, e) ?? 'Ohne Stadt';
    gruppen.set(st, (gruppen.get(st) ?? new Set()).add(e.markt));
  }
  const staedteListe = [...gruppen.entries()].sort(([a], [b]) =>
    a === 'Ohne Stadt' ? 1 : b === 'Ohne Stadt' ? -1 : a.localeCompare(b, 'de'),
  );
  const marktListe = [...(gruppen.get(stadt) ?? [])].filter((m) => m !== 'Sonstiger').sort((a, b) => a.localeCompare(b, 'de'));
  const waehleStadt = (neu: string) => {
    setStadt(neu);
    setMarkt('alle');
  };
  const filter = stadt === 'alle' ? { saison, markt: 'alle' } : markt === 'alle' ? { saison, markt: 'alle', stadt } : { saison, markt };
  const gewaehlt = filtere(alle, filter, MARKTLISTE);
  const alleZeilen = baueStaende(gewaehlt, MARKTLISTE, gewichte, quelle);
  const gesucht = schluessel(suche);
  // Suche nur nach Namen, der Platz bleibt der der ganzen Liste
  const zeilen = gesucht ? alleZeilen.filter((s) => schluessel(s.stand).includes(gesucht)) : alleZeilen;
  const bewertungen = zeilen.reduce((n, s) => n + s.wert.anzahl, 0);
  const referenz = referenzVon(alleZeilen);
  const guenstig = guenstigste(zeilen);
  const deals = zeilen.filter((s) => s.deal.punkte !== null).sort((a, b) => (a.deal.rang ?? 1e9) - (b.deal.rang ?? 1e9));

  return (
    <div class="nm">
      <FilterLeiste
        kopfzeile={`${tn(zeilen.length, '{n} Stand', '{n} Stände')} · ${tn(bewertungen, '{n} Bewertung', '{n} Bewertungen')}`}
        stadt={stadt}
        staedte={staedteListe.map(([st]) => st)}
        setStadt={waehleStadt}
        ansicht={ansicht}
        setAnsicht={setAnsicht}
        saison={saison as number | 'alle'}
        standardSaison={standardSaison(alle, new Date().getFullYear())}
        jahre={jahre}
        setSaison={setSaison as (s: number | 'alle') => void}
        quelle={quelle}
        setQuelle={setQuelle}
        markt={markt}
        maerkte={marktListe}
        setMarkt={setMarkt}
        suche={suche}
        setSuche={setSuche}
      />

      {zeilen.length === 0 ? (
        <div class="glas rounded-3xl p-8 text-center">
          <p class="font-display text-3xl uppercase tracking-wide text-eis">{t('Keine Stände für diese Auswahl')}</p>
          <p class="mt-2 text-dunst">{suche ? t('Nichts gefunden. Anderen Namen versuchen.') : t('Andere Saison, anderen Markt oder eine andere Wertung wählen.')}</p>
        </div>
      ) : (
        ansicht === 'preis' ? (
          <div ref={wurzel}>
            {guenstig.length === 0 ? (
              <p class="glas rounded-3xl p-6 text-center text-dunst">{t('Noch keine Preise für diese Auswahl.')}</p>
            ) : (
              <ol class="grid grid-cols-1 gap-2 md:grid-cols-2">
                {guenstig.map((s, i) => (
                  <li data-ein class="min-w-0">
                    <PreisZeile stand={s} rang={i + 1} preisKlasse={preisKlasse(s.preis.median, referenz)} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : ansicht === 'deals' ? (
          <div ref={wurzel}>
            <p class="mb-3 text-sm text-dunst">
              {t('Top Deals: guter Glühwein für wenig Geld.')}
            </p>
            {deals.length === 0 ? (
              <p class="glas rounded-3xl p-6 text-center text-dunst">{t('Noch keine Preis-Leistung für diese Auswahl.')}</p>
            ) : (
              <ol class="grid grid-cols-1 gap-2 md:grid-cols-2">
                {deals.map((s) => (
                  <li data-ein class="min-w-0">
                    <DealZeile stand={s} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : (
        <div ref={wurzel}>
          {/* Eine einzige Liste: wer vorn liegt, sieht man am Rang und an der Note, nicht an einer Sonderkarte */}
          <ol class="grid grid-cols-1 gap-2 md:grid-cols-2">
            {zeilen.map((z) => (
              <li data-ein class="min-w-0">
                <StandZeile stand={z} preisKlasse={preisKlasse(z.preis.median, referenz)} />
              </li>
            ))}
          </ol>
        </div>
        )
      )}
      {zeilen.length > 0 && (
        <p class="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-dunst">
          <span>{t('Bis zu 5 Sterne')}</span>
          <span class="inline-flex items-center gap-1.5">
            <PruefSiegel groesse={14} /> {t('von David & Philip getestet')}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <DealMarke /> {t('gut und günstig')}
          </span>
        </p>
      )}
      <Betreiber />
    </div>
  );
}
