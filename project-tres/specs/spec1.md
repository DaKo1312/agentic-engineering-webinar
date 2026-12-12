# Spec 1 — tres: Projekt, Stack & Umfang

## Meta

- **Nummer:** 1
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet
- **Quelle:** `projektbeschreibung/tres-plan.md`

## Ausgangslage

Der rohe Plan beschreibt **tres**, eine eigenständige, urheberrechtsfreie Umsetzung eines
Shedding-Kartenspiels (Farben/Zahlen matchten, Sonderkarten, Strafenstapeln, „Tres!"-Ruf) gegen
1–3 Bots. Drei weitere Projektpläne liegen im Repo (Adventskalender, Sylvester); die Wahl fiel auf
tres, weil es zeitlos spielbar ist und als einziges Projekt ein offenes Epic 3 vorsieht.

## Design-Tree dieser Runde

### Q1 — Welches Projekt härten wir jetzt?

- **Empfehlung:** tres zuerst — Regeln am präzisesten spezifiziert, nicht datumsgebunden, Epic-3-Struktur passt zum Workshop.
- **Antwort des Nutzers:** **tres.**

### Q2 — Nur Pflicht-Epics oder auch Epic 3?

- **Empfehlung:** In dieser Session nur Epic 1 + 2 härten; Epic 3 (eigenes Feature, Ausgangsidee Multiplayer) später separat über `/plan-custom-epic`.
- **Antwort des Nutzers:** **Nur Epic 1 + 2** (der Empfehlung gefolgt).

### Q3 — Stack / Level?

- **Empfehlung:** Vite + TypeScript + Vitest — typisierte, DOM-freie Spiellogik als State-Machine, Tests erfüllen das TS-Akzeptanzkriterium, weniger Overhead als Angular im 2–3-h-Fenster.
- **Antwort des Nutzers:** **Vite + TypeScript + Vitest** (der Empfehlung gefolgt).

### Q4 — Zeitbudget?

- **Empfehlung:** 2–3 h verbindlich; Stretch-Features nur als „falls Zeit"-Positionen.
- **Antwort des Nutzers:** **2–3 h** (der Empfehlung gefolgt).

## Beschlüsse

1. Umgesetzt wird **tres** gemäß `projektbeschreibung/tres-plan.md`, jedoch **nur Epic 1 + 2**.
2. **Epic 3 ist nicht Teil dieser Spec** und wird zu einem späteren Zeitpunkt über
   `/plan-custom-epic` → `/grilling` → `/implement-spec` geplant.
3. **Stack:** Vite + TypeScript; **Tests:** Vitest.
4. Die verbindlichen Architektur-Regeln aus Plan-Abschnitt 10 (TypeScript/Angular) gelten sinngemäß:
   Spiellogik (gültige Züge, Effekte, Stapeln, Ruf, Rundenende) in einer eigenen Datei **ohne DOM-Abhängigkeit**
   als reine Funktionen / State-Machine (State rein → neuer State raus); **kein** Spiellogik-Code in
   Klick-Handlern oder UI-Code.
5. **Zeitbudget:** 2–3 h für die Umsetzung; Stretch-Features (Erklär-Tooltips, Schwierigkeitsgrad,
   Sound) sind optional und klar als solche zu kennzeichnen.
6. Projektordner: `project-tres/`; alles Weitere (Code, ADRs, Changelog) lebt darin.

## Frontier / Nächste Runde

Folgende Entscheidungen hängen an der Projekt-/Stack-Wahl und sind noch offen:

- **Spielregeln im Produkt:** anzeigen (Overlay, Onboarding, Tooltips) oder Regelkenntnis voraussetzen?
- **Design-Richtung:** Tisch-/Kartenoptik, eigene Farbpalette, Symbolsystem (Farbunabhängigkeit), Responsive-Anspruch.
- **Start / Setup:** Setup-Screen mit Bot-Anzahl, Defaults, Verhalten von „Neue Runde".
- **Bot-Tempo & Feedback:** Zugverzögerung, Hervorhebung, Übergänge.
- **Stretch-Umfang** innerhalb von Epic 1 + 2.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| spec1.md | Projektwahl tres, nur Epic 1 + 2, Stack Vite + TS + Vitest, Zeitbudget 2–3 h | Antworten eingearbeitet |
