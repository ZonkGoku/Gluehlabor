import { KRITERIEN } from '../lib/modell';
import type { Urteil } from '../lib/scoring';
import { halbSterne } from '../lib/format';
import { Betreiber, UrteilIcon } from './bausteine';
import { Symbol } from './Symbol';
import { ANKER, REGELN } from './stammdaten';
import { PruefSiegel } from './nacht/PruefSiegel';
import { DealMarke } from './nacht/DealMarke';
import { RangMedaille } from './nacht/RangMedaille';
import { t, kriteriumLabel } from '../i18n';

const GOLD_KNOPF = { background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)' };

/** Der Ablauf: fünf Schritte, je ein Satz. */
const SCHRITTE = [
  { symbol: 'pin', titel: 'Stand wählen', text: 'Stadt und Stand antippen oder eintippen. Der Markt ist freiwillig.' },
  { symbol: 'stern', titel: 'Preis und Sterne', text: 'Preis ohne Pfand eintragen, dann bis zu fünf Sterne je Kriterium vergeben.' },
  { symbol: 'kamera', titel: 'Foto und Teilen', text: 'Ein Foto ist freiwillig. Freunde bewerten per QR-Code oder Link mit.' },
  { symbol: 'pokal', titel: 'Rangliste', text: 'Alle Bewertungen eines Stands ergeben seinen Durchschnitt und seinen Platz.' },
  { symbol: 'ziel', titel: 'Rennen fahren', text: 'Jede Bewertung bringt deinen Schlitten einen Schritt voran.' },
] as const;

const URTEILE: Urteil[] = ['Nachschenken', 'Richtig gut', 'Geht klar', 'Einmal reicht', 'Weggießen'];

/** Häufige Fragen: kurz und ohne Fachbegriffe. */
const FRAGEN = [
  ['Brauche ich ein Konto?', 'Nein. Dein Handy bekommt eine anonyme Kennung. Einen Namen brauchst du nur, damit andere sehen, wer bewertet hat. Er darf ein Fantasiename sein.'],
  ['Wie entsteht die Note eines Stands?', 'Aus den Sternen aller Bewertungen. Der Geschmack zählt am meisten. Wer einen Stand mehrmals bewertet, zählt im Durchschnitt nur einmal. Mit weniger als drei Bewertenden steht „wenige Bewertungen“ dabei.'],
  ['Wie wird Preis-Leistung berechnet?', 'Automatisch aus den Glühwein-Sternen und dem Preis: Je Euro über dem üblichen Preis der Stadt fällt ein Viertelstern weg, darunter gibt es einen dazu. Alkoholfreie Sorten bekommen keine Preis-Leistung.'],
  ['Kann ich eine Bewertung ändern?', 'Ja, 20 Minuten lang unter „Meine“. Danach nicht mehr, damit die Rangliste fair bleibt.'],
  ['Was passiert mit meinen Fotos?', 'Andere sehen ein Foto nur, wenn du „Foto für alle sichtbar“ ankreuzt. Du kannst es jederzeit wieder privat machen oder löschen. Ort und Kameradaten werden entfernt.'],
  ['Was ist die Prüfstelle?', 'David und Philip bewerten selbst. Ihre Bewertungen tragen das Siegel und werden getrennt von der Community gezeigt.'],
  ['Etwas stimmt nicht oder fehlt?', 'Unangemessene Bewertungen meldest du auf der Detailseite. Alles andere sagst du uns unter „Was fehlt dir?“.'],
] as const;

const summary = { cursor: 'pointer', minHeight: '44px', display: 'flex', alignItems: 'center', fontWeight: 600 } as const;

