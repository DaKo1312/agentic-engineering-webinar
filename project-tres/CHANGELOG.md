# Changelog — tres

## [2026-12-12]

- Grilling abgeschlossen: Specs 1–3 mit allen Design- und Umfangsentscheidungen angelegt
- Umfang festgelegt: Epic 1 + 2 (Epic 3 folgt separat)
- **Epic 1:** Spielkern umgesetzt — Kartenverteilung, Zug- und Farblogik, alle Sonderkarten, Strafenstapeln, Ziehen und Nachmischen
- Erster spielbarer Tisch mit eigener Hand, Gegnerkarten, Ablage, Nachziehstapel und aktueller Farbe
- Gegner sitzen je nach Anzahl um die eigene Hand herum: 1 gegenüber, 2 links/rechts, 3 links/gegenüber/rechts
- Rundenende mit Gewinnanzeige und „Neue Runde“
- Platzhalter-Bots halten den Tisch spielbar; echte Bots und „Tres!“-Ruf folgen in Epic 2
- Spieltisch vergrößert; das Mittelfeld bleibt stabil, unspielbare Karten sind farblich abgeschwächt (voll deckend), spielbare in voller Farbe
- Startbildschirm mit eigenem Namen und Auswahl von 1–3 Bots; nach einer Runde „Neue Runde“ oder „Setup ändern“
- Bot-Gegner heißen wie echte Personen, die Namen werden jede Runde neu zufällig vergeben
- Die Auswahl der Gegneranzahl springt nicht mehr
- „Neustart“ im Kopfbereich startet die Partie jederzeit nach einer Bestätigung neu
- Spieltisch, Karten, Gegner, Dialoge und Setup um etwa 25 % vergrößert (Desktop); Mobile bleibt kompakt
- Neues Design: leuchtender Spieltisch in der aktuellen Farbe, eigenes Kartendesign mit Raute, gefächerte Hand mit 3D-Neigung, fliegende Karten beim Geben, Legen und Ziehen, Richtungsring und Konfetti beim Sieg
- Handy-Ansicht: die Hand passt vollständig auf den Bildschirm und rückt mit wachsender Kartenzahl enger zusammen
- Feinschliff: Farbkreis auf Höhe der Stapel, Buttons unter dem Richtungsring, seitliche Gegner mittig
- Zwei Schwierigkeitsmodi: „Leicht“ (Bots spielen locker) und „Schwer“ (Bots setzen Sonderkarten gezielt ein)
- **Epic 2:** „Tres!“-Ruf nach der vorletzten Karte — wird er verpasst, gibt es 2 Strafkarten; der Button pulsiert und das Spiel wartet 2,5 s, Bots rufen automatisch
- Barrierefreiheit: Tastaturfokus bleibt beim Neuzeichnen erhalten, Dialoge erhalten den Fokus und sperren den Hintergrund, Escape schließt den Neustart-Dialog
- Kartendesign an UNO angelehnt (farbige Kartenfläche, weißes Oval) — Werte stehen nicht mehr dreifach auf der Karte, Form-Symbole entfallen
- Wild- und +4-Karte zeigen den vierteiligen Farbkreis als Zeichen für die freie Farbwahl
- Feste Breite für die Farbanzeige, damit die Farbwahl das Mittelfeld nicht mehr verschiebt
