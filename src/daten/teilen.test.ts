import { afterEach, describe, expect, it, vi } from 'vitest';
import { kannTeilen, teile } from './teilen';

const E = { titel: 'Glühlabor', text: 'Komm dazu', url: 'https://gluehlabor.de/#/x' };
const setze = (nav: Partial<Navigator>) => vi.stubGlobal('navigator', nav);
afterEach(() => vi.unstubAllGlobals());

describe('teile', () => {
  it('benutzt das Teilen-Menü, wenn es das gibt', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setze({ share } as unknown as Navigator);
    expect(await teile(E)).toBe('geteilt');
    expect(share).toHaveBeenCalledWith({ title: E.titel, text: E.text, url: E.url });
  });
  it('Abbrechen ist kein Fehler und kopiert nichts', async () => {
    const writeText = vi.fn();
    setze({ share: vi.fn().mockRejectedValue(new DOMException('weg', 'AbortError')), clipboard: { writeText } } as unknown as Navigator);
    expect(await teile(E)).toBe('abgebrochen');
    expect(writeText).not.toHaveBeenCalled();
  });
  it('ohne Teilen-Menü: Link kopieren', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setze({ clipboard: { writeText } } as unknown as Navigator);
    expect(kannTeilen(E)).toBe(false);
    expect(await teile(E)).toBe('kopiert');
    expect(writeText).toHaveBeenCalledWith(E.url);
  });
  it('anderer Fehler beim Teilen: Link kopieren', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setze({ share: vi.fn().mockRejectedValue(new DOMException('nicht erlaubt', 'NotAllowedError')), clipboard: { writeText } } as unknown as Navigator);
    expect(await teile(E)).toBe('kopiert');
  });
  it('canShare lehnt ab: kopieren', async () => {
    const share = vi.fn();
    setze({ share, canShare: () => false, clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } } as unknown as Navigator);
    expect(await teile(E)).toBe('kopiert');
    expect(share).not.toHaveBeenCalled();
  });
  it('nichts geht: manuell', async () => {
    setze({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('x')) } } as unknown as Navigator);
    expect(await teile(E)).toBe('manuell');
  });
});
