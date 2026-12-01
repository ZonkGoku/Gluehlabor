// Hintergrund-Synchronisation mit dem Community-Server.
//
// Reihenfolge: Gerät anmelden, Namen senden, offene Becher senden, neue Becher holen.
// Läuft beim Start, nach jedem Speichern, wenn das Netz zurückkommt, wenn die App
// wieder sichtbar wird, und alle 30 s, solange etwas offen ist. Ein Becher geht nie
// verloren: bis der Server ihn angenommen hat, bleibt er lokal "offen".

import { eintragFuerServer, istEintrag } from '../lib/veroeffentlichung';
import { api, ApiFehler } from './api';
import { HAT_SERVER } from './config';
import { db, erneuereGeraet, holeGeraet, leseEinstellung, schreibeEinstellung, type LokalerEintrag } from './db';
import { bereiteFotoFuerUpload } from './foto';

export type SyncZustand = 'bereit' | 'laeuft' | 'offline' | 'kein-server' | 'fehler' | 'gesperrt';

export interface SyncInfo {
  zustand: SyncZustand;
  meldung?: string;
  zuletzt?: number;
}

let info: SyncInfo = { zustand: HAT_SERVER ? 'bereit' : 'kein-server' };
const hoerer = new Set<(i: SyncInfo) => void>();

function setze(neu: SyncInfo) {
  info = neu;
  hoerer.forEach((h) => h(info));
}

export function abonniereSync(h: (i: SyncInfo) => void): () => void {
  hoerer.add(h);
  h(info);
  return () => hoerer.delete(h);
}

interface Antwortzeile {
  id: string;
  status: 'ok' | 'bereits' | 'abgelehnt' | 'zu-viele' | 'name-fehlt';
  grund?: string;
}

/** Meldet das Gerät beim Server an und liefert die Kennung, mit der es dort gilt (bei Schlüssel-Konflikt eine neue). */
async function anmelden(geraet: Awaited<ReturnType<typeof holeGeraet>>): Promise<Awaited<ReturnType<typeof holeGeraet>>> {
  if (await leseEinstellung('registriert', false)) return geraet;
  try {
    await api('/api/geraete', { methode: 'POST', body: { id: geraet.id, schluessel: geraet.schluessel } });
  } catch (err) {
    // 409: Die Kennung ist schon beim Server, z. B. weil die Antwort damals verloren ging. Dann prüfen, ob der Schlüssel passt.
    if (!(err instanceof ApiFehler) || err.status !== 409) throw err;
    try {
      await api('/api/ich', { geraet });
    } catch (err2) {
      // Die Kennung gehört dort zu einem anderen Schlüssel (z. B. zwei Fenster haben beim ersten Start gleichzeitig eine erzeugt): neu anfangen.
      if (!(err2 instanceof ApiFehler) || err2.status !== 401) throw err2;
      return anmelden(await erneuereGeraet());
    }
  }
  await schreibeEinstellung('registriert', true);
  return geraet;
}

/** Rennen, in denen die Person schon fährt (z. B. mit dem anderen Browser gestartet), in die lokale Liste aufnehmen. */
async function nimmRennenAuf(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const liste = await leseEinstellung<string[]>('rennen', []);
  const neu = [...liste, ...ids.filter((id) => !liste.includes(id))].slice(0, 20);
  if (neu.length !== liste.length) await schreibeEinstellung('rennen', neu);
}

/** Merkt die gemeinsame Kennung der Person; bisher lokal gespeicherte Bewertungen dieses Geräts laufen ab jetzt unter ihr. */
async function merkePerson(geraet: Awaited<ReturnType<typeof holeGeraet>>, person: string | undefined): Promise<void> {
  if (!person) return;
  const bisher = await leseEinstellung<string | null>('person', null);
  if (bisher === person) return;
  await schreibeEinstellung('person', person);
  if (person !== geraet.id) await db.eintraege.where('geraet').equals(geraet.id).modify({ geraet: person });
}

