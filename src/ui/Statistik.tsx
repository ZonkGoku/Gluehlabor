import { filtere, saisons } from '../lib/auswertung';
import { halbSterne, sterneText } from '../lib/format';
import { KRITERIEN } from '../lib/modell';
import { befunde, diagnose, kriteriumStatistik, pegel, ueberblick } from '../lib/statistik';
import { Betreiber, SaisonSchalter } from './bausteine';
import { leseEinstellung } from '../daten/db';
import { useEintraege, useGewichte, useSaison } from './daten';
import { useLive } from './hooks';
import { LABELS } from './stammdaten';
import { t, kriteriumLabel } from '../i18n';

const STUFEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const pos = (stufe: number) => `${((stufe - 1) / 9) * 100}%`;
const r2 = (x: number | null) => (x === null ? '–' : x.toFixed(2).replace('-', '−'));
/** Abstände (Spanne, Streuung) von Punkten in Sterne umgerechnet: ein Stern = 2 Punkte. */
const stk = (x: number | null) => (x === null ? '–' : (x / 2).toFixed(1));

export function Statistik() {
  const alle = useEintraege();
  const gewichte = useGewichte();
  const [saison, setSaison] = useSaison(alle);
  const pruefstelle = useLive(() => leseEinstellung<boolean>('pruefstelle', false), [], false);
  if (!alle) return null;
  if (!pruefstelle)
    return (
      <div class="karte leer">
        <b>{t('Nur für die Prüfstelle')}</b>
        <a href="#/">{t('Zur Startseite')}</a>
      </div>
    );

  const jahre = [...new Set([...saisons(alle), new Date().getFullYear()])].sort();
  const auswahl = filtere(alle, { saison, markt: 'alle' });
  const stats = KRITERIEN.map((k) => kriteriumStatistik(auswahl, k));
  const b = befunde(auswahl, gewichte, LABELS);
  const u = ueberblick(auswahl, gewichte);
  const p = pegel(auswahl, gewichte);
  const pMax = 10;

  return (
    <>
      <div class="seitenkopf">
        <div>
          <p class="eyebrow">{t('Prüfer-Selbstkontrolle')}</p>
          <h1>{t('Benutzt ihr die Skala?')}</h1>
          <p class="unterzeile">
            {t('{a} Bewertungen, {b} Einzelwertungen.', { a: u.eintraege, b: u.einzelnoten })}
          </p>
        </div>
        <SaisonSchalter saisons={jahre} wert={saison} onWahl={setSaison} />
      </div>

      <div class="raster">
        <section class="karte">
          <h2>{t('Befund')}</h2>
          <ul class="befunde">
            {b.map((x) => (
              <li class={`befund s-${x.schwere}`}>
                <span class="marke">{x.schwere === 'warnung' ? t('Achtung') : x.schwere === 'gut' ? t('OK') : t('Hinweis')}</span>
                {x.text}
              </li>
            ))}
          </ul>
        </section>

        <section class="karte">
          <h2>{t('Genutzte Sterne je Kriterium')}</h2>
          <div class="skalennutzung">
            <div class="skalenkopf">
              <span />
              <span class="zahlen">
                {STUFEN.filter((s) => s % 2 === 0).map((s) => (
                  <span style={{ left: pos(s) }}>{s / 2}</span>
                ))}
              </span>
              <span style={{ textAlign: 'right' }}>Ø</span>
            </div>
            {stats.map((s) => (
              <div
                class="reihe"
                title={t('{label}: {min} bis {max} Sterne, Ø {mittel}', { label: kriteriumLabel(LABELS[s.kriterium]), min: halbSterne(s.min), max: halbSterne(s.max), mittel: sterneText(s.mittel) })}
              >
                <span class="name">{kriteriumLabel(LABELS[s.kriterium])}</span>
                <div class="achse" role="img" aria-label={t('{label}: vergeben {stufen}', { label: kriteriumLabel(LABELS[s.kriterium]), stufen: s.stufen.map(halbSterne).join(', ') || t('nichts') })}>
                  {s.min !== null && s.max !== null && (
                    <div class="band" style={{ left: pos(s.min), width: `calc(${pos(s.max)} - ${pos(s.min)})` }} />
                  )}
                  {STUFEN.map((st) => (
                    <div class={s.stufen.includes(st) ? 'stufe an' : 'stufe'} style={{ left: pos(st) }} />
                  ))}
                  {s.mittel !== null && <div class="mittel" style={{ left: pos(s.mittel) }} />}
                </div>
                <span class="wert">{sterneText(s.mittel)}</span>
              </div>
            ))}
          </div>
          <div class="legende">
            <span>
              <i style={{ width: '8px', borderRadius: '50%' }} /> {t('vergebene Sterne')}
            </span>
            <span>
              <i class="strich" /> {t('Mittelwert')}
            </span>
          </div>
        </section>

        <section class="karte">
          <h2>{t('Kennzahlen')}</h2>
          <ul class="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
            {stats.map((s) => {
              const diag = diagnose(s);
              return (
                <li class="min-w-0 rounded-xl border border-[var(--linie)] p-3">
                  <div class="flex items-baseline justify-between gap-3">
                    <b>{kriteriumLabel(LABELS[s.kriterium])}</b>
                    <span class="mono">Ø {sterneText(s.mittel)} ★</span>
                  </div>
                  <div class="mono mt-1 text-[13px] text-[var(--text-2)]">
                    {halbSterne(s.min)}–{halbSterne(s.max)} ★ · {t('Spanne')} {stk(s.spanne)} · {t('Streuung')} {stk(s.streuung)}
                    {s.kriterium !== 'geschmack' && ` · ${t('Korr. Geschmack')} ${r2(s.korrGeschmack)}`}
                  </div>
                  {diag.length > 0 && <div class="diagnose mt-1">{diag.join(' · ')}</div>}
                </li>
              );
            })}
          </ul>
        </section>

        <div class="raster raster-2">
          <section class="karte">
            <h2>{t('Schmeckt es ab dem dritten besser?')}</h2>
            <div class="pegel" role="list">
              {p.map((x) => (
                <div class="saeule" role="listitem" title={t('{nr}. Becher: {n}×, Ø {mittel}', { nr: `${x.becherNr}${x.becherNr === 5 ? '+' : ''}`, n: x.anzahl, mittel: sterneText(x.mittel) })}>
                  <div
                    class={x.mittel === null ? 'fuellung ohne' : 'fuellung'}
                    style={{ height: `${((x.mittel ?? 0.2) / pMax) * 100}%` }}
                  />
                  <span class="w">{sterneText(x.mittel)}</span>
                  <span class="l">
                    {x.becherNr === 5 ? '5.+' : `${x.becherNr}.`} · {x.anzahl}×
                  </span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-2)', margin: '14px 0 0' }}>
              {t('Steigen die Sterne mit der Becher-Nr., bewertet ihr den Pegel mit. Die App zählt die Becher-Nr. des Abends automatisch mit.')}
            </p>
          </section>

          <section class="karte">
            <h2>{t('Überblick')}</h2>
            <div class="raster raster-kpi" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
              <div class="kpi" style={{ padding: 0 }}>
                <div class="wert">{u.zehner}</div>
                <div class="label">{t('mal 5 Sterne')}</div>
              </div>
              <div class="kpi" style={{ padding: 0 }}>
                <div class="wert">{u.einsOderZwei}</div>
                <div class="label">{t('mal 1 Stern oder weniger')}</div>
              </div>
              <div class="kpi" style={{ padding: 0 }}>
                <div class="wert">{sterneText(u.beste)} ★</div>
                <div class="label">{t('beste Gesamtwertung')}</div>
              </div>
              <div class="kpi" style={{ padding: 0 }}>
                <div class="wert">{sterneText(u.schlechteste)} ★</div>
                <div class="label">{t('schlechteste Gesamtwertung')}</div>
              </div>
            </div>
          </section>
        </div>
      </div>
      <Betreiber />
    </>
  );
}
