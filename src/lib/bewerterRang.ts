// Bewerter-Rang: Bronze, Silber oder Gold, aus den erreichten Stufen aller Glühwein-Abzeichen einer Person. Erscheint als kleine Medaille neben dem Namen.
// Reine Funktionen. Die Person ist wie in der Bewerter-Tabelle der Name (ein Name auf mehreren Geräten zählt zusammen).
import { berechneAbzeichen } from './abzeichen';
import { personVonGeraet, type TabellenEintrag } from './bewerterTabelle';
import { DEFAULT_GEWICHTE, type Eintrag, type Gewichte } from './modell';
import type { MarktListe } from './orte';
import { baueStaende } from './staende';

export type RangStufe = 0 | 1 | 2 | 3;

/** Ab so vielen erreichten Abzeichen-Stufen (alle Abzeichen zusammen, Bronze = 1, Silber = 2, Gold = 3 je Abzeichen) gibt es Bronze, Silber, Gold. */
export const RANG_AB = [3, 10, 20] as const;
export const RANG_NAME = ['', 'Bronze', 'Silber', 'Gold'] as const;

export const rangFuer = (punkte: number): RangStufe => (punkte >= RANG_AB[2] ? 3 : punkte >= RANG_AB[1] ? 2 : punkte >= RANG_AB[0] ? 1 : 0);

type Roh = Eintrag & TabellenEintrag;
const gilt = (e: Roh) => !!e.geraet && e.geraet !== 'bestand-pruefstelle' && !e.id.startsWith('import-') && e.sync !== 'bestand' && !e.versteckt;

/** Rang je Gerät: wer unter demselben Namen auf mehreren Geräten bewertet, hat auf allen denselben Rang. */
export function baueRaenge(alle: readonly Roh[], liste: MarktListe, gewichte: Gewichte = DEFAULT_GEWICHTE): Map<string, { stufe: RangStufe; punkte: number }> {
  const gueltig = alle.filter(gilt);
  const person = personVonGeraet(gueltig);
  const topDeals = new Set(baueStaende(alle, liste, gewichte).filter((s) => s.deal.top).map((s) => s.id));
  const je = new Map<string, Roh[]>();
  for (const e of gueltig) {
    const k = person.get(e.geraet as string) as string;
    je.set(k, [...(je.get(k) ?? []), e]);
  }
  const rang = new Map<string, { stufe: RangStufe; punkte: number }>();
  for (const [k, meine] of je) {
    const punkte = berechneAbzeichen(meine, alle, liste, gewichte, topDeals).reduce((n, a) => n + a.level, 0);
    const wert = { stufe: rangFuer(punkte), punkte };
    for (const e of meine) rang.set(e.geraet as string, wert);
    void k;
  }
  return rang;
}