async function sendeName(geraet: Awaited<ReturnType<typeof holeGeraet>>): Promise<void> {
  const ich = await api<{ name: string | null; pruefstelle: boolean; person?: string; rennen?: string[] }>('/api/ich', { geraet });
  await schreibeEinstellung('pruefstelle', ich.pruefstelle);
  await merkePerson(geraet, ich.person);
  await nimmRennenAuf(ich.rennen ?? []);
  // Wartet auf die Antwort auf „Bist du das?“: nichts weiter senden
  if (await leseEinstellung<Namenskonflikt | null>('namenskonflikt', null)) return;
  if (await leseEinstellung('nameGesendet', true)) return;
  const name = await leseEinstellung<string>('name', '');
  try {
    await api('/api/ich', { methode: 'PUT', geraet, body: { name } });
  } catch (err) {
    // Der Name gehört schon einer anderen Person: den Nutzer fragen, ob er das ist („Bist du der Phil von vorher?“)
    if (err instanceof ApiFehler && err.status === 409) {
      const k = (err.daten.kandidat ?? {}) as { bewertungen?: number; zuletzt?: number | null; geschuetzt?: boolean };
      await schreibeEinstellung('namenskonflikt', { name, bewertungen: k.bewertungen ?? 0, zuletzt: k.zuletzt ?? null, geschuetzt: Boolean(k.geschuetzt) });
      return;
    }
    // Der Server lehnt den Namen ab (z. B. reserviert): lokal zurücknehmen, damit nichts hängen bleibt.
    if (err instanceof ApiFehler && err.status === 422) {
      await schreibeEinstellung('name', '');
      await schreibeEinstellung('nameFehler', err.message);
      await schreibeEinstellung('nameGesendet', true);
      return;
    }
    throw err;
  }
  await schreibeEinstellung('nameGesendet', true);
}

/** Es gibt den Namen schon bei einer anderen Person (Anzahl ihrer Bewertungen, wann zuletzt, ob er der Prüfstelle gehört). */
export interface Namenskonflikt {
  name: string;
  bewertungen: number;
  zuletzt: number | null;
  geschuetzt: boolean;
}

/** „Ja, das bin ich“: dieses Gerät gehört ab jetzt zur Person mit diesem Namen (Bewertungen, Rennen, Abzeichen laufen zusammen). */
export async function uebernehmeName(): Promise<void> {
  const k = await leseEinstellung<Namenskonflikt | null>('namenskonflikt', null);
  if (!k) return;
  const geraet = await anmelden(await holeGeraet());
  const r = await api<{ person: string; name: string; rennen: string[] }>('/api/ich/uebernehmen', { methode: 'POST', geraet, body: { name: k.name } });
  await schreibeEinstellung('name', r.name);
  await schreibeEinstellung('nameGesendet', true);
  await schreibeEinstellung('nameFehler', '');
  await schreibeEinstellung('namenskonflikt', null);
  await merkePerson(geraet, r.person);
  await nimmRennenAuf(r.rennen);
  void synchronisiere();
}

/** „Nein, ich bin ein anderer“: der Name bleibt bei der anderen Person, hier muss ein neuer her. */
export async function lehneUebernahmeAb(): Promise<void> {
  await schreibeEinstellung('name', '');
  await schreibeEinstellung('nameFehler', 'Diesen Namen hat schon jemand anderes. Wähle bitte einen anderen (zum Beispiel mit Nachnamen-Anfang).');
  await schreibeEinstellung('nameGesendet', true);
  await schreibeEinstellung('namenskonflikt', null);
}

async function sendeBecher(geraet: Awaited<ReturnType<typeof holeGeraet>>): Promise<void> {
  const offen = await db.eintraege.where('sync').equals('offen').sortBy('erstelltAm');
  for (let i = 0; i < offen.length; i += 10) {
    const paket = offen.slice(i, i + 10);
    let antwort: { ergebnisse: Antwortzeile[] };
    try {
      antwort = await api('/api/becher', { methode: 'POST', geraet, body: { eintraege: paket.map(eintragFuerServer) } });
    } catch (err) {
      // Server kennt das Gerät nicht mehr (z. B. zurückgesetzt): beim nächsten Lauf neu anmelden.
      if (err instanceof ApiFehler && err.status === 401) await schreibeEinstellung('registriert', false);
      throw err;
    }
    for (const r of antwort.ergebnisse) {
      if (r.status === 'ok' || r.status === 'bereits') await db.eintraege.update(r.id, { sync: 'fertig', syncFehler: undefined });
      else if (r.status === 'abgelehnt') await db.eintraege.update(r.id, { sync: 'abgelehnt', syncFehler: r.grund });
      // 'zu-viele' und 'name-fehlt': bleibt offen und wird später erneut versucht
      else if (r.status === 'name-fehlt') await db.eintraege.update(r.id, { syncFehler: r.grund });
    }
    if (antwort.ergebnisse.some((r) => r.status === 'zu-viele')) {
      throw new ApiFehler(429, 'Tageslimit erreicht. Der Rest folgt morgen.');
    }
  }
}

