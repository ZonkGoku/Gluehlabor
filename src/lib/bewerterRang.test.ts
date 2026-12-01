import { describe, expect, it } from 'vitest';
import { baueRaenge, rangFuer } from './bewerterRang';
import { leereNoten, type Eintrag } from './modell';

const LISTE = { sonstiger: 'Sonstiger', staedte: [{ stadt: 'Hamburg', maerkte: ['Rathausmarkt'] }] };
let n = 0;
const b = (geraet: string, name: string, p: Partial<Eintrag> = {}): Eintrag => ({
  id: `id-${++n}-xxxxxxxx`,
  stand: 'Stand',
  markt: 'Rathausmarkt',
  stadt: 'Hamburg',
  saison: 2026,
  datum: '2026-11-21',
  noten: { ...leereNoten(), geschmack: 8 },
  erstelltAm: new Date(2026, 10, 21, 18, 0).getTime(),
  geraet,
  name,
  ...p,
});
const viele = (geraet: string, name: string, k: number) => Array.from({ length: k }, () => b(geraet, name));

describe('rangFuer', () => {
  it('Schwellen Bronze, Silber, Gold', () => {
    expect([0, 2, 3, 9, 10, 19, 20, 40].map(rangFuer)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});

describe('baueRaenge', () => {
  it('wer viel bewertet, steigt auf; wenige haben noch keine Medaille', () => {
    const alle = [...viele('a', 'Anna', 1), ...viele('b', 'Ben', 12), ...viele('c', 'Cem', 30)];
    const r = baueRaenge(alle, LISTE);
    expect(r.get('a')).toMatchObject({ stufe: 0, punkte: 1 }); // Erster Schluck
    expect(r.get('b')).toMatchObject({ stufe: 0, punkte: 2 }); // dazu Stammgast Bronze
    expect(r.get('c')).toMatchObject({ stufe: 1, punkte: 3 }); // Stammgast Silber: Bronze-Rang
  });
  it('derselbe Name auf zwei Geräten: gleicher Rang auf beiden', () => {
    const alle = [...viele('g1', 'Miro', 7), ...viele('g2', 'miro', 7)];
    const r = baueRaenge(alle, LISTE);
    expect(r.get('g1')).toEqual(r.get('g2'));
  });
  it('Bestandsdaten zählen nicht', () => {
    const r = baueRaenge([b('bestand-pruefstelle', 'X'), { ...b('x', 'Y'), id: 'import-2025-001-a' }], LISTE);
    expect(r.size).toBe(0);
  });
});
