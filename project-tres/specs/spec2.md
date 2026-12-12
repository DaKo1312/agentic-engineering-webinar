# Spec 2 — tres: Design, Setup & Spielgefühl

## Meta

- **Nummer:** 2
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet
- **Quelle:** `spec1.md`

## Ausgangslage

Spec 1 legt fest: tres, nur Epic 1 + 2, Vite + TypeScript + Vitest, 2–3 h. In dieser Runde wurden
die sichtbaren und spielgefühl-relevanten Entscheidungen geklärt.

## Design-Tree dieser Runde

### Q5 — Spielregeln im Produkt?

- **Empfehlung:** Kurzregel-Overlay über einen „?"-Button, jederzeit erreichbar; kein erzwungenes Onboarding; Tooltips bleiben Stretch.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q6 — Design-Richtung & Kartendesign?

- **Empfehlung:** Moderner dunkler Tisch (Nachtblau/Anthrazit, warme Akzente), flaches geometrisches Kartendesign; pro Farbe ein eigenes Symbol (Rot=Kreis, Gelb=Quadrat, Grün=Dreieck, Blau=Stern) plus kleinen Farbnamen; responsive bis Handy; bewusst keine Mattel-Anmutung.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q7 — Start, Setup & „Neue Runde"?

- **Empfehlung:** Setup-Screen beim Laden (Bot-Anzahl 1–3, Default 2, „Spiel starten"), keine Persistenz der Einstellungen. Gewinn-Screen: primär „Neue Runde" (gleiche Konfiguration), sekundär „Setup ändern".
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q8 — Bot-Tempo & Feedback?

- **Empfehlung:** ~800 ms Verzögerung zwischen Bot-Zügen, Anzeige „Bot X ist dran", letzte gelegte Karte kurz hervorgehoben, dezente CSS-Übergänge; Verzögerung nur im UI-Layer, Spiellogik bleibt synchron und testbar.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q9 — Stretch-Umfang?

- **Empfehlung:** Nichts fest einplanen; bei Restzeit zuerst Erklär-Tooltips, dann Sound. Schwierigkeitsgrad nicht.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q10 — Startspieler:in?

- **Empfehlung:** Die menschliche Spielerin beginnt jede Runde.
- **Antwort des Nutzers:** Empfehlung übernommen.

## Beschlüsse

1. **Regeln:** Kurzregel-Overlay via „?"-Button; kein Onboarding.
2. **Design:** Dunkler Tisch, geometrische Karten, Farben mit Symbol + Namen (Barrierefreiheit), responsiv.
3. **Flow:** Setup-Screen (1–3 Bots, Default 2) → Partie → Gewinn-Screen („Neue Runde" / „Setup ändern").
   Keine Persistenz von Einstellungen oder Spielstand.
4. **Bot-Züge** laufen mit ca. 800 ms Verzögerung im UI-Layer; die Spiellogik bleibt DOM-frei und testbar.
5. **Startspieler:in** ist immer die menschliche Spielerin.
6. **Stretch** (Tooltips, Sound) ist optional und wird nur bei Restzeit umgesetzt.

## Frontier / Nächste Runde

- **Spielfeld-Layout** (Anordnung Gegner, Stapel, Hand, Aktionsbereich).
- **Neustart mitten in der Partie** (Button + Bestätigung?).
- **„Tres!"-Ruf-Fenster:** Spielbarkeit bei ~800-ms-Bot-Zügen — das Regelwerk sagt „aktiv bis zum Zugbeginn des nächsten Spielers".

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| spec1.md | Projektwahl tres, nur Epic 1 + 2, Stack Vite + TS + Vitest, Zeitbudget 2–3 h | Antworten eingearbeitet |
| spec2.md | Design, Regeln-Anzeige, Setup-Flow, Bot-Tempo, Stretch, Startspieler:in | Antworten eingearbeitet |
