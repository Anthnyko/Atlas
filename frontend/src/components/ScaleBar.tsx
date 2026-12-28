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
    <div className="flex h-2 divide-x divide-ink border border-ink" aria-hidden="true">
      {parts.filter((part) => part.count > 0).map((part) => (
        <span key={part.name} className={part.fill} style={{ flex: part.count }} />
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
