# DHBW Klausur-Engine – Klausuren realistisch üben

Klausur-Engine für Studierende im dualen Studium: eigene Fragensets (Multiple Choice & offen) erstellen, Klausur mit Zeitlimit simulieren, auswerten und Fehler gezielt wiederholen. Im Browser, ohne Anmeldung.

> **Hinweis:** Unabhängiges Projekt, kein offizielles Angebot der DHBW.

**Live:** https://ac-mad.github.io/dhbw-klausur-engine/ · **App:** [app.html](https://ac-mad.github.io/dhbw-klausur-engine/app.html) · **Tarif-Vorschau (nicht buchbar):** [checkout.html](https://ac-mad.github.io/dhbw-klausur-engine/checkout.html)

## Funktionen

- **Eigene Fragensets** – Multiple-Choice (auch Mehrfachauswahl) und offene Fragen mit Musterlösung, Punkten und Erklärung.
- **Klausurmodus mit Timer** – Zeitlimit, Fragen mischen, Fragenübersicht – und automatische Abgabe, wenn die Zeit abläuft.
- **Sofortige Auswertung** – Punkte, Prozent und Orientierungsnote. Offene Fragen bewertest du selbst – mit Schlüsselbegriff-Hinweisen.
- **Fehler wiederholen** – Ein Klick startet ein Training nur mit den falsch oder teilweise beantworteten Fragen.
- **Import & Export (JSON)** – Sets sichern oder mit der Lerngruppe teilen. Ein dokumentiertes JSON-Format macht es einfach.
- **Offline-freundlich & privat** – Alles bleibt im localStorage deines Browsers. Laufende Klausuren überstehen sogar ein Neuladen.

## Preise (geplant, derzeit nicht buchbar)

| Tarif | Preis | Enthalten |
|---|---|---|
| **Free** | 0 € (geplant) | Bis zu 3 Fragensets · Klausurmodus mit Timer · Auswertung & Fehlertraining · JSON-Export |
| **Pro** | 3,99 € / Monat (geplant) | Unbegrenzte Fragensets · JSON-Import & -Export · Verlauf & Statistiken · Druckansicht der Auswertung |
| **Semester-Pass** | 9,99 € einmalig, 6 Monate (geplant) | Alles aus Pro · 6 Monate Laufzeit · Kein Abo, keine Verlängerung · Ideal für die Klausurenphase |

> `checkout.html` ist eine **Tarif-Vorschau, keine Kaufseite**: Tarife sind nur geplant und nicht buchbar, es gibt keine Zahlung, keinen Vertrag und keine Karten- oder Personendatenfelder. Optional wird nur eine lokale Vorschau-Einstellung im localStorage gespeichert. Alle Funktionen sind derzeit kostenlos.

## Nutzung

1. **Set anlegen** – Eigene Fragen eintippen oder JSON importieren – ein Beispielset ist schon dabei.
2. **Klausur schreiben** – Mit Timer, wie in der echten Prüfung.
3. **Auswerten & wiederholen** – Fehler ansehen und gezielt nachtrainieren.

## JSON-Format (Import/Export)

```json
{
  "format": "klausur-engine/v1",
  "sets": [{
    "title": "Mein Set", "description": "", "timeLimit": 30,
    "questions": [
      { "type": "mc", "prompt": "Frage?", "options": ["A", "B", "C"], "correct": [1], "points": 1, "explanation": "optional" },
      { "type": "open", "prompt": "Erkläre …", "solution": "Musterlösung", "keywords": ["Begriff"], "points": 2 }
    ]
  }]
}
```

Bewertung: MC volle Punkte nur bei exakt richtiger Auswahl; offene Fragen per Selbstbewertung (0 / ½ / voll). Orientierungsnote nach eigener linearer Skala (50 % = 4,0), nicht offiziell. Das Beispielset enthält nur selbst formulierte, generische Fragen.


## Screenshots

![checkout](docs/checkout.png)
![exam](docs/exam.png)
![landing](docs/landing.png)
![library](docs/library.png)
![result](docs/result.png)

## Technik

- Vanilla HTML/CSS/JS, keine Abhängigkeiten, kein Build-Schritt, kein Backend
- Daten ausschließlich im `localStorage` des Browsers (JSON-Backup/Export möglich)
- Mobil-optimiert, Tastaturbedienung, sichtbarer Fokus, ARIA-Labels, Skip-Link
- Deutsche Oberfläche

| Datei | Zweck |
|---|---|
| `index.html` | Landingpage (Hero, Funktionen, Preise, FAQ) |
| `app.html`, `app.js` | Die App |
| `logic.js` | Reine Rechen-/Bewertungslogik (Browser + Node) |
| `checkout.html` | Tarif-Vorschau (nicht buchbar) |
| `impressum.html`, `datenschutz.html` | ENTWURF-Platzhalter, vor Veröffentlichung ausfüllen und prüfen lassen |
| `tests/logic.test.js` | Unit-Tests der Logik |

### Lokal starten & testen

```bash
python3 -m http.server 8000
```

```bash
node tests/logic.test.js
```

## Rechtliches

- Impressum und Datenschutzerklärung: nur **ENTWURF-Platzhalter** (`impressum.html`, `datenschutz.html`), müssen vor einem echten Launch ausgefüllt und rechtlich geprüft werden.
- Alle Seiten tragen `noindex, nofollow`, solange das Projekt ein Prototyp ist.
- Alle Beispieldaten sind fiktiv. Es gibt keine echten Kund:innen, Bewertungen oder Ergebnisse.

## Lizenz

© 2026 AC-MAD. **Alle Rechte vorbehalten.** Siehe [LICENSE](LICENSE). Der Quellcode ist einsehbar, aber nicht zur Nutzung, Vervielfältigung oder Weiterverbreitung freigegeben.
