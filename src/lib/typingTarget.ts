/**
 * True, wenn ein Tastendruck gerade in ein Eingabefeld geht (Text, Auswahl,
 * contenteditable). Berücksichtigt Shadow DOM: Das Chat-Widget der Seite
 * (`kodini-chat.js`) liegt in einem Shadow Root, dort meldet
 * `document.activeElement` und `event.target` nur das Host-Element. Das echte
 * Ziel steht als erstes Element in `composedPath()`.
 */
export function isTypingTarget(event: Event): boolean {
  const target = (event.composedPath?.()[0] ?? event.target) as HTMLElement | null
  if (!target || typeof target.tagName !== 'string') return false
  return (
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable === true
  )
}
