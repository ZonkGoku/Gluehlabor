// Darstellung dieses Geräts: Theme (Dunkel ist der Standard; Auto = wie System, Hell) und Menü am Rechner (Seitenleiste oder schwebende Leiste).
// Liegt in localStorage, damit es beim Start sofort bekannt ist (kein Aufblitzen, kein Springen des Layouts).
import { useEffect, useState } from 'preact/hooks';

export type Theme = 'auto' | 'hell' | 'dunkel';
export type Menue = 'seitenleiste' | 'schwebend';
export type Sparmodus = 'auto' | 'an' | 'aus';

const KEY_THEME = 'gluehlabor.theme';
const KEY_MENUE = 'gluehlabor.menue';
const KEY_SPAR = 'gluehlabor.sparmodus';

function lies(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function schreibe(key: string, wert: string): void {
  try {
    localStorage.setItem(key, wert);
  } catch {
    /* privater Modus: gilt dann nur bis zum Neuladen */
  }
}

// Standard ist das dunkle Design (Wunsch von Philip, 28.11.2026). Wer Hell oder „Wie System“ gewählt hat, behält das.
let theme: Theme = ((): Theme => {
  const v = lies(KEY_THEME);
  return v === 'hell' || v === 'auto' ? v : 'dunkel';
})();
let menue: Menue = lies(KEY_MENUE) === 'seitenleiste' ? 'seitenleiste' : 'schwebend';
let spar: Sparmodus = ((): Sparmodus => {
  const v = lies(KEY_SPAR);
  return v === 'an' || v === 'aus' ? v : 'auto';
})();
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach((h) => h());

/** Setzt das Theme am Dokument und färbt die Browserleiste mit. */
export function wendeThemeAn(t: Theme = theme): void {
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  const farben = { hell: '#FBF6F2', dunkel: '#070B1A' };
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const standard = m.media.includes('light') ? farben.hell : farben.dunkel;
    m.content = t === 'auto' ? standard : farben[t];
  });
}

/** Welches Theme gerade tatsächlich gilt (bei Auto das des Systems). */
export function aktuellesTheme(): 'hell' | 'dunkel' {
  if (theme !== 'auto') return theme;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell';
}

export function setzeTheme(t: Theme): void {
  theme = t;
  schreibe(KEY_THEME, t);
  wendeThemeAn(t);
  melde();
}

const KEY_LEISTUNG = 'gluehlabor.leistung';

/**
 * Gilt als schwach (dann starten wir ohne Schnee und Unschärfe): sehr wenig Speicher oder Kerne, Datensparmodus
 * oder ein früheres Messergebnis „langsam“. Android allein reicht nicht mehr: Schnee läuft standardmäßig, und
 * `messeLeistung` schaltet nur ab, wenn das Gerät wirklich ruckelt. Dieselbe Regel steht in public/theme-init.js.
 */
export function istSchwachesGeraet(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (
    lies(KEY_LEISTUNG) === 'langsam' ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) ||
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) ||
    nav.connection?.saveData === true
  );
}

/** Misst die Bildrate über `ms` Millisekunden; true = ruckelt (Median unter ca. 38 Bildern/s oder jedes vierte Bild über 50 ms). null = nicht messbar (Tab im Hintergrund). */
export function ruckeltEs(ms: number): Promise<boolean | null> {
  return new Promise((fertig) => {
    const abstaende: number[] = [];
    let letzte = 0;
    const start = performance.now();
    const schritt = (jetzt: number) => {
      if (document.visibilityState !== 'visible') return fertig(null);
      if (letzte) abstaende.push(jetzt - letzte);
      letzte = jetzt;
      if (jetzt - start < ms) return void requestAnimationFrame(schritt);
      if (abstaende.length < 20) return fertig(null);
      const sortiert = [...abstaende].sort((x, y) => x - y);
      const median = sortiert[Math.floor(sortiert.length / 2)];
      const lang = abstaende.filter((d) => d > 50).length / abstaende.length;
      fertig(median > 26 || lang >= 0.25);
    };
    requestAnimationFrame(schritt);
  });
}

