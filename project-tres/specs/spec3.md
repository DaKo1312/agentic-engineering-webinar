# Spec 3 — tres: Spielfeld, Abbruch & „Tres!"-Fenster

## Meta

- **Nummer:** 3
- **Erstellt:** 2026-12-12
- **Status:** Antworten eingearbeitet, Frontier leer
- **Quelle:** `spec2.md`

## Ausgangslage

Spec 2 legt Design-Richtung, Regeln-Anzeige, Setup-Flow, Bot-Tempo und Startspieler:in fest.
Offen waren noch das Spielfeld-Layout, ein Abbruch während der Partie und die Fairness des
„Tres!"-Ruf-Fensters bei schnellen Bot-Zügen.

## Design-Tree dieser Runde

### Q11 — Spielfeld-Layout?

- **Empfehlung:** Gegner oben (Name, Kartenrückseiten, Anzahl), Mitte Ablage-/Nachziehstapel und aktuelle Farbe, unten eigene Hand plus Aktionsbereich. Hand als überlappender Fächer (Desktop) bzw. horizontal scrollbar (Handy). Buttons: „Karte ziehen“ (nur wenn erlaubt), „Strafe aufnehmen (N)“, „Tres!“; nach dem Ziehen einer spielbaren Karte zusätzlich „Zug beenden“.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q12 — Neustart mitten in der Partie?

- **Empfehlung:** Dezenter „Neue Runde“-Button im Kopfbereich mit Bestätigungsdialog.
- **Antwort des Nutzers:** Empfehlung übernommen.

### Q13 — „Tres!"-Ruf-Fenster?

- **Empfehlung:** Option A — Plan-Regel bleibt (Ruf aktiv bis zum Zugbeginn des nächsten Spielers), aber wenn die menschliche Spielerin gerade ihre vorletzte Karte gelegt hat, startet der nächste Spieler erst nach 2,5 s; der Button pulsiert auffällig. Reine UI-Timing-Logik, keine Änderung der Spiellogik.
- **Antwort des Nutzers:** Empfehlung übernommen.

## Beschlüsse

1. **Layout:** Gegner oben, Stapel/Farbe in der Mitte, eigene Hand und Aktionsbereich unten; Fächer-Hand, mobil scrollbar.
2. **Abbruch:** „Neue Runde“ im Kopfbereich mit Bestätigungsdialog; keine Persistenz.
3. **„Tres!“-Fenster:** Regel wie im Plan; 2,5 s Sonderverzögerung des nächsten Spielers nach dem Legen der vorletzten Karte der menschlichen Spielerin, pulsierender Button. Die Spiellogik bleibt davon unberührt.

## Frontier / Nächste Runde

**Leer.** Alle Entscheidungen, die der Nutzer treffen muss, sind geklärt. Die Details, die noch offen
bleiben, sind reine Umsetzungsentscheidungen (konkrete Farbwerte, Schrift, Bot-Namen, interne
Teststruktur) und werden nach CLAUDE.md während `/implement-spec` autonom getroffen — bei größeren
Architektur-Entscheidungen als ADR dokumentiert.

## Zusammenfassung des gemeinsamen Verständnisses

- **Projekt:** tres gemäß `projektbeschreibung/tres-plan.md`, Umfang **Epic 1 + 2** (Epic 3 später via `/plan-custom-epic`).
- **Stack:** Vite + TypeScript + Vitest; Spiellogik als reine, DOM-freie State-Machine.
- **Zeit:** 2–3 h; Stretch (Tooltips, Sound) nur bei Restzeit.
- **UI:** Dunkler Tisch, geometrische Karten mit Farbsymbolen, Kurzregel-Overlay, Setup-Screen (1–3 Bots, Default 2), Gewinn-Screen, Abbruch mit Bestätigung, responsive.
- **Spielgefühl:** Mensch beginnt, Bot-Züge mit ~800 ms Verzögerung, „Tres!“-Ruf mit fairer 2,5-s-Wartezeit.
- **Tests:** Vitest für Matching, Sonderkarten, Stapeln, Ruf-Strafe, Nachmischen, Rundenende.

## Änderungsprotokoll

| Spec | Inhalt | Status |
| --- | --- | --- |
| spec1.md | Projektwahl tres, nur Epic 1 + 2, Stack Vite + TS + Vitest, Zeitbudget 2–3 h | Antworten eingearbeitet |
| spec2.md | Design, Regeln-Anzeige, Setup-Flow, Bot-Tempo, Stretch, Startspieler:in | Antworten eingearbeitet |
| spec3.md | Layout, Abbruch, „Tres!“-Fenster; Frontier leer | Antworten eingearbeitet |
