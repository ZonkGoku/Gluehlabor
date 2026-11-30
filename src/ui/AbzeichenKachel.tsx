// Eine Kachel im Glühwein-Pass und bei den Rennabzeichen.
import type { Abzeichen } from '../lib/abzeichen';
import { Symbol } from './Symbol';
import { t } from '../i18n';

export function AbzeichenKachel({ a }: { a: Abzeichen }) {
  return (
    <li
      class={`flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center ${a.erreicht ? 'border-[var(--nm-stern)] bg-flaeche' : 'border-rand opacity-75'}`}
      aria-label={a.erreicht ? t('{name}: erreicht', { name: t(a.name) }) : t('{name}: noch nicht erreicht', { name: t(a.name) })}
    >
      <span
        class="grid size-11 shrink-0 place-items-center rounded-full"
        style={a.erreicht ? { background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)', color: '#1a1020' } : { background: 'var(--nm-stern-leer)', color: 'var(--nm-text-2)' }}
      >
        <Symbol name={a.symbol} groesse={22} />
      </span>
      <b class="block text-sm leading-tight text-eis">{t(a.name)}</b>
      <span class="block text-xs leading-snug text-dunst">
        {t(a.text)}
        {!a.erreicht && a.ziel > 1 && ` · ${a.stand}/${a.ziel}`}
      </span>
    </li>
  );
}
