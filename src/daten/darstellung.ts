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

/** Gilt als schwach: Android, wenig Arbeitsspeicher oder wenige Prozessorkerne. Dieselbe Regel steht in public/theme-init.js (vor dem ersten Zeichnen). */
export function istSchwachesGeraet(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return /Android/i.test(nav.userAgent) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) || (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 4);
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
  beobachteTastatur();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (theme === 'auto') melde();
  });
}
