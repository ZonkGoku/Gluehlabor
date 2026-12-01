// QR-Code und Link zum gemeinsamen Bewerten, mit „Schon dabei"-Liste. Gebraucht von der Teilen-Seite und vom Ticket nach dem Speichern.
import { useEffect } from 'preact/hooks';
import { db } from '../daten/db';
import { synchronisiere } from '../daten/sync';
import { besuchsLink, type Besuch } from '../lib/besuch';
import { raterAnzeige } from './bausteine';
import { MARKE } from '../marke';
import { useLive } from './hooks';
import { Qr } from './Qr';
import { EinladenKnopf } from './nacht/EinladenKnopf';
import { t, tn } from '../i18n';

export function TeilenBlock({ besuch }: { besuch: Besuch }) {
  const mitDabei = useLive(() => db.eintraege.where('besuchId').equals(besuch.id).toArray(), [besuch.id], []);

  // Solange der Code offen ist, kurz nachfragen: Die Mitbewertenden sollen schnell auftauchen.
  // (Die öffentliche Liste wird am Rand 5 s zwischengespeichert, deshalb nicht öfter.)
  useEffect(() => {
    const i = setInterval(() => void synchronisiere(), 10_000);
    return () => clearInterval(i);
  }, []);

  const link = besuchsLink(location.origin + location.pathname, besuch);
  const einladung = { titel: `${MARKE.name}: ${besuch.stand}`, text: t('Bewerte mit mir: {stand}', { stand: besuch.stand }), url: link };
  const namen = [...new Set(mitDabei.map((e) => raterAnzeige(e)))];

  return (
    <div class="grid justify-items-center gap-3 text-center">
      <div class="qr-box">
        <Qr text={link} titel={t('QR-Code zum Mitbewerten bei {stand}', { stand: besuch.stand })} />
      </div>
      <p class="max-w-xs text-sm text-dunst">
        {t('Mit der Handykamera scannen, fertig.')}
      </p>
      <EinladenKnopf einladung={einladung} />
      {namen.length > 0 && (
        <p class="text-sm text-eis" aria-live="polite">
          <b>{tn(mitDabei.length, '{n} Bewertung', '{n} Bewertungen')} {t('zu diesem Besuch:')}</b> {namen.join(', ')}
        </p>
      )}
    </div>
  );
}
