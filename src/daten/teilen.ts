// Einladen: erst das Teilen-Menü des Betriebssystems (navigator.share: AirDrop, Quick Share, WhatsApp, iMessage …), sonst den Link kopieren.
// Muss direkt aus einem Tipp aufgerufen werden (vor dem ersten await), sonst lehnt der Browser das Teilen ab.
export interface Einladung {
  titel: string;
  text: string;
  url: string;
}

/** geteilt: Menü benutzt · abgebrochen: Menü weggetippt (kein Fehler) · kopiert: Link liegt in der Zwischenablage · manuell: nichts ging, der Link muss von Hand kopiert werden */
export type TeilenErgebnis = 'geteilt' | 'abgebrochen' | 'kopiert' | 'manuell';

export const kannTeilen = (e: Einladung): boolean => typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare({ title: e.titel, text: e.text, url: e.url }));

export async function teile(e: Einladung): Promise<TeilenErgebnis> {
  if (kannTeilen(e)) {
    try {
      await navigator.share({ title: e.titel, text: e.text, url: e.url });
      return 'geteilt';
    } catch (err) {
      // Wer das Menü wegtippt, bekommt keinen Fehler und keinen zweiten Dialog
      if (err instanceof DOMException && err.name === 'AbortError') return 'abgebrochen';
      // Anderer Fehler (z. B. nicht erlaubt): weiter zum Kopieren
    }
  }
  try {
    await navigator.clipboard.writeText(e.url);
    return 'kopiert';
  } catch {
    return 'manuell';
  }
}
