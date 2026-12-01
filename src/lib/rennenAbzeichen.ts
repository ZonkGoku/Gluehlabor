// Abzeichen fürs Schlittenfahren. Wie beim Glühwein-Pass wird alles aus den Rennen berechnet, in denen dieses Gerät fährt: ohne Anmeldung, nichts wird gespeichert.
// Reine Funktionen. Texte sind deutsche Schlüssel, die Oberfläche übersetzt sie.
import type { Abzeichen } from './abzeichen';
import { berechneRennen, type Rennen, type Teilnehmer } from './rennen';

/** Was ein Gerät in einem Rennen erreicht hat. */
export interface RennenErgebnis {
  ziel: number;
  fahrer: number;
  schritte: number;
  platz: number;
  imZiel: boolean;
  vorbei: boolean;
  /** Das Rennen ist vorbei und dieses Gerät hat gewonnen. */
  gewonnen: boolean;
  /** Schritte des Zweitplatzierten (null: es fährt sonst niemand) */
  zweiter: number | null;
}

type Zeile = Parameters<typeof berechneRennen>[2][number];

/** Ergebnis dieses Geräts in einem Rennen, oder null, wenn es nicht mitfährt. */
export function ergebnisVon(rennen: Rennen, teilnehmer: readonly Teilnehmer[], eintraege: readonly Zeile[], ich: string | null, jetzt: number = Date.now()): RennenErgebnis | null {
  if (!ich) return null;
  const stand = berechneRennen(rennen, teilnehmer, eintraege, jetzt);
  const meine = stand.bahnen.find((b) => b.geraet === ich);
  if (!meine) return null;
  const andere = stand.bahnen.filter((b) => b.geraet !== ich).sort((a, b) => b.schritte - a.schritte);
  return {
    ziel: rennen.ziel,
    fahrer: stand.bahnen.length,
    schritte: meine.schritte,
    platz: meine.platz,
    imZiel: meine.imZiel,
    vorbei: stand.vorbei,
    gewonnen: stand.vorbei && stand.sieger?.geraet === ich,
    zweiter: andere[0] ? andere[0].schritte : null,
  };
}

const STUFEN3 = [1, 3, 5];

export function berechneRennenAbzeichen(rennen: readonly RennenErgebnis[]): Abzeichen[] {
  const a = (id: string, name: string, text: string, symbol: string, stufen: number[], stand: number): Abzeichen => {
    const level = stufen.filter((z) => stand >= z).length;
    const ziel = stufen[Math.min(level, stufen.length - 1)];
    return { id, name, text, symbol, stufen, level, maxLevel: stufen.length, ziel, stand: Math.min(stand, ziel), erreicht: level >= 1 };
  };
  const meisteFahrer = Math.max(0, ...rennen.map((r) => r.fahrer));
  const meisteSchritte = Math.max(0, ...rennen.map((r) => r.schritte));
  const gewonnen = rennen.filter((r) => r.gewonnen);
  return [
    a('r-start', 'Auf die Plätze', 'Ein Rennen starten oder beitreten', 'ziel', [1], rennen.length),
    a('r-gruppe', 'Rennstall', 'Mit mindestens {n} Fahrern fahren', 'leute', [3, 6, 10], meisteFahrer),
    a('r-lauf', 'Dauerläufer', '{n} Schritte in einem Rennen', 'uhr', [5, 10, 20], meisteSchritte),
    a('r-spitze', 'Spitzenreiter', '{n} Mal ein Rennen anführen', 'flamme', STUFEN3, rennen.filter((r) => r.platz === 1 && r.schritte > 0 && r.fahrer > 1).length),
    a('r-ziel', 'Im Ziel', '{n} Mal mit dem Schlitten ins Ziel kommen', 'haken', STUFEN3, rennen.filter((r) => r.imZiel).length),
    a('r-sieger', 'Sieger', '{n} Rennen gewinnen', 'pokal', STUFEN3, gewonnen.length),
    a('r-foto', 'Fotofinish', '{n} Mal gewinnen, obwohl jemand einen Schritt vor dem Ziel war', 'siegel', [1, 2, 3], gewonnen.filter((r) => r.zweiter !== null && r.zweiter >= r.ziel - 1).length),
    a('r-stamm', 'Stammfahrer', '{n} Rennen mitfahren', 'profil', [3, 5, 10], rennen.length),
  ];
}
