import { liveQuery } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import { synchronisiere } from '../daten/sync';

/** Abonniert eine Dexie-Abfrage; rendert bei jeder Datenänderung neu. */
export function useLive<T>(abfrage: () => Promise<T>, deps: unknown[], start: T): T {
  const [wert, setWert] = useState<T>(start);
  useEffect(() => {
    const sub = liveQuery(abfrage).subscribe({ next: setWert, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
  }, deps);
  return wert;
}

/**
 * Hash-Route, z. B. "erfassen" für #/erfassen. Rendert bei jeder Änderung des ganzen Hashs neu, auch wenn nur
 * die Angaben nach dem "?" wechseln (zweiter QR-Code, anderer Becher), damit Seiten, die sie lesen, nie veralten.
 */
export function useRoute(): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const h = () => setHash(location.hash);
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);
  return hash.replace(/^#\/?/, '').split('?')[0];
}

/** Holt vom Server regelmäßig Neues, solange die Ansicht offen und sichtbar ist (Bewertungen anderer erscheinen von selbst). */
export function useAktuell(sekunden = 20): void {
  useEffect(() => {
    void synchronisiere();
    const t = setInterval(() => document.visibilityState === 'visible' && void synchronisiere(), sekunden * 1000);
    return () => clearInterval(t);
  }, [sekunden]);
}

/** Aktuelle Zeit, die sich alle `sekunden` erneuert (z. B. damit „Ändern“ nach 20 Minuten verschwindet). */
export function useJetzt(sekunden = 30): number {
  const [jetzt, setJetzt] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setJetzt(Date.now()), sekunden * 1000);
    return () => clearInterval(t);
  }, [sekunden]);
  return jetzt;
}
