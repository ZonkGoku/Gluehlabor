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

export const RENNEN_STAMM = 3;
export const RENNEN_GRUPPE = 3;
export const RENNEN_DAUERLAUF = 5;

export function berechneRennenAbzeichen(rennen: readonly RennenErgebnis[]): Abzeichen[] {
  const a = (id: string, name: string, text: string, symbol: string, ziel: number, stand: number): Abzeichen => ({ id, name, text, symbol, ziel, stand: Math.min(stand, ziel), erreicht: stand >= ziel });
  const meisteFahrer = Math.max(0, ...rennen.map((r) => r.fahrer));
  const meisteSchritte = Math.max(0, ...rennen.map((r) => r.schritte));
  const gewonnen = rennen.filter((r) => r.gewonnen);
  return [
    a('r-start', 'Auf die Plätze', 'Ein Rennen starten oder beitreten', 'ziel', 1, rennen.length),
    a('r-gruppe', 'Rennstall', 'Mit mindestens 3 Fahrern fahren', 'leute', RENNEN_GRUPPE, meisteFahrer),
    a('r-lauf', 'Dauerläufer', '5 Schritte in einem Rennen', 'uhr', RENNEN_DAUERLAUF, meisteSchritte),
    a('r-spitze', 'Spitzenreiter', 'Ein Rennen anführen', 'flamme', 1, rennen.some((r) => r.platz === 1 && r.schritte > 0 && r.fahrer > 1) ? 1 : 0),
    a('r-ziel', 'Im Ziel', 'Mit dem Schlitten ins Ziel kommen', 'haken', 1, rennen.some((r) => r.imZiel) ? 1 : 0),
    a('r-sieger', 'Sieger', 'Ein Rennen gewinnen', 'pokal', 1, gewonnen.length),
    a('r-foto', 'Fotofinish', 'Gewinnen, obwohl jemand einen Schritt vor dem Ziel war', 'siegel', 1, gewonnen.some((r) => r.zweiter !== null && r.zweiter >= r.ziel - 1) ? 1 : 0),
    a('r-stamm', 'Stammfahrer', '3 Rennen mitfahren', 'profil', RENNEN_STAMM, rennen.length),
  ];
}