export function Spickzettel() {
  return (
    <>
      <div class="seitenkopf">
        <div>
          <p class="eyebrow">{t('So geht es')}</p>
          <h1>{t('Hilfe')}</h1>
          <p class="unterzeile">{t('Glühwein bewerten ohne Konto: in fünf Schritten.')}</p>
        </div>
      </div>

      <ol class="nm m-0 mb-5 grid list-none gap-2 p-0" aria-label={t('Ablauf')}>
        {SCHRITTE.map((s, i) => (
          <li class="glas flex items-center gap-3 rounded-2xl px-3 py-3">
            <span class="grid size-12 shrink-0 place-items-center rounded-full border border-[var(--nm-stern)] text-gold-300">
              <Symbol name={s.symbol} groesse={24} />
            </span>
            <span class="min-w-0">
              <b class="block text-[15px] text-eis">
                <span class="mr-1.5 font-mono text-[12px] text-dunst">{i + 1}</span>
                {t(s.titel)}
              </b>
              <span class="block text-[13px] leading-snug text-dunst">{t(s.text)}</span>
            </span>
          </li>
        ))}
      </ol>

      <div class="raster">
        <section class="karte">
          <h2>{t('Das bedeuten die Zeichen')}</h2>
          <ul class="nm m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 text-[14px]">
            <li class="flex items-center gap-3">
              <span class="grid w-14 shrink-0 place-items-center"><PruefSiegel groesse={34} /></span>
              <span>{t('Siegel: Der Stand wurde auch von David & Philip getestet.')}</span>
            </li>
            <li class="flex items-center gap-3">
              <span class="grid w-14 shrink-0 place-items-center"><DealMarke /></span>
              <span>{t('Top Deal: Preis und Glühwein passen besonders gut zusammen.')}</span>
            </li>
            <li class="flex items-center gap-3">
              <span class="flex w-14 shrink-0 justify-center gap-0.5">
                <RangMedaille stufe={1} groesse={18} />
                <RangMedaille stufe={2} groesse={18} />
                <RangMedaille stufe={3} groesse={18} />
              </span>
              <span>{t('Bronze, Silber, Gold neben einem Namen: Wer viel und vielseitig bewertet, steigt auf.')}</span>
            </li>
            <li class="flex items-center gap-3">
              <span class="w-14 shrink-0 text-center font-semibold text-[var(--nm-gruen,#5fd68a)]">▼</span>
              <span>{t('Grüner Preis: mindestens 50 Cent unter dem Durchschnitt der Liste. Rot ▲ heißt teurer.')}</span>
            </li>
          </ul>
          <h3 class="mb-2 mt-5 text-[13px] font-semibold uppercase tracking-wider text-dunst">{t('Das Urteil')}</h3>
          <ul class="nm m-0 grid list-none grid-cols-5 gap-1 p-0 text-center">
            {URTEILE.map((u) => (
              <li class="grid justify-items-center gap-1">
                <span class="text-gold-300"><UrteilIcon urteil={u} groesse={30} /></span>
                <span class="text-[12px] leading-tight text-eis">{t(u)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section class="karte">
          <h2>{t('Häufige Fragen')}</h2>
          <div class="grid gap-1">
            {FRAGEN.map(([f, a]) => (
              <details class="border-b border-[var(--linie)] pb-1 last:border-b-0">
                <summary style={summary}>{t(f)}</summary>
                <p class="m-0 pb-2 text-[14px] leading-relaxed text-[var(--text-2)]">{t(a)}</p>
              </details>
            ))}
          </div>
        </section>

        <details class="karte">
          <summary style={summary}>{t('Tipps für faire Bewertungen')}</summary>
          <ul class="m-0 grid gap-2 pl-5 text-[14px] leading-relaxed">
            {REGELN.map((r) => (
              <li>{t(r)}</li>
            ))}
          </ul>
        </details>

        <details class="karte">
          <summary style={summary}>{t('Was bedeuten die Sterne?')}</summary>
          <div class="raster raster-2">
            {KRITERIEN.map((k) => (
              <section>
                <h2>
                  {kriteriumLabel(ANKER[k].label)}
                  {ANKER[k].zusatz && <span style={{ fontWeight: 400, fontSize: '12.5px', color: 'var(--text-2)' }}> {t(ANKER[k].zusatz!)}</span>}
                </h2>
                <dl class="ankertafel">
                  {Object.entries(ANKER[k].anker)
                    .sort(([a], [b]) => Number(b) - Number(a))
                    .map(([stufe, text]) => (
                      <div>
                        <dt>{halbSterne(Number(stufe))} ★</dt>
                        <dd>{t(text)}</dd>
                      </div>
                    ))}
                </dl>
              </section>
            ))}
          </div>
        </details>

        <div class="grid gap-2">
          <a href="#/erfassen" class="flex min-h-[52px] items-center justify-center gap-2 rounded-full px-6 text-base font-semibold text-[#1a1020] no-underline" style={GOLD_KNOPF}>
            <Symbol name="plus" groesse={20} /> {t('Jetzt bewerten')}
          </a>
          <a href="#/feedback" class="glas flex min-h-[48px] items-center justify-center rounded-full px-6 text-[15px] font-semibold text-eis no-underline">
            {t('Was fehlt dir?')}
          </a>
          <p class="m-0 text-center text-[12px] text-dunst">{t('Ab 18. Trink verantwortungsvoll.')}</p>
        </div>
      </div>
      <Betreiber />
    </>
  );
}
