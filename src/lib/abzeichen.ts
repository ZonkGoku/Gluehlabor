// Abzeichen, Stufen und Glühwein-Pass. Alles wird aus den Bewertungen eines Geräts berechnet: ohne Anmeldung, ohne Server.
// Reine Funktionen. Texte sind deutsche Schlüssel, die Oberfläche übersetzt sie.
import { abendVon } from './community';
import { DEFAULT_GEWICHTE, type Eintrag, type Gewichte } from './modell';
import { stadtVon, type MarktListe } from './orte';
import { baueStaende, standId } from './staende';

export interface Abzeichen {
  id: string;
  name: string;
  /** Was man dafür tun muss: deutsche Vorlage mit {n} für die Zielzahl der nächsten Stufe */
  text: string;
  symbol: string;
  /** Schwellen der Stufen Bronze, Silber, Gold (ein Abzeichen ohne Stufen hat nur eine) */
  stufen: number[];
  /** 0 = noch nichts, sonst die erreichte Stufe (1 bis maxLevel) */
  level: number;
  maxLevel: number;
  /** Zielwert der nächsten Stufe (bei der höchsten: ihr Wert) und bisheriger Stand, höchstens bis dahin. */
  ziel: number;
  stand: number;
  /** Mindestens die erste Stufe */
  erreicht: boolean;
}

type MitFoto = Eintrag & { fotoBlob?: unknown };

const NACHT_AB = 22;
const NACHT_BIS = 5;

/** Stunde der Erfassung in der Zeit des Geräts. */
const stunde = (e: Eintrag) => new Date(e.erstelltAm).getHours();

function zaehle<T>(liste: readonly T[], schluessel: (e: T) => string | null): number {
  return new Set(liste.map(schluessel).filter((x): x is string => x !== null)).size;
}

/** Alle Abzeichen mit Fortschritt. `meine` = Bewertungen dieses Geräts, `alle` = alle bekannten Bewertungen. */
export function berechneAbzeichen(
  meine: readonly MitFoto[],
  alle: readonly Eintrag[],
  liste: MarktListe,
  gewichte: Gewichte = DEFAULT_GEWICHTE,
  /** Stände, die gerade ein Top Deal sind (wer viele Personen berechnet, gibt sie einmal vor) */
  vorgegebeneTopDeals?: ReadonlySet<string>,
): Abzeichen[] {
  const staedte = zaehle(meine, (e) => stadtVon(liste, e));
  const maerkte = zaehle(meine, (e) => (e.markt && e.markt !== liste.sonstiger ? `${stadtVon(liste, e) ?? ''}|${e.markt}` : null));
  const abende = zaehle(meine, (e) => abendVon(e));
  const fotos = meine.filter((e) => e.fotoBlob || e.foto).length;
  const notizen = meine.filter((e) => e.notiz && e.notiz.trim()).length;
  const nacht = meine.filter((e) => stunde(e) >= NACHT_AB || stunde(e) < NACHT_BIS).length;

  // Gruppenführer: Besuche, die ich angelegt habe und bei denen mindestens zwei weitere Geräte mitbewertet haben
  const geraet = meine[0]?.geraet;
  const gruppen = new Set(
    meine
      .filter((e) => {
        if (!e.besuchId) return false;
        const andere = new Set(alle.filter((x) => x.besuchId === e.besuchId && x.geraet && x.geraet !== (e.geraet ?? geraet)).map((x) => x.geraet));
        return andere.size >= 2;
      })
      .map((e) => e.besuchId),
  ).size;

  // Top-Deal-Jäger: verschiedene Stände, die heute ein Top Deal sind und die ich bewertet habe
  const topDealStaende = vorgegebeneTopDeals ?? new Set(baueStaende(alle, liste, gewichte).filter((s) => s.deal.top).map((s) => s.id));
  const topDeals = new Set(meine.map((e) => standId(e, liste)).filter((id) => topDealStaende.has(id))).size;

  const a = (id: string, name: string, text: string, symbol: string, stufen: number[], stand: number): Abzeichen => {
    const level = stufen.filter((z) => stand >= z).length;
    const ziel = stufen[Math.min(level, stufen.length - 1)];
    return { id, name, text, symbol, stufen, level, maxLevel: stufen.length, ziel, stand: Math.min(stand, ziel), erreicht: level >= 1 };
  };
  return [
    a('erster-schluck', 'Erster Schluck', 'Die erste Bewertung abgeben', 'becher', [1], meine.length),
    a('stammgast', 'Stammgast', '{n} Bewertungen abgeben', 'flamme', [10, 25, 50], meine.length),
    a('staedtereise', 'Städtereise', 'In {n} Städten bewerten', 'pin', [3, 5, 10], staedte),
    a('marktforscher', 'Marktforscher', '{n} verschiedene Märkte bewerten', 'ziel', [5, 10, 20], maerkte),
    a('treue', 'Treue', 'An {n} verschiedenen Abenden bewerten', 'uhr', [3, 7, 14], abende),
    a('nachtschwaermer', 'Nachtschwärmer', '{n} Mal nach 22 Uhr bewerten', 'mond', [1, 5, 15], nacht),
    a('fotograf', 'Fotograf', '{n} Fotos hinzufügen', 'kamera', [5, 15, 30], fotos),
    a('schreiberling', 'Schreiberling', '{n} Notizen schreiben', 'spickzettel', [3, 10, 25], notizen),
    a('gruppenfuehrer', 'Gruppenführer', '{n} Mal mit 2 anderen über den QR-Code bewerten', 'teilen', [1, 3, 10], gruppen),
    a('top-deal-jaeger', 'Top-Deal-Jäger', '{n} Top Deals bewerten', 'pokal', [1, 5, 10], topDeals),
  ];
}