/** Schickt nachträgliche Änderungen eigener Bewertungen (Noten, Preis, Größe, Sorte, Notiz) an den Server. */
async function sendeAenderungen(geraet: Awaited<ReturnType<typeof holeGeraet>>): Promise<void> {
  const offen = (await db.eintraege.toArray()).filter((e) => e.aenderung === true);
  for (const e of offen) {
    try {
      await api('/api/becher/aendern', {
        methode: 'POST',
        geraet,
        body: { id: e.id, noten: e.noten, preis: e.preis, menge: e.menge ?? null, sorte: e.sorte ?? null, notiz: e.notiz ?? null },
      });
      await db.eintraege.update(e.id, { aenderung: undefined, syncFehler: undefined });
    } catch (err) {
      if (err instanceof ApiFehler && err.status === 404) {
        // Die Bewertung gibt es auf dem Server nicht mehr (ausgeblendet): nichts mehr zu senden.
        await db.eintraege.update(e.id, { aenderung: undefined });
      } else if (err instanceof ApiFehler && (err.status === 422 || err.status === 410)) {
        // Der Server mag die Änderung nicht (oder die 20 Minuten sind vorbei): Grund merken, die Änderung gilt dann nur auf diesem Gerät.
        await db.eintraege.update(e.id, { aenderung: undefined, syncFehler: err.message });
      } else {
        throw err;
      }
    }
  }
}

/** Lädt Fotos hoch, die der Bewertende für alle freigegeben hat (und nur die). Scheitert ein Bild dauerhaft, bleibt es privat und der Grund wird gemerkt. */
async function sendeFotos(geraet: Awaited<ReturnType<typeof holeGeraet>>): Promise<void> {
  const offen = (await db.eintraege.toArray()).filter((e) => e.sync === 'fertig' && e.fotoBlob && e.fotoOeffentlich && !e.fotoHochgeladen);
  for (const e of offen) {
    try {
      const { gross, klein } = await bereiteFotoFuerUpload(e.fotoBlob as Blob);
      await api('/api/foto', { methode: 'POST', geraet, body: { id: e.id, einwilligung: true, gross, klein } });
      await db.eintraege.update(e.id, { fotoHochgeladen: true, fotoFehler: undefined });
    } catch (err) {
      if (err instanceof ApiFehler && (err.status === 429 || err.status === 507)) {
        await db.eintraege.update(e.id, { fotoFehler: err.message });
        return; // später wieder
      }
      if (err instanceof ApiFehler && err.status >= 500) throw err;
      if (err instanceof TypeError) throw err; // kein Netz: später wieder
      // Das Bild ist nicht brauchbar oder der Server mag es nicht: privat lassen, Grund merken
      await db.eintraege.update(e.id, { fotoOeffentlich: false, fotoFehler: err instanceof Error ? err.message : 'Das Foto konnte nicht hochgeladen werden.' });
    }
  }
}

interface Seite {
  eintraege: unknown[];
  naechste: number;
  mehr: boolean;
}

/** Holt alle neuen oder geänderten Becher. Ausgeblendete Becher werden lokal entfernt. */
export async function holeBecher(): Promise<number> {
  let cursor = await leseEinstellung<number>('cursor', 0);
  let neu = 0;
  for (let runde = 0; runde < 50; runde++) {
    const seite = await api<Seite>(`/api/becher?nach=${cursor}&limit=200`);
    await db.transaction('rw', db.eintraege, async () => {
      for (const roh of seite.eintraege) {
        const r = roh as { id?: string; versteckt?: boolean };
        if (r.versteckt && typeof r.id === 'string') {
          const lokal = await db.eintraege.get(r.id);
          if (lokal && lokal.sync !== 'offen') await db.eintraege.delete(r.id);
          continue;
        }
        if (!istEintrag(roh)) continue;
        const lokal = await db.eintraege.get(roh.id);
        if (lokal?.sync === 'offen' || lokal?.aenderung) continue; // lokale Fassung gewinnt, bis sie gesendet ist
        if (!lokal) neu++;
        // Foto bleibt erhalten: es liegt nur lokal.
        // `foto` kommt immer vom Server (fehlt es dort, ist das Foto privat, gelöscht oder ausgeblendet)
        await db.eintraege.put({ ...(lokal ?? {}), ...roh, foto: (roh as { foto?: string }).foto, sync: 'fertig', syncFehler: undefined });
      }
    });
    cursor = seite.naechste;
    await schreibeEinstellung('cursor', cursor);
    if (!seite.mehr) break;
  }
  return neu;
}

