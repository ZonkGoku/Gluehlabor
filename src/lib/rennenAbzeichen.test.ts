import { describe, expect, it } from 'vitest';
import { berechneRennenAbzeichen, ergebnisVon, type RennenErgebnis } from './rennenAbzeichen';
import type { Rennen, Teilnehmer } from './rennen';

const rennen: Rennen = { id: 'abcdefgh', name: 'R', ziel: 3, erstellt_am: 0, ende: 1_000_000 };
const tn = (geraet: string): Teilnehmer => ({ geraet, kamel: geraet, farbe: 0, seit: 0 });
const bew = (geraet: string, zeit: number) => ({ id: `${geraet}-${zeit}`, geraet, erstelltAm: zeit });
const id = (list: ReturnType<typeof berechneRennenAbzeichen>, name: string) => list.find((x) => x.id === name)!;

describe('ergebnisVon', () => {
  it('null ohne Kennung oder wenn man nicht mitfährt', () => {
    expect(ergebnisVon(rennen, [tn('a')], [], null)).toBeNull();
    expect(ergebnisVon(rennen, [tn('a')], [], 'b')).toBeNull();
  });
  it('Sieger: als Erster im Ziel', () => {
    const e = [bew('a', 1), bew('a', 2), bew('a', 3), bew('b', 1), bew('b', 2)];
    const r = ergebnisVon(rennen, [tn('a'), tn('b')], e, 'a', 10)!;
    expect(r).toMatchObject({ gewonnen: true, platz: 1, imZiel: true, vorbei: true, fahrer: 2, zweiter: 2 });
    expect(ergebnisVon(rennen, [tn('a'), tn('b')], e, 'b', 10)).toMatchObject({ gewonnen: false, platz: 2 });
  });
  it('läuft noch: nicht gewonnen, auch nicht an der Spitze', () => {
    const r = ergebnisVon(rennen, [tn('a'), tn('b')], [bew('a', 1), bew('a', 2)], 'a', 10)!;
    expect(r).toMatchObject({ gewonnen: false, vorbei: false, platz: 1, schritte: 2 });
  });
  it('Zeit abgelaufen: wer die meisten Schritte hat, gewinnt', () => {
    const r = ergebnisVon(rennen, [tn('a'), tn('b')], [bew('a', 1), bew('a', 2), bew('b', 1)], 'a', 2_000_000)!;
    expect(r.gewonnen).toBe(true);
  });
});

describe('berechneRennenAbzeichen', () => {
  const leer = berechneRennenAbzeichen([]);
  it('ohne Rennen ist nichts erreicht', () => {
    expect(leer.every((a) => !a.erreicht)).toBe(true);
    expect(leer).toHaveLength(8);
  });
  const lauf = (x: Partial<RennenErgebnis>): RennenErgebnis => ({ ziel: 5, fahrer: 2, schritte: 0, platz: 2, imZiel: false, vorbei: false, gewonnen: false, zweiter: 0, ...x });
  it('das Sieger-Abzeichen gibt es nur für ein gewonnenes Rennen', () => {
    expect(id(berechneRennenAbzeichen([lauf({ imZiel: true, schritte: 5, platz: 2 })]), 'r-sieger').erreicht).toBe(false);
    expect(id(berechneRennenAbzeichen([lauf({ imZiel: true, schritte: 5, platz: 1, vorbei: true, gewonnen: true })]), 'r-sieger').erreicht).toBe(true);
  });
  it('Fotofinish braucht Sieg und einen Zweiten kurz vor dem Ziel', () => {
    const s = lauf({ gewonnen: true, vorbei: true, imZiel: true, schritte: 5, platz: 1 });
    expect(id(berechneRennenAbzeichen([{ ...s, zweiter: 4 }]), 'r-foto').erreicht).toBe(true);
    expect(id(berechneRennenAbzeichen([{ ...s, zweiter: 2 }]), 'r-foto').erreicht).toBe(false);
    expect(id(berechneRennenAbzeichen([lauf({ zweiter: 4 })]), 'r-foto').erreicht).toBe(false);
  });
  it('Spitzenreiter zählt nur in einem Rennen mit anderen und mit Schritt', () => {
    expect(id(berechneRennenAbzeichen([lauf({ platz: 1, schritte: 1, fahrer: 1 })]), 'r-spitze').erreicht).toBe(false);
    expect(id(berechneRennenAbzeichen([lauf({ platz: 1, schritte: 0 })]), 'r-spitze').erreicht).toBe(false);
    expect(id(berechneRennenAbzeichen([lauf({ platz: 1, schritte: 1 })]), 'r-spitze').erreicht).toBe(true);
  });
  it('Fortschritt zählt hoch, bleibt aber bei Ziel stehen', () => {
    const a = berechneRennenAbzeichen([lauf({}), lauf({}), lauf({}), lauf({}), lauf({})]);
    expect(id(a, 'r-stamm')).toMatchObject({ erreicht: true, level: 2, stand: 5, ziel: 10 });
    expect(id(berechneRennenAbzeichen([lauf({ schritte: 2 })]), 'r-lauf')).toMatchObject({ erreicht: false, stand: 2, ziel: 5 });
    expect(id(berechneRennenAbzeichen([lauf({ fahrer: 4 })]), 'r-gruppe')).toMatchObject({ erreicht: true });
  });
});