/** Schaltet im Automatik-Modus selbst auf „weniger Effekte“, aber nur, wenn zwei Messungen hintereinander (nach dem Start und etwas später) Ruckeln zeigen. Das Ergebnis bleibt auf dem Gerät; „Aus“ oder erneut „Automatisch“ wählen setzt es zurück. */
export async function messeLeistung(): Promise<void> {
  if (spar !== 'auto' || sparmodusAktiv() || document.documentElement.hasAttribute('data-lite')) return;
  await new Promise((r) => setTimeout(r, 3500)); // erst nach dem Start (Laden, erstes Zeichnen) messen
  if ((await ruckeltEs(2500)) !== true) return;
  await new Promise((r) => setTimeout(r, 4000));
  if (spar !== 'auto' || (await ruckeltEs(2500)) !== true) return;
  schreibe(KEY_LEISTUNG, 'langsam');
  wendeSparmodusAn();
  melde();
}

/** Läuft der Sparmodus gerade (weniger Effekte)? */
export function sparmodusAktiv(s: Sparmodus = spar): boolean {
  return s === 'an' || (s === 'auto' && istSchwachesGeraet());
}

export function wendeSparmodusAn(s: Sparmodus = spar): void {
  if (sparmodusAktiv(s)) document.documentElement.setAttribute('data-lite', '');
  else document.documentElement.removeAttribute('data-lite');
}

export function setzeSparmodus(s: Sparmodus): void {
  spar = s;
  try {
    localStorage.removeItem(KEY_LEISTUNG); // neue Wahl, neues Messen
  } catch {
    /* ohne Speicher egal */
  }
  schreibe(KEY_SPAR, s);
  wendeSparmodusAn(s);
  melde();
}

export function setzeMenue(m: Menue): void {
  menue = m;
  schreibe(KEY_MENUE, m);
  melde();
}

function useStore<T>(lese: () => T): T {
  const [, neu] = useState(0);
  useEffect(() => {
    const h = () => neu((n) => n + 1);
    hoerer.add(h);
    return () => void hoerer.delete(h);
  }, []);
  return lese();
}

export const useTheme = (): Theme => useStore(() => theme);
export const useMenue = (): Menue => useStore(() => menue);
export const useSparmodus = (): Sparmodus => useStore(() => spar);

/** Media-Query als Hook, z. B. ob die Seite breit genug für die Seitenleiste ist. */
export function useMedia(abfrage: string): boolean {
  const [ok, setOk] = useState(() => matchMedia(abfrage).matches);
  useEffect(() => {
    const m = matchMedia(abfrage);
    const h = () => setOk(m.matches);
    m.addEventListener('change', h);
    h();
    return () => m.removeEventListener('change', h);
  }, [abfrage]);
  return ok;
}

/** Folgt der Systemeinstellung, solange das Theme auf Auto steht (Browserleiste). */
/**
 * Solange ein Eingabefeld Fokus hat (Bildschirmtastatur offen), steht `data-tastatur` am Dokument. Die schwebende Leiste unten verschwindet dann:
 * Auf Android schrumpft die Seite mit der Tastatur, und eine fest unten verankerte Leiste sprang sonst mitten auf den Bildschirm.
 */
function beobachteTastatur(): void {
  const root = document.documentElement;
  const istFeld = (el: unknown): boolean => {
    if (!(el instanceof HTMLElement)) return false;
    if (el.matches('textarea, select, [contenteditable="true"]')) return true;
    return el instanceof HTMLInputElement && !/^(checkbox|radio|range|button|submit|reset|file|color|image)$/.test(el.type);
  };
  document.addEventListener('focusin', (e) => {
    if (istFeld(e.target)) root.setAttribute('data-tastatur', '');
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!istFeld(document.activeElement)) root.removeAttribute('data-tastatur');
    }, 120);
  });
}

export function starteDarstellung(): void {
  wendeThemeAn();
  wendeSparmodusAn();
  void messeLeistung();
  beobachteTastatur();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (theme === 'auto') melde();
  });
}