export const MELDEGRUENDE: { wert: string; label: string }[] = [
  { wert: 'spam', label: 'Spam oder Werbung' },
  { wert: 'unpassend', label: 'Beleidigend oder unpassend' },
  { wert: 'falsch', label: 'Falsche Angaben' },
  { wert: 'persoenlich', label: 'Enthält persönliche Daten' },
  { wert: 'sonstiges', label: 'Sonstiges' },
];

/** Meldet einen Becher beim Server (Meldeverfahren). Wirft ApiFehler mit lesbarer Meldung. */
export async function meldeBecher(id: string, grund: string, text: string): Promise<void> {
  const geraet = await anmelden(await holeGeraet());
  await api('/api/melden', { methode: 'POST', geraet, body: { id, grund, ...(text.trim() ? { text: text.trim() } : {}) } });
}

let laufend: Promise<void> | null = null;

export function synchronisiere(): Promise<void> {
  if (!laufend) laufend = lauf().finally(() => (laufend = null));
  return laufend;
}

async function lauf(): Promise<void> {
  if (!HAT_SERVER) return setze({ zustand: 'kein-server' });
  if (!navigator.onLine) return setze({ ...info, zustand: 'offline' });
  setze({ ...info, zustand: 'laeuft' });
  try {
    const geraet = await anmelden(await holeGeraet());
    await sendeName(geraet);
    await sendeBecher(geraet);
    await sendeAenderungen(geraet);
    await sendeFotos(geraet);
    await holeBecher();
    setze({ zustand: 'bereit', zuletzt: Date.now() });
  } catch (err) {
    if (err instanceof ApiFehler) {
      if (err.status === 403) return setze({ zustand: 'gesperrt', meldung: err.message });
      return setze({ zustand: 'fehler', meldung: err.message });
    }
    // Netzfehler: Funkloch. Später erneut.
    setze({ zustand: 'offline' });
  }
}

let gestartet = false;

/** Richtet die automatischen Auslöser ein. Einmal beim App-Start aufrufen. */
export function starteSync(): void {
  if (gestartet) return;
  gestartet = true;
  const anstossen = () => void synchronisiere();
  window.addEventListener('online', anstossen);
  window.addEventListener('offline', () => setze({ ...info, zustand: HAT_SERVER ? 'offline' : 'kein-server' }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') anstossen();
  });
  setInterval(async () => {
    const offen = await db.eintraege.where('sync').equals('offen').count();
    const nameOffen = !(await leseEinstellung('nameGesendet', true));
    if (offen > 0 || nameOffen) anstossen();
  }, 30_000);
  anstossen();
}

export type { LokalerEintrag };

/**
 * Führt eine Anfrage mit der Geräte-Anmeldung aus: Das Gerät wird zuerst beim Server angemeldet (es kennt dort sonst niemand, solange nie
 * ein Abgleich lief) und bei „Unbekanntes Gerät“ (z. B. Server-Datenbank neu angelegt) einmal neu angemeldet und wiederholt.
 * Das war der Fehler „Unbekanntes Gerät“ beim Eingeben des Prüfstellen-Codes auf einem Gerät, das noch nie abgeglichen hatte.
 */
export async function mitGeraet<T>(anfrage: (geraet: Awaited<ReturnType<typeof holeGeraet>>) => Promise<T>): Promise<T> {
  try {
    return await anfrage(await sorgeFuerAnmeldung());
  } catch (err) {
    if (!(err instanceof ApiFehler) || err.status !== 401) throw err;
    await schreibeEinstellung('registriert', false);
    return anfrage(await sorgeFuerAnmeldung());
  }
}

/** Stellt sicher, dass dieses Gerät beim Server angemeldet ist (für Funktionen außerhalb des Abgleichs, z. B. Rennen). */
export async function sorgeFuerAnmeldung(): Promise<Awaited<ReturnType<typeof holeGeraet>>> {
  return anmelden(await holeGeraet());
}
