// Statistik: Benutzt ihr die Skala noch brauchbar? Reine Funktionen.

import { aktuelleSprache, t, kriteriumLabel } from '../i18n';
import { KRITERIEN, type Eintrag, type Gewichte, type Kriterium } from './modell';
import { halbSterne } from './format';
import { bewerte } from './scoring';

export interface KriteriumStatistik {
  kriterium: Kriterium;
  n: number;
  mittel: number | null;
  min: number | null;
  max: number | null;
  /** max − min, wie im alten Sheet. */
  spanne: number | null;
  /** Standardabweichung der Grundgesamtheit (STDEVP). */
  streuung: number | null;
  /** Tatsächlich vergebene Stufen, aufsteigend. */
  stufen: number[];
  /** Pearson-Korrelation mit Geschmack (paarweise vollständige Einträge). null für Geschmack selbst. */
  korrGeschmack: number | null;
}

export function mittelwert(xs: readonly number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** Standardabweichung der Grundgesamtheit. */
export function streuung(xs: readonly number[]): number | null {
  const m = mittelwert(xs);
  if (m === null) return null;
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
}

/** Pearson-Korrelation. null bei weniger als 3 Paaren oder ohne Varianz. */
export function korrelation(xs: readonly number[], ys: readonly number[]): number | null {
  if (xs.length !== ys.length || xs.length < 3) return null;
  const mx = mittelwert(xs)!;
  const my = mittelwert(ys)!;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  if (sxx === 0 || syy === 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

function paare(eintraege: readonly Eintrag[], a: Kriterium, b: Kriterium): [number[], number[]] {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const e of eintraege) {
    const x = e.noten[a];
    const y = e.noten[b];
    if (x !== null && y !== null) {
      xs.push(x);
      ys.push(y);
    }
  }
  return [xs, ys];
}

export function korrelationZwischen(eintraege: readonly Eintrag[], a: Kriterium, b: Kriterium): number | null {
  const [xs, ys] = paare(eintraege, a, b);
  return korrelation(xs, ys);
}

export function kriteriumStatistik(eintraege: readonly Eintrag[], k: Kriterium): KriteriumStatistik {
  const werte = eintraege.map((e) => e.noten[k]).filter((x): x is number => x !== null);
  const min = werte.length ? Math.min(...werte) : null;
  const max = werte.length ? Math.max(...werte) : null;
  return {
    kriterium: k,
    n: werte.length,
    mittel: mittelwert(werte),
    min,
    max,
    spanne: min === null || max === null ? null : max - min,
    streuung: streuung(werte),
    stufen: [...new Set(werte)].sort((a, b) => a - b),
    korrGeschmack: k === 'geschmack' ? null : korrelationZwischen(eintraege, k, 'geschmack'),
  };
}

export interface Ueberblick {
  eintraege: number;
  einzelnoten: number;
  zehner: number;
  einsOderZwei: number;
  beste: number | null;
  schlechteste: number | null;
  /** Durchschnittliche Gesamtnote. */
  mittelGesamt: number | null;
  spanneGesamt: number | null;
  /** Wie viele der zehn Stufen über alle Kriterien mindestens einmal vergeben wurden. */
  genutzteStufen: number;
}

export function ueberblick(eintraege: readonly Eintrag[], gewichte: Gewichte): Ueberblick {
  const noten = eintraege.flatMap((e) => KRITERIEN.map((k) => e.noten[k])).filter((x): x is number => x !== null);
  const gesamt = eintraege.map((e) => bewerte(e.noten, gewichte).gesamt).filter((x): x is number => x !== null);
  const beste = gesamt.length ? Math.max(...gesamt) : null;
  const schlechteste = gesamt.length ? Math.min(...gesamt) : null;
  return {
    eintraege: eintraege.length,
    einzelnoten: noten.length,
    zehner: noten.filter((n) => n === 10).length,
    einsOderZwei: noten.filter((n) => n <= 2).length,
    beste,
    schlechteste,
    mittelGesamt: mittelwert(gesamt),
    spanneGesamt: beste === null || schlechteste === null ? null : beste - schlechteste,
    genutzteStufen: new Set(noten).size,
  };
}

export interface PegelStufe {
  /** 1..4 einzeln, 5 steht für „5 und mehr". */
  becherNr: number;
  anzahl: number;
  mittel: number | null;
}

/** Durchschnittliche Gesamtnote je Becher-Nr. des Abends. */
export function pegel(eintraege: readonly Eintrag[], gewichte: Gewichte): PegelStufe[] {
  const gruppen = new Map<number, number[]>();
  for (const e of eintraege) {
    if (e.becherNr === undefined) continue;
    const g = bewerte(e.noten, gewichte).gesamt;
    if (g === null) continue;
    const nr = Math.min(e.becherNr, 5);
    gruppen.set(nr, [...(gruppen.get(nr) ?? []), g]);
  }
  return [1, 2, 3, 4, 5].map((nr) => ({
    becherNr: nr,
    anzahl: gruppen.get(nr)?.length ?? 0,
    mittel: mittelwert(gruppen.get(nr) ?? []),
  }));
}

/** Steigung der Gesamtnote pro weiterem Becher (lineare Regression). null bei zu wenig Daten. */
export function pegelSteigung(eintraege: readonly Eintrag[], gewichte: Gewichte): { steigung: number; n: number } | null {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const e of eintraege) {
    const g = bewerte(e.noten, gewichte).gesamt;
    if (e.becherNr === undefined || g === null) continue;
    xs.push(e.becherNr);
    ys.push(g);
  }
  if (xs.length < 4 || new Set(xs).size < 2) return null;
  const mx = mittelwert(xs)!;
  const my = mittelwert(ys)!;
  let sxy = 0;
  let sxx = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * (ys[i] - my);
    sxx += (x - mx) ** 2;
  });
  return { steigung: sxy / sxx, n: xs.length };
}

