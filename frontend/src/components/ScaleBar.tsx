import type { DeckCounts } from '../api/decks'

/** A map scale bar showing how much of a deck is due, new or resting. */
export default function ScaleBar({ due, fresh, resting }: DeckCounts) {
  const parts = [
    { name: 'due', count: due, fill: 'bg-sea' },
    { name: 'new', count: fresh, fill: 'bg-white' },
    { name: 'resting', count: resting, fill: 'bg-rest' },
  ]
  if (due + fresh + resting === 0) return <p className="text-xs text-ink-muted">No cards yet</p>

  return <div>
    <div className="draw flex h-2 border border-ink" aria-hidden="true">
      {/* The shadow is the dividing line. Unlike a border, it disappears when a part has no cards. */}
      {parts.map((part) => (
        <span key={part.name} className={`basis-0 shadow-[-1px_0_0_theme(colors.ink.DEFAULT)] transition-[flex-grow] duration-500 ${part.fill}`} style={{ flexGrow: part.count }} />
      ))}
    </div>
    <ul className="mt-2 flex gap-4 text-xs tabular-nums text-ink-muted">
      {parts.map((part) => (
        <li key={part.name} className="flex items-center gap-1.5">
          <span className={`h-2 w-2 border border-ink ${part.fill}`} aria-hidden="true" />
          {part.count} {part.name}
        </li>
      ))}
    </ul>
  </div>
}
