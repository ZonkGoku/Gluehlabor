// Zugriff auf den Community-Server. Netzfehler werfen einen TypeError (kein Netz),
// Antworten mit Fehlercode einen ApiFehler.

import { API_BASIS } from './config';
import type { Geraet } from './db';

export class ApiFehler extends Error {
  constructor(
    public status: number,
    message: string,
    /** Weitere Felder der Fehlerantwort (z. B. `kandidat` bei „Name schon vergeben“) */
    public daten: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

interface Optionen {
  methode?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  geraet?: Geraet;
}

export async function api<T>(pfad: string, o: Optionen = {}): Promise<T> {
  const kopf: Record<string, string> = {};
  if (o.body !== undefined) kopf['Content-Type'] = 'application/json';
  if (o.geraet) {
    kopf.Authorization = `Bearer ${o.geraet.id}.${o.geraet.schluessel}`;
    // Manche Webhoster entfernen den Authorization-Header, bevor PHP ihn sieht. X-Auth trägt dasselbe.
    kopf['X-Auth'] = kopf.Authorization;
  }
  const res = await fetch(API_BASIS + pfad, {
    method: o.methode ?? 'GET',
    headers: kopf,
    // Nie aus dem Browser-Zwischenspeicher: Ein zweiter Abgleich soll wirklich nachfragen.
    cache: 'no-store',
    body: o.body === undefined ? undefined : JSON.stringify(o.body),
  });
  const text = await res.text();
  let daten: unknown = null;
  try {
    daten = text ? JSON.parse(text) : null;
  } catch {
    /* kein JSON */
  }
  if (!res.ok) {
    const grund = (daten as { fehler?: string } | null)?.fehler ?? `Serverfehler ${res.status}`;
    throw new ApiFehler(res.status, grund, (daten && typeof daten === 'object' ? daten : {}) as Record<string, unknown>);
  }
  return daten as T;
}