export type Schwere = 'warnung' | 'hinweis' | 'gut';

export interface Befund {
  schwere: Schwere;
  text: string;
}

const KORR_SCHWELLE = 0.6;
const SPANNE_SCHWELLE = 5;

/** Kurzdiagnose je Kriterium, wie im alten Statistik-Tab. */
export function diagnose(s: KriteriumStatistik): string[] {
  const d: string[] = [];
  if (s.spanne !== null && s.n >= 3 && s.spanne < SPANNE_SCHWELLE) d.push(t('Skala zu eng'));
  if (s.korrGeschmack !== null && s.korrGeschmack > KORR_SCHWELLE) d.push(t('doppelt sich mit Geschmack'));
  if (s.streuung !== null && s.n >= 3 && s.streuung < 1) d.push(t('kaum Streuung'));
  return d;
}

const komma = (x: number, stellen = 2) => {
  const z = x.toFixed(stellen).replace('-', '−');
  return aktuelleSprache() === 'en' ? z : z.replace('.', ',');
};

/**
 * Formuliert die Auffälligkeiten als Sätze. `labels` liefert die Anzeigenamen
 * der Kriterien (aus data/anker.json), damit hier kein Text doppelt gepflegt wird.
 */
export function befunde(
  eintraege: readonly Eintrag[],
  gewichte: Gewichte,
  labelsDe: Record<Kriterium, string>,
): Befund[] {
  const labels = Object.fromEntries(KRITERIEN.map((k) => [k, kriteriumLabel(labelsDe[k])])) as Record<Kriterium, string>;
  const out: Befund[] = [];
  if (eintraege.length < 3) {
    return [{ schwere: 'hinweis', text: t('Noch zu wenige Bewertungen für eine belastbare Statistik. Ab drei geht es los.') }];
  }
  const stats = KRITERIEN.map((k) => kriteriumStatistik(eintraege, k));
  const u = ueberblick(eintraege, gewichte);

  for (const s of stats) {
    if (s.spanne !== null && s.n >= 3 && s.spanne < SPANNE_SCHWELLE) {
      out.push({
        schwere: 'warnung',
        text: t('Beim {label} habt ihr nur {min} bis {max} Sterne vergeben. Die Skala reicht bis 5 Sterne.', { label: labels[s.kriterium], min: halbSterne(s.min), max: halbSterne(s.max) }),
      });
    }
  }

  if (u.einzelnoten >= 20 && u.zehner === 0) {
    out.push({
      schwere: 'warnung',
      text: t('5 Sterne sind in {n} Einzelwertungen kein einziges Mal gefallen. Sie dürfen vergeben werden.', { n: u.einzelnoten }),
    });
  }

  for (const s of stats) {
    if (s.korrGeschmack !== null && s.korrGeschmack > KORR_SCHWELLE) {
      out.push({
        schwere: 'warnung',
        text: t('{label} läuft zu {r} mit dem Geschmack mit. Es misst kaum etwas Eigenes.', { label: labels[s.kriterium], r: komma(s.korrGeschmack) }),
      });
    }
  }

  // Starke Zusammenhänge zwischen den übrigen Kriterien, auch gegenläufige.
  for (let i = 1; i < KRITERIEN.length; i++) {
    for (let j = i + 1; j < KRITERIEN.length; j++) {
      const a = KRITERIEN[i];
      const b = KRITERIEN[j];
      const r = korrelationZwischen(eintraege, a, b);
      if (r !== null && Math.abs(r) > KORR_SCHWELLE) {
        out.push({
          schwere: 'hinweis',
          text:
            r > 0
              ? t('{a} und {b} hängen zu {r} zusammen. Vielleicht bewertet ihr dasselbe zweimal.', { a: labels[a], b: labels[b], r: komma(r) })
              : t('{a} und {b} laufen gegeneinander ({r}). Gutes Personal an ungemütlichen Ständen, oder umgekehrt.', { a: labels[a], b: labels[b], r: komma(r) }),
        });
      }
    }
  }

  const st = pegelSteigung(eintraege, gewichte);
  if (st === null) {
    out.push({
      schwere: 'hinweis',
      text: t('Ob der Pegel mitbewertet wird, lässt sich noch nicht sagen. Dafür fehlt die Becher-Nr. bei genug Einträgen.'),
    });
  } else if (st.steigung > 0.25) {
    out.push({
      schwere: 'warnung',
      text: t('Mit jedem weiteren Becher steigen die Sterne um {n}. Ihr bewertet den Pegel, nicht den Wein.', { n: komma(st.steigung / 2) }),
    });
  } else {
    out.push({
      schwere: 'gut',
      text: t('Die Sterne steigen nicht mit der Becher-Nr. Der Pegel bewertet nicht mit.'),
    });
  }

  if (!out.some((b) => b.schwere === 'warnung')) {
    out.unshift({ schwere: 'gut', text: t('Keine Auffälligkeiten. Ihr nutzt die Skala brauchbar.') });
  }
  return out;
}
