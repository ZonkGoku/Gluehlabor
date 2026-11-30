// Läuft vor dem ersten Zeichnen: setzt das gespeicherte Theme (Standard dunkel; hell; auto = folgt dem System),
// damit beim Laden nichts aufblitzt. Muss eine eigene Datei sein, weil die Seite keine Inline-Skripte erlaubt.
try {
  // Standard ist Dunkel; nur wer Hell oder „Wie System“ (auto) gewählt hat, bekommt etwas anderes
  var t = localStorage.getItem('gluehlabor.theme');
  if (t !== 'auto') document.documentElement.setAttribute('data-theme', t === 'hell' ? 'hell' : 'dunkel');
} catch (e) {
  document.documentElement.setAttribute('data-theme', 'dunkel');
}

// Sparmodus: auf Android und schwachen Geräten ohne Unschärfe, Schnee und Leuchten (sonst friert die Anzeige ein). Eigene Wahl: gluehlabor.sparmodus = an | aus
try {
  var sp = localStorage.getItem('gluehlabor.sparmodus');
  var schwach = /Android/i.test(navigator.userAgent) || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  if (sp === 'an' || (sp !== 'aus' && schwach)) document.documentElement.setAttribute('data-lite', '');
} catch (e) {}
