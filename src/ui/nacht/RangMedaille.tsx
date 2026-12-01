// Kleine Medaille neben dem Namen: Bronze-, Silber- oder Gold-Bewerter (aus den Stufen der Abzeichen, lib/bewerterRang.ts).
import { useMemo } from 'preact/hooks';
import { baueRaenge, RANG_NAME, type RangStufe } from '../../lib/bewerterRang';
import { t } from '../../i18n';
import { useEintraege, useGewichte } from '../daten';
import { MARKTLISTE } from '../stammdaten';
import { stufenFarbe } from '../AbzeichenKachel';
import { PruefSiegel } from './PruefSiegel';

const FARBE = (stufe: RangStufe) => stufenFarbe(stufe, 3);

/** Die Medaille selbst (nichts, wenn noch keine erreicht ist). */
export function RangMedaille({ stufe, groesse = 16 }: { stufe: RangStufe | undefined; groesse?: number }) {
  if (!stufe) return null;
  const name = t(RANG_NAME[stufe]);
  return (
    <span
      class="inline-grid shrink-0 place-items-center rounded-full"
      style={{ width: `${groesse}px`, height: `${groesse}px`, background: `linear-gradient(135deg, #fff8, ${FARBE(stufe)})`, backgroundColor: FARBE(stufe), color: '#1a1020' }}
      role="img"
      aria-label={t('{stufe}-Bewerter', { stufe: name })}
      title={t('{stufe}-Bewerter', { stufe: name })}
    >
      <svg width={groesse * 0.62} height={groesse * 0.62} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="currentColor" />
      </svg>
    </span>
  );
}

/** Marke neben dem Namen: bei Mitgliedern der Prüfstelle das Siegel (es ersetzt die Medaille), sonst die Bronze-, Silber- oder Gold-Medaille. */
export function NamensMarke({ pruefstelle, stufe, groesse = 16 }: { pruefstelle: boolean; stufe: RangStufe | undefined; groesse?: number }) {
  return pruefstelle ? <PruefSiegel groesse={groesse + 2} /> : <RangMedaille stufe={stufe} groesse={groesse} />;
}

/** Rang je Gerät für alle bekannten Bewerter; wird nur neu gerechnet, wenn sich die Bewertungen ändern. */
export function useRaenge(): (geraet: string | undefined) => RangStufe | undefined {
  const alle = useEintraege();
  const gewichte = useGewichte();
  const raenge = useMemo(() => (alle ? baueRaenge(alle, MARKTLISTE, gewichte) : null), [alle, gewichte]);
  return (geraet) => (geraet && raenge ? raenge.get(geraet)?.stufe : undefined);
}
