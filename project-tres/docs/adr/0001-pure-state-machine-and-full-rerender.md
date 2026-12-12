# 0001 - Spiellogik als reine State-Machine, UI als Full-Re-Render

## Status

Akzeptiert

## Kontext

Epic 1 verlangt alle Regeln (Matching, Sonderkarten, Strafenstapeln, Ziehen,
Nachmischen, Rundenende) in einem 2–3-h-Rahmen — testbar mit Vitest, ohne
Framework und mit Blick auf die Option, Epic 3 später darauf aufzusetzen. Es
stand die Frage, wo die Regeln leben und wie die UI den Zustand darstellt.

Optionen:

1. Regeln direkt in Klick-Handlern und DOM-Code.
2. Objektorientierte Spielklasse mit internen Mutationen und Events.
3. Reine Funktionen über einem serialisierbaren `GameState` ("State rein,
   neuer State raus"), UI rendert den Zustand vollständig neu.

## Entscheidung

Option 3. Die Spiellogik liegt in `src/game/` ohne DOM-Abhängigkeit. Jede
Aktion (`playCard`, `drawCard`, `takePenalty`, `chooseColor`, `endTurn`,
`startNextRound`) validiert, klont den Zustand und gibt den neuen Zustand
zurück. Die UI (`src/ui/`) liest ausschließlich den Zustand, bietet nur legale
Aktionen an und ersetzt bei jeder Änderung den Inhalt von `#app`.

Für Epic 1 laufen Platzhalter-Bots mit einer bewusst einfachen Heuristik
(erste legale Karte, sonst ziehen/Strafe nehmen), damit der Tisch spielbar und
manuell prüfbar ist. Sie ersetzen in Epic 2 die echte Bot-Heuristik und den
„Tres!“-Ruf; sie sehen nur ihre eigene Hand und öffentliche Informationen.

## Konsequenzen

- Die Regeln sind ohne Browser und ohne DOM per Vitest prüfbar (33 Tests).
- Auch die UI kann keine Regel duplizieren, ohne dass es auffällt: Sie kennt
  nur `playableCards`, `canDraw` und den Zustand.
- Full-Re-Render ist hier unkritisch (kleine Kartenanzahl, seltene Aktionen)
  und hält die UI frei von inkrementeller Zustandsverwaltung.
- Die Bot-Timing-Logik lebt ausschließlich in `src/ui/app.ts`; die Spiellogik
  bleibt synchron und deterministisch testbar.
- Bei wachsender Komplexität (Epic 3) kann ein echter Server dieselben reinen
  Funktionen nutzen, weil der Zustand serialisierbar bleibt.
- Nachteil: Jede UI-Interaktion erzeugt ein vollständiges Re-Render; für
  Animationen/Übergänge ist das limitiert und wird in Epic 2 nur punktuell
  (CSS-Transitions, `prefers-reduced-motion`) gelöst.
