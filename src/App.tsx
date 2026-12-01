import { Detail } from './ui/Detail';
import { MeineBewertungen } from './ui/MeineBewertungen';
import { Erfassen } from './ui/Erfassen';
import { Profil } from './ui/Profil';
import { Geruest } from './ui/Geruest';
import { useRoute } from './ui/hooks';
import { Rangliste } from './ui/Rangliste';
import { StandSeite } from './ui/Stand';
import { Uebersicht } from './ui/Uebersicht';
import { useSprache } from './i18n/hooks';
import { laden } from './ui/Lazy';

const Aendern = laden(() => import('./ui/Aendern'), 'Aendern');
const Entdecken = laden(() => import('./ui/Entdecken'), 'Entdecken');
const Feedback = laden(() => import('./ui/Feedback'), 'Feedback');
const Fotos = laden(() => import('./ui/Fotos'), 'Fotos');
const RennenSeite = laden(() => import('./ui/Schlittenfahren'), 'RennenSeite');
const SchlittenfahrenUebersicht = laden<'SchlittenfahrenUebersicht', Record<string, never>>(() => import('./ui/Schlittenfahren'), 'SchlittenfahrenUebersicht');
const Einstellungen = laden(() => import('./ui/Einstellungen'), 'Einstellungen');
const Datenschutz = laden(() => import('./ui/Rechtliches'), 'Datenschutz');
const Impressum = laden(() => import('./ui/Rechtliches'), 'Impressum');
const Moderation = laden(() => import('./ui/Moderation'), 'Moderation');
const Spickzettel = laden(() => import('./ui/Spickzettel'), 'Spickzettel');
const Mitbewerten = laden(() => import('./ui/Mitbewerten'), 'Mitbewerten');
const Statistik = laden(() => import('./ui/Statistik'), 'Statistik');
const Teilen = laden(() => import('./ui/Teilen'), 'Teilen');
const Bewerter = laden(() => import('./ui/Bewerter'), 'Bewerter');
const Vergleich = laden(() => import('./ui/Vergleich'), 'Vergleich');

// Hash-Router: funktioniert unter jedem Pages-Unterpfad ohne 404-Tricks.
export function App() {
  useSprache(); // Sprachwechsel zeichnet alles neu
  const route = useRoute();
  // Dieselbe Kopfzeile überall: das Logo führt immer zur Startseite. Beim Bewerten ohne Tab-Leiste, dort sitzt unten „Speichern".
  if (route === 'erfassen') return <Geruest route={route} ohneNavigation><Erfassen /></Geruest>;
  if (route === 'teilen') return <Geruest route={route} ohneNavigation><Teilen /></Geruest>;
  if (route === 'mitbewerten') return <Geruest route={route} ohneNavigation><Mitbewerten /></Geruest>;
  if (route.startsWith('aendern/')) return <Geruest route={route} ohneNavigation><Aendern id={decodeURIComponent(route.slice('aendern/'.length))} /></Geruest>;

  let seite;
  if (route === 'rangliste') seite = <Rangliste />;
  else if (route.startsWith('becher/')) seite = <Detail id={decodeURIComponent(route.slice(7))} />;
  else if (route.startsWith('stand/')) seite = <StandSeite id={decodeURIComponent(route.slice(6))} />;
  else if (route === 'moderation') seite = <Moderation />;
  else if (route === 'mehr') {
    location.replace('#/profil'); // alter Link: „Mehr“ gibt es nicht mehr, Hilfe und Einstellungen stehen unter „Ich“
    return null;
  }
  else if (route === 'feedback') seite = <Feedback />;
  else if (route === 'entdecken') seite = <Entdecken />;
  else if (route === 'meine') seite = <MeineBewertungen />;
  else if (route === 'fotos') seite = <Fotos />;
  else if (route === 'schlittenfahren' || route === 'schlittenrennen' || route === 'kamelrennen') seite = <SchlittenfahrenUebersicht />;
  else if (route.startsWith('schlittenfahren/') || route.startsWith('schlittenrennen/') || route.startsWith('kamelrennen/')) seite = <RennenSeite id={route.slice(route.indexOf('/') + 1)} />;
  else if (route === 'bewerter') seite = <Bewerter />;
  else if (route === 'vergleich') seite = <Vergleich />;
  else if (route === 'statistik') seite = <Statistik />;
  else if (route === 'spickzettel') seite = <Spickzettel />;
  else if (route === 'einstellungen') seite = <Einstellungen />;
  else if (route === 'profil') seite = <Profil />;
  else if (route === 'impressum') seite = <Impressum />;
  else if (route === 'datenschutz') seite = <Datenschutz />;
  else seite = <Uebersicht />;

  return <Geruest route={route}>{seite}</Geruest>;
}
