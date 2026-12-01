// Läuft vor dem ersten Zeichnen: setzt das gespeicherte Theme (Standard dunkel; hell; auto = folgt dem System),
// damit beim Laden nichts aufblitzt. Muss eine eigene Datei sein, weil die Seite keine Inline-Skripte erlaubt.
try {
  // Standard ist Dunkel; nur wer Hell oder „Wie System“ (auto) gewählt hat, bekommt etwas anderes
  var t = localStorage.getItem('gluehlabor.theme');
  if (t !== 'auto') document.documentElement.setAttribute('data-theme', t === 'hell' ? 'hell' : 'dunkel');
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'dunkel');
}

// Sparmodus: nur auf sehr schwachen Geräten (wenig Speicher/Kerne, Datensparmodus) oder wenn eine frühere Messung Ruckeln zeigte
// (gluehlabor.leistung = langsam, gesetzt von messeLeistung in daten/darstellung.ts), sonst läuft alles mit Schnee. Eigene Wahl: gluehlabor.sparmodus = an | aus
try {
  var sp = localStorage.getItem('gluehlabor.sparmodus');
  var n = navigator;
  var schwach =
    localStorage.getItem('gluehlabor.leistung') === 'langsam' ||
    (n.deviceMemory && n.deviceMemory <= 2) ||
    (n.hardwareConcurrency && n.hardwareConcurrency <= 2) ||
    (n.connection && n.connection.saveData === true);
  if (sp === 'an' || (sp !== 'aus' && schwach)) document.documentElement.setAttribute('data-lite', '');
} catch (e) {}
