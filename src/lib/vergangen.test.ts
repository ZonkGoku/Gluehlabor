import { describe, expect, it } from 'vitest';
import { vergangen } from './format';

const T = 1_000_000_000_000;
describe('vergangen', () => {
  it.each([
    [30_000, { art: 'jetzt', n: 0 }],
    [5 * 60_000, { art: 'min', n: 5 }],
    [59 * 60_000, { art: 'min', n: 59 }],
    [3 * 3_600_000, { art: 'std', n: 3 }],
    [30 * 3_600_000, { art: 'gestern', n: 1 }],
    [4 * 86_400_000, { art: 'tage', n: 4 }],
  ])('vor %i ms', (ms, erwartet) => expect(vergangen(T - ms, T)).toEqual(erwartet));
  it('Zukunft zählt als gerade eben', () => expect(vergangen(T + 5000, T)).toEqual({ art: 'jetzt', n: 0 }));
});
