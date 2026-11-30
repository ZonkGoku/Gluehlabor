// Seltene Seiten werden erst beim ersten Besuch geladen (kleinerer Start). Die Dateien liegen im Precache der PWA, gehen also auch offline.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';

export function laden<K extends string, P extends object>(importiere: () => Promise<Record<K, ComponentType<P>>>, name: K): ComponentType<P> {
  let komponente: ComponentType<P> | null = null;
  let versprechen: Promise<void> | null = null;
  return function Geladen(props: P) {
    const [fehler, setFehler] = useState(false);
    const [, neu] = useState(0);
    useEffect(() => {
      if (komponente) return;
      versprechen ??= importiere().then((m) => {
        komponente = m[name];
      });
      versprechen.then(() => neu((n) => n + 1)).catch(() => {
        versprechen = null; // beim nächsten Besuch noch einmal versuchen
        setFehler(true);
      });
    }, []);
    const C = komponente;
    if (C) return <C {...props} />;
    if (fehler) {
      return (
        <p class="nm glas rounded-3xl p-6 text-center text-dunst" role="alert">
          {t('Die Seite konnte nicht geladen werden.')}{' '}
          <a href="" onClick={(e) => { e.preventDefault(); location.reload(); }} class="font-semibold text-gold-300">{t('Neu laden')}</a>
        </p>
      );
    }
    return <div class="min-h-[40vh]" aria-busy="true" />;
  };
}
