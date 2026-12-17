/* Beispiel-Fragenset – eigene, generische Fragen (keine Original-Klausurinhalte). */
(function (root) {
  var SAMPLE = {
    title: 'Beispiel: Grundlagen Wirtschaftsinformatik',
    description: 'Generisches Übungsset mit selbst formulierten Fragen zu Informatik- und BWL-Grundlagen. Kein Original-Prüfungsmaterial.',
    timeLimit: 15,
    questions: [
      { type: 'mc', prompt: 'Welche Dezimalzahl entspricht der Binärzahl 1011?', options: ['9', '11', '13', '15'], correct: [1], points: 1, explanation: '1·8 + 0·4 + 1·2 + 1·1 = 11.' },
      { type: 'mc', prompt: 'Welche Laufzeit hat die binäre Suche in einem sortierten Array im schlechtesten Fall?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], correct: [1], points: 1, explanation: 'Der Suchbereich halbiert sich mit jedem Schritt.' },
      { type: 'mc', prompt: 'Welche der folgenden Vorgehensmodelle gelten als agil? (Mehrfachauswahl)', options: ['Scrum', 'Kanban', 'Wasserfallmodell', 'Extreme Programming (XP)'], correct: [0, 1, 3], points: 2, explanation: 'Das Wasserfallmodell ist ein klassisches, sequenzielles Modell.' },
      { type: 'mc', prompt: 'Was bedeutet der HTTP-Statuscode 404?', options: ['Interner Serverfehler', 'Weiterleitung', 'Ressource nicht gefunden', 'Zugriff verweigert'], correct: [2], points: 1, explanation: '404 = Not Found. 500 wäre ein Serverfehler, 403 Zugriff verweigert.' },
      { type: 'mc', prompt: 'Welche Eigenschaft muss ein Primärschlüssel in einer relationalen Tabelle erfüllen?', options: ['Er muss numerisch sein', 'Er muss jede Zeile eindeutig identifizieren', 'Er muss aus genau einer Spalte bestehen', 'Er darf sich jederzeit ändern'], correct: [1], points: 1, explanation: 'Eindeutigkeit (und keine NULL-Werte) ist entscheidend; zusammengesetzte Schlüssel sind erlaubt.' },
      { type: 'mc', prompt: 'Fixkosten 10.000 €, Verkaufspreis 50 €/Stück, variable Kosten 30 €/Stück. Wo liegt die Gewinnschwelle (Break-even)?', options: ['200 Stück', '333 Stück', '500 Stück', '1.000 Stück'], correct: [2], points: 2, explanation: 'Deckungsbeitrag 20 €/Stück → 10.000 € / 20 € = 500 Stück.' },
      { type: 'mc', prompt: 'Welcher Begriff gehört NICHT zu den klassischen „4 P“ des Marketing-Mix?', options: ['Product', 'Price', 'Place', 'Profit'], correct: [3], points: 1, explanation: 'Die 4 P sind Product, Price, Place und Promotion.' },
      { type: 'open', prompt: 'Erkläre kurz den Unterschied zwischen Forderungen und Verbindlichkeiten in der Bilanz.', points: 3, solution: 'Forderungen sind Ansprüche des Unternehmens gegenüber Dritten (z. B. Kunden) und stehen auf der Aktivseite. Verbindlichkeiten sind Schulden des Unternehmens gegenüber Dritten (z. B. Lieferanten, Banken) und stehen auf der Passivseite.', keywords: ['Anspruch', 'Schulden', 'Aktiv', 'Passiv'] },
      { type: 'open', prompt: 'Was ist das Ziel der Normalisierung relationaler Datenbanken?', points: 2, solution: 'Redundanzen zu vermeiden und dadurch Anomalien (Einfüge-, Änderungs-, Löschanomalien) zu verhindern; Daten werden schrittweise in Normalformen überführt.', keywords: ['Redundanz', 'Anomalie', 'Normalform'] }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = SAMPLE; else root.KE_SAMPLE = SAMPLE;
})(typeof self !== 'undefined' ? self : this);
