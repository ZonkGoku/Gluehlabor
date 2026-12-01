// Bewerter-Tabelle (Beta): Wer hat in dieser Saison am meisten bewertet? Ein Punkt je Bewertung, zwei Punkte je Bewertung mit Foto.
// Plätze wie in der Bundesliga-Tabelle: bei gleichen Punkten mehr Bewertungen, dann nach Name; gleiche Werte teilen sich den Platz.
// Der Pfeil vergleicht mit dem Stand zu einem früheren Zeitpunkt (Standard: gestern). Reine Funktionen, alles aus den öffentlichen Bewertungen.

export const PUNKT_BEWERTUNG = 1;
export const PUNKT_MIT_FOTO = 2;

export interface TabellenEintrag {
  id: string;
  geraet?: string;
  name?: string;
  pruefstelle?: boolean;
  saison: number;
  erstelltAm: number;
  versteckt?: boolean;
  /** Foto für alle sichtbar (Adresse vom Server) */
  foto?: string;
  /** Eigenes Foto, das öffentlich hochgeladen werden soll oder wurde */
  fotoBlob?: unknown;
  fotoOeffentlich?: boolean;
  sync?: string;
}

export type Pfeil = 'hoch' | 'runter' | 'gleich' | 'neu';

export interface BewerterZeile {
  /** Schlüssel der Person: der Name (ohne Groß/Klein), sonst die Geräte-Kennung */
  geraet: string;
  /** Alle Geräte, die zu dieser Person zählen (wer auf zwei Geräten mit demselben Namen bewertet, steht nur einmal da) */
  geraete: string[];
  name: string;
  pruefstelle: boolean;
  bewertungen: number;
  fotos: number;
  punkte: number;
  platz: number;
  /** Platz zum Vergleichszeitpunkt, null: damals noch nicht dabei */
  vorher: number | null;
  pfeil: Pfeil;
  /** Wie viele Plätze gewonnen (positiv) oder verloren (negativ) */
  diff: number;
}

const zaehlt = (e: TabellenEintrag): boolean =>
  !!e.geraet && e.geraet !== 'bestand-pruefstelle' && !e.id.startsWith('import-') && !e.versteckt && e.sync !== 'abgelehnt';
/** Name als Vergleichsschlüssel: Groß/Klein, Leerzeichen und Akzente egal. */
const normName = (n: string): string => n.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const mitFoto = (e: TabellenEintrag): boolean => Boolean(e.foto) || Boolean(e.fotoBlob && e.fotoOeffentlich);

interface Roh {
  geraet: string;
  geraete: string[];
  name: string;
  pruefstelle: boolean;
  bewertungen: number;
  fotos: number;
  punkte: number;
}

/** Welche Person ein Gerät ist: der aktuelle Name (ohne Groß/Klein, Leerzeichen, Akzente), ohne Namen das Gerät selbst. */
export function personVonGeraet(eintraege: readonly TabellenEintrag[]): Map<string, string> {
  const nameVon = new Map<string, { name: string; zeit: number }>();
  for (const e of eintraege) {
    const n = e.name?.trim();
    if (!e.geraet || !n) continue;
    const alt = nameVon.get(e.geraet);
    if (!alt || e.erstelltAm >= alt.zeit) nameVon.set(e.geraet, { name: n, zeit: e.erstelltAm });
  }
  const r = new Map<string, string>();
  for (const e of eintraege) if (e.geraet && !r.has(e.geraet)) r.set(e.geraet, nameVon.has(e.geraet) ? `name:${normName((nameVon.get(e.geraet) as { name: string }).name)}` : `geraet:${e.geraet}`);
  return r;
}

function sammle(eintraege: readonly TabellenEintrag[], saison: number, bis: number): Roh[] {
  const gueltig = eintraege.filter((e) => zaehlt(e) && e.saison === saison && e.erstelltAm <= bis);
  // Aktueller Name je Gerät (die neueste Bewertung mit Namen): auch ältere Bewertungen desselben Geräts laufen unter diesem Namen
  const nameVon = new Map<string, { name: string; zeit: number }>();
  for (const e of gueltig) {
    const n = e.name?.trim();
    const alt = nameVon.get(e.geraet as string);
    if (n && (!alt || e.erstelltAm >= alt.zeit)) nameVon.set(e.geraet as string, { name: n, zeit: e.erstelltAm });
  }
  // Wer auf mehreren Geräten (Handy, Browser) unter demselben Namen bewertet, ist eine Person
  const je = new Map<string, Roh & { zuletzt: number }>();
  for (const e of gueltig) {
    const g = e.geraet as string;
    const n = nameVon.get(g);
    const schluessel = n ? `name:${normName(n.name)}` : `geraet:${g}`;
    const r = je.get(schluessel) ?? { geraet: schluessel, geraete: [], name: '', pruefstelle: false, bewertungen: 0, fotos: 0, punkte: 0, zuletzt: 0 };
    if (!r.geraete.includes(g)) r.geraete.push(g);
    const foto = mitFoto(e);
    r.bewertungen++;
    if (foto) r.fotos++;
    r.punkte += foto ? PUNKT_MIT_FOTO : PUNKT_BEWERTUNG;
    if (n && n.zeit >= r.zuletzt) {
      r.name = n.name;
      r.zuletzt = n.zeit;
    }
    if (e.pruefstelle) r.pruefstelle = true;
    je.set(schluessel, r);
  }
  return [...je.values()];
}

function ordne(zeilen: Roh[]): (Roh & { platz: number })[] {
  const sortiert = [...zeilen].sort((a, b) => b.punkte - a.punkte || b.bewertungen - a.bewertungen || a.name.localeCompare(b.name, 'de') || a.geraet.localeCompare(b.geraet));
  const gleich = (a: Roh, b: Roh) => a.punkte === b.punkte && a.bewertungen === b.bewertungen;
  return sortiert.map((z, i) => ({ ...z, platz: sortiert.findIndex((x) => gleich(x, z)) + 1 || i + 1 }));
}

/** Die Tabelle für eine Saison. `vergleich` ist der Zeitpunkt, mit dem die Pfeile verglichen werden (Standard: vor 24 Stunden). */
export function baueBewerterTabelle(eintraege: readonly TabellenEintrag[], saison: number, jetzt: number = Date.now(), vergleich: number = jetzt - 24 * 3_600_000): BewerterZeile[] {
  const heute = ordne(sammle(eintraege, saison, jetzt));
  const frueher = new Map(ordne(sammle(eintraege, saison, vergleich)).map((z) => [z.geraet, z.platz]));
  const hatVergleich = frueher.size > 0;
  return heute.map((z) => {
    const v = frueher.get(z.geraet) ?? null;
    const diff = v === null ? 0 : v - z.platz;
    const pfeil: Pfeil = !hatVergleich || v === null ? (hatVergleich ? 'neu' : 'gleich') : diff > 0 ? 'hoch' : diff < 0 ? 'runter' : 'gleich';
    return { geraet: z.geraet, geraete: z.geraete, name: z.name || '', pruefstelle: z.pruefstelle, bewertungen: z.bewertungen, fotos: z.fotos, punkte: z.punkte, platz: z.platz, vorher: v, pfeil, diff };
  });
}
