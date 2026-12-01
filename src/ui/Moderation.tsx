// Moderation im Browser, nur für Geräte, die sich mit dem Prüfstellen-Code ausgewiesen haben.
import { useEffect, useState } from 'preact/hooks';
import { HAT_SERVER } from '../daten/config';
import { leseEinstellung } from '../daten/db';
import { fotoAdresse } from '../daten/fotos';
import { aendereStand, entferne, entzieheZugang, fehlerText, ersetzeName, verbindePersonen, ladeMeldungen, loescheGeraet, sperreGeraet, verstecke, versteckeFoto, verwirfMeldung, type Meldung } from '../daten/moderation';
import { MELDEGRUENDE } from '../daten/sync';
import { useEintraege, useGeraetId } from './daten';
import { raterAnzeige } from './bausteine';
import { findeDubletten, type Dublette } from '../lib/dubletten';
import { AdminStaende } from './AdminStaende';
import { GewichteEditor } from './GewichteEditor';
import { Stern, setzeSymbol, useSymbol, type Symbolart } from './nacht/SterneWert';
import { baueStaende } from '../lib/staende';
import { sterneText } from '../lib/format';
import { bewerte } from '../lib/scoring';
import { useGewichte } from './daten';
import { datumKurz } from './bausteine';
import { ortText } from '../lib/orte';
import { MARKTLISTE } from './stammdaten';
import { useLive } from './hooks';
import { t, tn } from '../i18n';

const KNOPF = 'glas rounded-full px-3.5 py-2 text-xs font-semibold text-eis transition hover:text-gold-300 disabled:opacity-50';
const FELD = 'glas w-full rounded-2xl px-3.5 py-2.5 text-sm text-eis outline-none focus-visible:ring-2 focus-visible:ring-gold-400/70';
const grundText = (g: string) => t(MELDEGRUENDE.find((m) => m.wert === g)?.label ?? g);


/** Ein mögliches Doppelt: zu einem der beiden Namen zusammenführen oder unter einem eigenen Namen. */
function DoppeltZeile({ d, namen, fuehrZusammen, mitName }: {
  d: Dublette;
  namen: (st: Dublette['von']) => string;
  fuehrZusammen: (von: Dublette['von'], nach: Dublette['von']) => void;
  mitName: (d: Dublette, name: string) => void;
}) {
  const [eigen, setEigen] = useState(d.nach.stand);
  return (
    <li class="rounded-2xl border border-rand bg-flaeche p-3.5">
      <p class="text-sm text-eis">
        <b>{d.von.stand}</b> <span class="text-dunst">({tn(d.von.bewertungen.length, '{n} Bewertung', '{n} Bewertungen')}: {namen(d.von)})</span>
      </p>
      <p class="text-sm text-eis">
        <b>{d.nach.stand}</b> <span class="text-dunst">({tn(d.nach.bewertungen.length, '{n} Bewertung', '{n} Bewertungen')}: {namen(d.nach)})</span>
      </p>
      <p class="mt-1 text-xs text-dunst">{[d.nach.stadt, d.nach.markt].filter(Boolean).join(' · ')}</p>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" class={KNOPF} onClick={() => fuehrZusammen(d.von, d.nach)}>
          {t('Alles zu „{b}"', { b: d.nach.stand })}
        </button>
        <button type="button" class={KNOPF} onClick={() => fuehrZusammen(d.nach, d.von)}>
          {t('Alles zu „{b}"', { b: d.von.stand })}
        </button>
      </div>
      <div class="mt-2 flex flex-wrap gap-2">
        <input class={`${FELD} !w-auto min-w-[12rem] flex-1`} value={eigen} maxLength={80} aria-label={t('Eigener Name')} onInput={(e) => setEigen((e.target as HTMLInputElement).value)} />
        <button type="button" class={KNOPF} disabled={eigen.trim().length < 2} onClick={() => mitName(d, eigen.trim())}>
          {t('Alles unter diesem Namen')}
        </button>
      </div>
    </li>
  );
}

