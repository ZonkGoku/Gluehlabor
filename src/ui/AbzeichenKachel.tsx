// Eine Kachel im Glühwein-Pass und bei den Rennabzeichen: Symbol in der Farbe der erreichten Stufe (Bronze, Silber, Gold) und Punkte für die Stufen.
import type { Abzeichen } from '../lib/abzeichen';
import { Symbol } from './Symbol';
import { t } from '../i18n';

const BRONZE = '#d9915a';
const SILBER = '#c5cde0';
const GOLD = '#ffc857';
const NAME = ['', 'Bronze', 'Silber', 'Gold'];

/** Farbe der Stufe: bei Abzeichen mit nur einer Stufe gilt Gold, sonst Bronze, Silber, Gold von unten nach oben. */
export const stufenFarbe = (level: number, maxLevel: number): string => (level <= 0 ? 'var(--nm-stern-leer)' : maxLevel === 1 || level >= 3 ? GOLD : level === 2 ? SILBER : BRONZE);
const stufenName = (level: number, maxLevel: number): string => (level <= 0 ? '' : maxLevel === 1 ? 'Gold' : NAME[Math.min(level, 3)]);

export function AbzeichenKachel({ a }: { a: Abzeichen }) {
  const farbe = stufenFarbe(a.level, a.maxLevel);
  const stufe = stufenName(a.level, a.maxLevel);
  return (
    <li
      class={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center ${a.erreicht ? 'bg-flaeche' : 'border-rand opacity-75'}`}
      style={a.erreicht ? { borderColor: farbe } : undefined}
      aria-label={a.erreicht ? t('{name}: Stufe {stufe}', { name: t(a.name), stufe: t(stufe) }) : t('{name}: noch nicht erreicht', { name: t(a.name) })}
    >
      <span
        class="grid size-11 shrink-0 place-items-center rounded-full"
        style={a.erreicht ? { background: `linear-gradient(135deg, #fff6, ${farbe})`, backgroundColor: farbe, color: '#1a1020' } : { background: 'var(--nm-stern-leer)', color: 'var(--nm-text-2)' }}
      >
        <Symbol name={a.symbol} groesse={22} />
      </span>
      <b class="block text-sm leading-tight text-eis">{t(a.name)}</b>
      {a.maxLevel > 1 && (
        <span class="flex gap-1" aria-hidden="true">
          {Array.from({ length: a.maxLevel }, (_, i) => (
            <i class="block size-2.5 rounded-full" style={{ background: i < a.level ? stufenFarbe(i + 1, a.maxLevel) : 'var(--nm-stern-leer)' }} />
          ))}
        </span>
      )}
      {stufe && <span class="font-mono text-[11px] uppercase tracking-wider" style={{ color: farbe }}>{t(stufe)}</span>}
      <span class="block text-xs leading-snug text-dunst">
        {t(a.text, { n: a.ziel })}
        {a.level < a.maxLevel && a.ziel > 1 && ` · ${a.stand}/${a.ziel}`}
      </span>
    </li>
  );
}