export interface Stufe {
  name: string;
  /** Ab dieser Zahl von Bewertungen. */
  ab: number;
}

export const STUFEN: readonly Stufe[] = [
  { name: 'Neuling', ab: 0 },
  { name: 'Probierer', ab: 1 },
  { name: 'Lehrling', ab: 3 },
  { name: 'Kenner', ab: 10 },
  { name: 'Glühwein-Meister', ab: 25 },
  { name: 'Legende', ab: 50 },
];

export interface StufenStand {
  stufe: Stufe;
  naechste: Stufe | null;
  /** 0 bis 1, Weg bis zur nächsten Stufe. */
  anteil: number;
  /** Wie viele Bewertungen bis zur nächsten Stufe fehlen. */
  fehlen: number;
}

export function stufeFuer(anzahl: number): StufenStand {
  let i = 0;
  while (i + 1 < STUFEN.length && anzahl >= STUFEN[i + 1].ab) i++;
  const stufe = STUFEN[i];
  const naechste = STUFEN[i + 1] ?? null;
  if (!naechste) return { stufe, naechste, anteil: 1, fehlen: 0 };
  return { stufe, naechste, anteil: (anzahl - stufe.ab) / (naechste.ab - stufe.ab), fehlen: naechste.ab - anzahl };
}

/** Stempel im Glühwein-Pass: eine Stadt mit der Zahl der Bewertungen dort, meistbesuchte zuerst. */
export function passStempel(meine: readonly Eintrag[], liste: MarktListe): { stadt: string; anzahl: number }[] {
  const z = new Map<string, number>();
  for (const e of meine) {
    const s = stadtVon(liste, e);
    if (s) z.set(s, (z.get(s) ?? 0) + 1);
  }
  return [...z.entries()].map(([stadt, anzahl]) => ({ stadt, anzahl })).sort((a, b) => b.anzahl - a.anzahl || a.stadt.localeCompare(b.stadt, 'de'));
}

/** Abzeichen, die durch diese eine Bewertung neu dazugekommen sind oder eine höhere Stufe erreicht haben. */
export function neueAbzeichen(meine: readonly MitFoto[], alle: readonly Eintrag[], liste: MarktListe, neueId: string, gewichte: Gewichte = DEFAULT_GEWICHTE): Abzeichen[] {
  const vorher = new Map(
    berechneAbzeichen(
      meine.filter((e) => e.id !== neueId),
      alle.filter((e) => e.id !== neueId),
      liste,
      gewichte,
    ).map((x) => [x.id, x.level]),
  );
  return berechneAbzeichen(meine, alle, liste, gewichte).filter((x) => x.level > (vorher.get(x.id) ?? 0));
}