const SYMBOL_NAME: Record<Symbolart, string> = { stern: 'Stern', flocke: 'Schneeflocke', becher: 'Glühweinbecher' };
function SymbolWahl({ art }: { art: Symbolart }) {
  const aktuell = useSymbol();
  return (
    <button
      type="button"
      onClick={() => setzeSymbol(art)}
      aria-pressed={aktuell === art}
      class={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border-2 px-4 text-left ${aktuell === art ? 'border-[var(--nm-stern)]' : 'border-rand'}`}
    >
      <span class="font-semibold text-eis">{t(SYMBOL_NAME[art])}</span>
      <span class="flex items-center gap-1">
        <Stern fuellung={1} groesse={22} art={art} />
        <Stern fuellung={1} groesse={22} art={art} />
        <Stern fuellung={0.7} groesse={22} art={art} />
        <Stern fuellung={0} groesse={22} art={art} />
      </span>
    </button>
  );
}

export function Moderation() {
  const pruefstelle = useLive(() => leseEinstellung<boolean>('pruefstelle', false), [], false);
  const eigeneId = useGeraetId();
  const [liste, setListe] = useState<Meldung[] | null>(null);
  const [meldung, setMeldung] = useState('');
  const [loeschId, setLoeschId] = useState('');
  const [nameAlt, setNameAlt] = useState('');
  const [nameNeu, setNameNeu] = useState('');
  const [doppelte, setDoppelte] = useState<{ name: string; personen: number; bewertungen: number }[] | null>(null);
  const alle = useEintraege();
  const gewichte = useGewichte();
  const [suche, setSuche] = useState('');
  const [gewaehlt, setGewaehlt] = useState<Set<string>>(new Set());
  const [ansicht, setAnsicht] = useState<'staende' | 'doppelte' | 'meldungen' | 'fotos' | 'bewertungen' | 'mehr'>('staende');
  const dubletten = alle ? findeDubletten(baueStaende(alle, MARKTLISTE, gewichte)) : [];

  const lade = async () => {
    try {
      setListe(await ladeMeldungen());
      setMeldung('');
    } catch (err) {
      setMeldung(fehlerText(err));
    }
  };
  useEffect(() => {
    if (pruefstelle && HAT_SERVER) void lade();
  }, [pruefstelle]);

  const tu = async (f: () => Promise<unknown>, ok: string | (() => string)) => {
    setMeldung(t('Einen Moment …'));
    try {
      await f();
      await lade();
      setMeldung(typeof ok === 'function' ? ok() : t(ok));
    } catch (err) {
      setMeldung(fehlerText(err));
    }
  };

  if (!pruefstelle || !HAT_SERVER) {
    return (
      <div class="nm">
        <div class="glas rounded-3xl p-8 text-center">
          <p class="font-display text-3xl uppercase tracking-wide text-eis">{t('Nur für die Prüfstelle')}</p>
          <p class="mt-2 text-dunst">{t('Schalte dieses Gerät im Profil mit dem Prüfstellen-Code frei.')}</p>
          <a href="#/profil" class="mt-4 inline-block font-semibold text-gold-300 no-underline">
            {t('Zum Profil')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div class="nm">
      <div class="mb-5 mt-2">
        <p class="etikett !text-gold-300">{t('Prüfstelle')}</p>
        <h1 class="mt-2 font-display text-[40px] uppercase leading-[1] tracking-wide text-eis sm:text-5xl">{t('Moderation')}</h1>
        <p class="mt-2 text-sm text-dunst">
          {t('Stände aufräumen, Meldungen bearbeiten.')}
        </p>
      </div>
      {meldung && (
        <p class="mb-3 text-sm text-gold-300" role="status">
          {meldung}
        </p>
      )}

      <div class="mb-4 flex flex-wrap gap-2" role="tablist" aria-label={t('Bereich')}>
        {([
          ['staende', t('Stände'), null],
          ['doppelte', t('Doppelte'), dubletten.length],
          ['meldungen', t('Meldungen'), liste?.length ?? null],
          ['fotos', t('Fotos'), alle ? alle.filter((x) => x.foto).length : null],
          ['bewertungen', t('Bewertungen'), alle?.length ?? null],
          ['mehr', t('Mehr'), null],
        ] as const).map(([id, label, n]) => (
          <button
            type="button"
            role="tab"
            aria-selected={ansicht === id}
            onClick={() => setAnsicht(id)}
            class={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition ${ansicht === id ? 'text-[#1a1020]' : 'glas text-eis'}`}
            style={ansicht === id ? { background: 'linear-gradient(135deg,#ffe29a,#ff8a3d)' } : undefined}
          >
            {label}
            {n ? <span class="ml-1.5 rounded-full bg-black/25 px-1.5 font-mono text-xs">{n}</span> : null}
          </button>
        ))}
      </div>

      {ansicht === 'staende' && alle && <AdminStaende alle={alle} gewichte={gewichte} tu={tu} />}

      {ansicht === 'fotos' && alle && (
        <section aria-label={t('Fotos')}>
          {alle.filter((x) => x.foto).length === 0 ? (
            <p class="glas rounded-3xl p-5 text-dunst">{t('Noch keine Fotos der Community.')}</p>
          ) : (
            <ul class="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">
              {alle
                .filter((x) => x.foto)
                .sort((a, b) => b.erstelltAm - a.erstelltAm)
                .map((x) => (
                  <li class="glas overflow-hidden rounded-2xl">
                    <a href={`#/becher/${encodeURIComponent(x.id)}`} class="block">
                      <img src={fotoAdresse(x, true)} alt="" loading="lazy" decoding="async" class="aspect-square w-full object-cover" />
                    </a>
                    <div class="flex items-center justify-between gap-2 px-2.5 py-2">
                      <span class="min-w-0 truncate text-[13px] text-dunst">{x.stand}</span>
                      <button
                        type="button"
                        class="min-h-[44px] shrink-0 rounded-full px-3 text-[13px] font-semibold text-wein-400"
                        onClick={() => void tu(async () => versteckeFoto(x.id, true), t('Foto ausgeblendet.'))}
                      >
                        {t('Ausblenden')}
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      {ansicht === 'meldungen' && (
        <>
      <h2 class="etikett !text-[11px]">{t('Offene Meldungen')} {liste ? `· ${liste.length}` : ''}</h2>
      {liste?.length === 0 && <p class="mt-2 text-dunst">{t('Keine offenen Meldungen.')}</p>}
      <ul class="mt-2 grid gap-2 md:grid-cols-2">
        {liste?.map((m) => (
          <li class="rounded-2xl border border-rand bg-flaeche p-3.5">
            <p class="font-semibold text-eis">
              {m.stand ?? t('Unbekannt')} <span class="font-normal text-dunst">· {m.markt ?? ''}</span>
            </p>
            <p class="text-xs text-dunst">
              {t('{n}× gemeldet:', { n: m.anzahl })} {[...new Set((m.gruende ?? '').split(','))].filter(Boolean).map(grundText).join(', ')} · {t('von {name}', { name: m.name ?? t('Anonym') })}
              {m.versteckt ? ` · ${t('schon ausgeblendet')}` : ''}
            </p>
            {m.notiz && <p class="mt-1 text-sm text-eis/90">„{m.notiz}"</p>}
            <div class="mt-2 flex flex-wrap gap-2">
              <a class={`${KNOPF} no-underline`} href={`#/becher/${encodeURIComponent(m.id)}`}>
                {t('Ansehen')}
              </a>
              {!m.versteckt && (
                <button type="button" class={KNOPF} onClick={() => tu(() => verstecke([m.id], true), 'Ausgeblendet.')}>
                  {t('Ausblenden')}
                </button>
              )}
              <button type="button" class={KNOPF} onClick={() => tu(() => verwirfMeldung(m.id), 'Meldung verworfen.')}>
                {t('Verwerfen')}
              </button>
              {m.geraet_id && m.geraet_id !== eigeneId && (
                <button
                  type="button"
                  class={KNOPF}
                  onClick={() => confirm(t('Dieses Gerät sperren? Alle seine Bewertungen werden ausgeblendet.')) && void tu(() => sperreGeraet(m.geraet_id!, true), 'Gerät gesperrt.')}
                >
                  {t('Gerät sperren')}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

        </>
      )}

      {ansicht === 'doppelte' && (
        <>
      {(() => {
        const namen = (st: Dublette['von']) => [...new Set(st.bewertungen.map((e) => raterAnzeige(e)))].join(', ');
        const fuehrZusammen = (von: Dublette['von'], nach: Dublette['von']) =>
          confirm(t('„{a}" ({n} Bewertungen) in „{b}" zusammenführen? Wer bewertet hat, bleibt an jeder Bewertung erhalten.', { a: von.stand, n: von.bewertungen.length, b: nach.stand })) &&
          void tu(() => aendereStand(von.bewertungen.map((e) => e.id), nach.stand, nach.markt, nach.stadt ?? ''), 'Zusammengeführt.');
        return (
          <section class="glas mt-6 rounded-3xl p-4">
            <h2 class="etikett !text-[11px]">{t('Mögliche Doppelte')} · {dubletten.length}</h2>
            <p class="mt-1 text-xs text-dunst">{t('Gleiche Stadt, ähnlicher Name. Beim Zusammenführen bleibt an jeder Bewertung, wer sie abgegeben hat.')}</p>
            {dubletten.length === 0 && <p class="mt-2 text-sm text-dunst">{t('Keine Doppelten gefunden.')}</p>}
            <ul class="mt-2 grid gap-2">
              {dubletten.map((d) => (
                <DoppeltZeile
                  d={d}
                  namen={namen}
                  fuehrZusammen={fuehrZusammen}
                  mitName={(dd, name) =>
                    confirm(t('Alle {n} Bewertungen unter „{b}" zusammenführen? Wer bewertet hat, bleibt an jeder Bewertung erhalten.', { n: dd.von.bewertungen.length + dd.nach.bewertungen.length, b: name })) &&
                    void tu(
                      () => aendereStand([...dd.von.bewertungen, ...dd.nach.bewertungen].map((e) => e.id), name, dd.nach.markt, dd.nach.stadt ?? ''),
                      'Zusammengeführt.',
                    )
                  }
                />
              ))}
            </ul>
          </section>
        );
      })()}

        </>
      )}

      {ansicht === 'bewertungen' && (
        <>
      <section class="glas mt-6 rounded-3xl p-4">
        <h2 class="etikett !text-[11px]">{t('Alle Bewertungen')}{alle ? ` · ${alle.length}` : ''}</h2>
        <p class="mt-1 text-xs text-dunst">{t('Testeinträge oder Unfug? Auswählen und endgültig löschen. Das lässt sich nicht rückgängig machen.')}</p>
        <input class={`${FELD} mt-2`} placeholder={t('Suchen: Stand, Stadt oder Name')} aria-label={t('Suchen: Stand, Stadt oder Name')} value={suche} onInput={(e) => setSuche((e.target as HTMLInputElement).value)} />
        {(() => {
          const q = suche.trim().toLowerCase();
          const treffer = (alle ?? [])
            .filter((e) => !q || `${e.stand} ${e.stadt ?? ''} ${e.markt} ${e.name ?? ''}`.toLowerCase().includes(q))
            .sort((a, b) => b.erstelltAm - a.erstelltAm);
          const sichtbar = treffer.slice(0, 150);
          const wahl = sichtbar.filter((e) => gewaehlt.has(e.id));
          const umschalten = (id: string) => setGewaehlt((g) => { const n = new Set(g); n.has(id) ? n.delete(id) : n.add(id); return n; });
          return (
            <>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <button type="button" class={KNOPF} onClick={() => setGewaehlt(new Set(sichtbar.map((e) => e.id)))}>
                  {t('Alle sichtbaren wählen')}
                </button>
                <button type="button" class={KNOPF} disabled={gewaehlt.size === 0} onClick={() => setGewaehlt(new Set())}>
                  {t('Auswahl aufheben')}
                </button>
                <button
                  type="button"
                  class={`${KNOPF} !text-wein-400`}
                  disabled={wahl.length === 0}
                  onClick={() =>
                    confirm(t('{n} Bewertungen endgültig löschen? Das lässt sich nicht rückgängig machen.', { n: wahl.length })) &&
                    void tu(async () => { await entferne(wahl); setGewaehlt(new Set()); }, () => t('{n} Bewertungen gelöscht.', { n: wahl.length }))
                  }
                >
                  {t('Auswahl löschen ({n})', { n: wahl.length })}
                </button>
              </div>
              <ul class="mt-3 grid max-h-[60vh] gap-1.5 overflow-y-auto">
                {sichtbar.map((e) => (
                  <li>
                    <label class="flex cursor-pointer items-center gap-3 rounded-2xl border border-rand bg-flaeche px-3 py-2 text-sm">
                      <input type="checkbox" checked={gewaehlt.has(e.id)} onChange={() => umschalten(e.id)} aria-label={t('Auswählen: {stand}', { stand: e.stand })} />
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-semibold text-eis">{e.stand}</span>
                        <span class="block truncate text-xs text-dunst">
                          {[ortText(MARKTLISTE, e), datumKurz(e.datum) ?? t('Saison {s}', { s: e.saison }), raterAnzeige(e)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span class="font-display text-xl text-gold-300">{sterneText(bewerte(e.noten, gewichte).gesamt)}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {treffer.length > sichtbar.length && <p class="mt-2 text-xs text-dunst">{t('Es werden die neuesten {n} gezeigt. Mit der Suche findest du die übrigen.', { n: sichtbar.length })}</p>}
            </>
          );
        })()}
      </section>

        </>
      )}

      {ansicht === 'mehr' && (
        <>
          <section class="glas mb-4 rounded-3xl p-4">
            <h2 class="etikett !text-[11px]">{t('Bewertungssymbol (zum Ausprobieren)')}</h2>
            <p class="mt-1 text-xs text-dunst">{t('Gilt nur auf diesem Gerät. Zeigt, wie die Bewertung mit anderem Symbol aussähe.')}</p>
            <div class="mt-3 grid gap-2">
              {(['stern', 'flocke', 'becher'] as Symbolart[]).map((a) => (
                <SymbolWahl art={a} />
              ))}
            </div>
          </section>

          <section class="glas rounded-3xl p-4">
            <h2 class="etikett !text-[11px]">{t('Gewichtung der Noten')}</h2>
            <p class="mt-1 text-xs text-dunst">{t('Gilt nur auf diesem Gerät. Für alle anderen zählen die Standardwerte.')}</p>
            <div class="mt-3">
              <GewichteEditor gewichte={gewichte} />
            </div>
          </section>

      <section class="glas mt-6 rounded-3xl p-4">
        <h2 class="etikett !text-[11px]">{t('Gleichnamige zusammenführen')}</h2>
        <p class="mt-1 text-xs text-dunst">{t('Dieselbe Person mit zwei Browsern oder Handys steht doppelt da. Das führt alle Gleichnamigen zu einer Person zusammen (die mit den meisten Bewertungen bleibt). Neue Namen sind ab jetzt eindeutig.')}</p>
        <button type="button" class={`${KNOPF} mt-2`} onClick={() => void tu(async () => { setDoppelte((await verbindePersonen(true)).gruppen); }, 'Vorschau geladen.')}>
          {t('Vorschau')}
        </button>
        {doppelte && doppelte.length === 0 && <p class="mt-2 text-sm text-dunst">{t('Keine gleichnamigen Personen.')}</p>}
        {doppelte && doppelte.length > 0 && (
          <>
            <ul class="mt-2 grid gap-1 text-sm text-eis">
              {doppelte.map((d) => (
                <li>
                  <b>{d.name}</b> · {tn(d.personen, '{n} Person', '{n} Personen')} · {tn(d.bewertungen, '{n} Bewertung', '{n} Bewertungen')}
                </li>
              ))}
            </ul>
            <button
              type="button"
              class={`${KNOPF} mt-2`}
              onClick={() =>
                confirm(t('{n} Namen zusammenführen?', { n: doppelte.length })) &&
                void (async () => {
                  let n = 0;
                  await tu(async () => { n = (await verbindePersonen(false)).verbunden; setDoppelte(null); }, () => t('{n} Personen verbunden.', { n }));
                })()
              }
            >
              {t('Jetzt zusammenführen')}
            </button>
          </>
        )}
      </section>

      <section class="glas mt-6 rounded-3xl p-4">
        <h2 class="etikett !text-[11px]">{t('Namen ersetzen')}</h2>
        <p class="mt-1 text-xs text-dunst">{t('Jemand hat seinen Namen korrigiert? Ersetzt den alten Namen an allen Bewertungen. Schreibweise genau wie angezeigt.')}</p>
        <input class={`${FELD} mt-2`} placeholder={t('Alter Name')} aria-label={t('Alter Name')} value={nameAlt} onInput={(e) => setNameAlt((e.target as HTMLInputElement).value)} />
        <input class={`${FELD} mt-2`} placeholder={t('Neuer Name')} aria-label={t('Neuer Name')} value={nameNeu} onInput={(e) => setNameNeu((e.target as HTMLInputElement).value)} />
        <button
          type="button"
          class={`${KNOPF} mt-2`}
          disabled={nameAlt.trim() === '' || nameNeu.trim() === ''}
          onClick={() =>
            confirm(t('Alle Bewertungen von „{alt}“ auf „{neu}“ umstellen?', { alt: nameAlt.trim(), neu: nameNeu.trim() })) &&
            void (async () => {
              let n = 0;
              await tu(async () => { n = await ersetzeName(nameAlt.trim(), nameNeu.trim()); }, () => t('{n} Bewertungen umbenannt.', { n }));
            })()
          }
        >
          {t('Namen ersetzen')}
        </button>
      </section>

      <section class="glas mt-6 rounded-3xl p-4">
        <h2 class="etikett !text-[11px]">{t('Löschen auf Anfrage')}</h2>
        <p class="mt-1 text-xs text-dunst">{t('Geräte-Kennung steht im Profil der Person. „Name" entfernt nur den Namen, „Alles" macht alle Bewertungen des Geräts unkenntlich.')}</p>
        <input class={`${FELD} mt-2`} placeholder={t('Geräte-Kennung')} aria-label={t('Geräte-Kennung')} value={loeschId} onInput={(e) => setLoeschId((e.target as HTMLInputElement).value.trim())} />
        <div class="mt-2 flex gap-2">
          <button type="button" class={KNOPF} disabled={loeschId.length < 16} onClick={() => tu(() => loescheGeraet(loeschId, 'name'), 'Name entfernt.')}>
            {t('Nur Namen löschen')}
          </button>
          <button
            type="button"
            class={KNOPF}
            disabled={loeschId.length < 16}
            onClick={() => confirm(t('Alle Bewertungen dieses Geräts unwiderruflich unkenntlich machen?')) && void tu(() => loescheGeraet(loeschId, 'alles'), 'Alles gelöscht.')}
          >
            {t('Alles löschen')}
          </button>
        </div>
      </section>

      <section class="glas mt-4 rounded-3xl p-4">
        <h2 class="etikett !text-[11px]">{t('Zugang entziehen')}</h2>
        <p class="mt-1 text-xs text-dunst">
          {t('Handy verloren? Danach verlieren alle anderen Geräte die Prüfstellen-Rechte. Ändere anschließend den Prüfstellen-Code beim Server, bevor du die Geräte neu freischaltest. Bisherige Prüfstellen-Siegel bleiben.')}
        </p>
        <button
          type="button"
          class={`${KNOPF} mt-2`}
          onClick={() => confirm(t('Allen anderen Geräten die Prüfstellen-Rechte entziehen?')) && void (async () => { let n = 0; await tu(async () => { n = await entzieheZugang(); }, () => t('Entzogen bei {n} Gerät(en).', { n })); })()}
        >
          {t('Anderen Geräten entziehen')}
        </button>
      </section>
        </>
      )}
    </div>
  );
}
