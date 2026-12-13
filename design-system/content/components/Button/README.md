# Button

Der Textbutton der App nach `UiButton` des Collage Makers: 36 px hoch, 10-px-Radius, 1-px-Rahmen, Icon links mit 8 px Abstand; Hover ändert nur die Farbe.

**Wann:** jede Aktion mit Text — Aufnahme starten, Download, Verwerfen, Zurücksetzen, Kopieren/Einfügen. Nicht für Transport (Play/Pause/Stop), Tabs oder Listenauswahl; die haben eigene Komponenten.

**Varianten (Quelle `button.css`):**
- `.btn-primary`, `.btn-success` — die einzige Goldfläche pro Ansicht: `ds-accent` mit `ds-on-accent`, Gewicht 600, Hover `ds-accent-hover`. Aufnahme starten, Speichern.
- `.btn-secondary`, `.btn-outline-secondary` — Standard: `ds-surface-2` mit `ds-border-strong`, Hover `ds-surface-3`. Download, Konvertieren, Zurücksetzen, Editor-Aktionen; als `<a download>` (UiButton mit `href`) auch für Links.
- `.btn-danger`, `.btn-outline-danger` — textbasiert: `ds-danger` auf transparentem Grund, Hover `ds-surface-2`. Verwerfen, Aufnahme löschen. Nie als Vollfläche.
- `.btn-sm` — 28 px, 6-px-Radius, `button-sm` 13 px; für Aktionen in Kopfzeilen und Konvertierung.

**Zustände:** Fokus über `ds-focus-ring` (kein Outline); `disabled` nur Opazität 0.45 und `cursor: not-allowed`. Kein Lift, kein Schatten, kein Lichtstreifen.

**Hellgold (Schicht `src/styles/kodini/buttons-gold.css`, gilt für alle Varianten und auch für Transport-, Loop/Stumm-, Preset-, Rückgängig/Wiederholen- und Gehörschutz-Buttons):** Fläche `ds-btn-gold` mit Verlauf `ds-btn-gold-grad`, Rahmen `ds-btn-border`. Dark: Schrift `ds-btn-ink` (#2a1a04). Light: weiße Schrift mit 1-px-Umriss `ds-btn-ink` (2-px-`-webkit-text-stroke` hinter der Füllung per `paint-order`; SVG-Icons per `drop-shadow`). Hover `ds-btn-gold-grad-hover`; gedrückt/eingeschaltet (`:active`, `aria-pressed`, aktive Klassen) `ds-btn-gold-pressed` plus Innenlinie `ds-btn-pressed-ring`; Fokus `ds-btn-focus-ring` (Ring in `ds-text`) plus transparente Outline für den Modus „erzwungene Farben“; `disabled` Opazität 0.5 ohne Verlauf. Primär unterscheidet sich nur noch durch Gewicht 600. Diese Schicht überschreibt die Varianten-Farben oben.

**In der App:** immer über `UiButton` bzw. `UiIconButton` aus `src/components/ui` (nie `class="btn …"` direkt, ein Test prüft das). Props: `variant` (`primary` | `secondary` | `danger`), `size` (`md` | `sm`), `disabled`, `href` + `download` für Links. `UiIconButton` verlangt `label` (wird `aria-label` und `title`). Die Komponenten rendern die Klassen `.btn`, `.btn-<variant>`, `.btn-sm` aus `button.css`; die Alias-Klassen `.btn-success`, `.btn-outline-secondary`, `.btn-outline-danger` bleiben für die Vorschau und Fremd-Markup erhalten.

**Der Konsument liefert:** `<button>` oder `<a>`, Label in Satzschreibung, optional ein Icon-Element vor dem Text (`<i class="fas fa-…">`, 16 px).

**Dos/Don'ts:** Ein Primär-Button pro Panel. Icon-only-Aktionen sind Transport-/Aux-Buttons, nicht `.btn`. Keine zusätzlichen Farben; Status wird durch Text und Icon vermittelt.

Statische Vorschau (hand-written from `src/styles/components/button.css`); Font-Awesome-Icons durch Inline-SVG-Platzhalter ersetzt.
