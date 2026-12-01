import { describe, expect, it } from 'vitest';
import { baueBewerterTabelle, type TabellenEintrag } from './bewerterTabelle';

const H = 3_600_000;
const JETZT = 1_000 * H;
let n = 0;
const e = (geraet: string, vorStunden: number, x: Partial<TabellenEintrag> = {}): TabellenEintrag => ({ id: `e${n++}`, geraet, name: geraet.toUpperCase(), saison: 2026, erstelltAm: JETZT - vorStunden * H, ...x });

describe('baueBewerterTabelle', () => {
  it('ein Punkt je Bewertung, zwei mit Foto', () => {
    const t = baueBewerterTabelle([e('a', 1), e('a', 2, { foto: '/api/foto/x' }), e('a', 3, { fotoBlob: {}, fotoOeffentlich: true }), e('a', 4, { fotoBlob: {}, fotoOeffentlich: false })], 2026, JETZT);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ bewertungen: 4, fotos: 2, punkte: 1 + 2 + 2 + 1 });
  });
  it('zählt nur Bewertungen mit Kennung der Saison, ohne Bestand, Ausgeblendete und Abgelehnte', () => {
    const t = baueBewerterTabelle(
      [
        e('a', 1),
        e('b', 1, { saison: 2025 }),
        e('c', 1, { versteckt: true }),
        e('d', 1, { sync: 'abgelehnt' }),
        e('bestand-pruefstelle', 1),
        { ...e('x', 1), id: 'import-2025-001-chrom' },
        { ...e('y', 1), geraet: undefined },
      ],
      2026,
      JETZT,
    );
    expect(t.map((z) => z.geraet)).toEqual(['name:a']);
  });
  it('Plätze wie in der Bundesliga: Punkte, dann Bewertungen, Gleiche teilen den Platz', () => {
    const t = baueBewerterTabelle([e('a', 1), e('a', 2), e('b', 1), e('b', 2), e('c', 1, { foto: 'f' }), e('d', 1)], 2026, JETZT);
    // a: 2 Punkte/2 Bew, b: 2/2, c: 2/1, d: 1/1
    expect(t.map((z) => [z.geraete[0], z.platz])).toEqual([['a', 1], ['b', 1], ['c', 3], ['d', 4]]);
  });
  it('Name der neuesten Bewertung', () => {
    const t = baueBewerterTabelle([e('a', 5, { name: 'Alt' }), e('a', 1, { name: 'Neu' }), e('a', 2, { name: undefined })], 2026, JETZT);
    expect(t[0].name).toBe('Neu');
  });
  it('Pfeile: hoch, runter, gleich und neu gegenüber gestern', () => {
    const t = baueBewerterTabelle(
      [
        // gestern (vor mehr als 24 h): a 2, b 1, c 1 Bewertung
        e('a', 30), e('a', 31), e('b', 30), e('c', 30),
        // seitdem: b holt auf (3 neue), d kommt dazu
        e('b', 2), e('b', 3), e('b', 4), e('d', 1),
      ],
      2026,
      JETZT,
    );
    const z = (g: string) => t.find((x) => x.geraete.includes(g))!;
    expect(z('b')).toMatchObject({ platz: 1, vorher: 2, pfeil: 'hoch', diff: 1 }); // b hat 4, a 2
    expect(z('a')).toMatchObject({ platz: 2, vorher: 1, pfeil: 'runter', diff: -1 });
    expect(z('c')).toMatchObject({ pfeil: 'runter' }); // c 1 Pkt: vorher geteilt Platz 2 mit b, jetzt 3
    expect(z('d')).toMatchObject({ pfeil: 'neu', vorher: null });
  });
  it('ohne Vergleichsstand (alles neu) steht überall ein Strich', () => {
    const t = baueBewerterTabelle([e('a', 1), e('b', 2)], 2026, JETZT);
    expect(t.every((z) => z.pfeil === 'gleich')).toBe(true);
  });
  it('derselbe Name auf zwei Geräten ist eine Person (Groß/Klein, Leerzeichen und Akzente egal)', () => {
    const t = baueBewerterTabelle([e('g1', 1, { name: 'Miro' }), e('g2', 2, { name: ' miro ', foto: 'f' }), e('g3', 3, { name: 'Mîro' }), e('g4', 1, { name: 'Ben' })], 2026, JETZT);
    expect(t).toHaveLength(2);
    expect(t[0]).toMatchObject({ bewertungen: 3, fotos: 1, punkte: 4 });
    expect(t[0].geraete.sort()).toEqual(['g1', 'g2', 'g3']);
  });
  it('ohne Namen zählt jedes Gerät für sich', () => {
    const t = baueBewerterTabelle([e('g1', 1, { name: undefined }), e('g2', 2, { name: '' })], 2026, JETZT);
    expect(t).toHaveLength(2);
  });
});
