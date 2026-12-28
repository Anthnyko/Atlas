import { Link } from 'react-router-dom'
import { countsOf, type Deck } from '../api/decks'
import ScaleBar from './ScaleBar'

export default function DeckCard({ deck, onDelete }: { deck: Deck; onDelete?: (deck: Deck) => void }) {
  const counts = countsOf(deck)
  return <article className="grid items-center gap-4 p-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_16rem_auto] md:gap-8">
    <div className="min-w-0">
      <h2 className="truncate">{deck.name}</h2>
      {deck.description && <p className="truncate text-sm text-ink-soft">{deck.description}</p>}
    </div>
    {counts ? <ScaleBar {...counts} /> : <p className="text-xs tabular-nums text-ink-muted">{deck.due_cards ?? 0} due</p>}
    <div className="flex items-center gap-1">
      <Link className={deck.due_cards ? 'button-primary' : 'button-secondary'} to={`/study/${deck.id}`}>Study</Link>
      <Link className="button-quiet ml-1" to={`/deck/${deck.id}`}>View</Link>
      {onDelete && <button className="button-quiet-danger ml-auto" onClick={() => onDelete(deck)}>Delete</button>}
    </div>
  </article>
}
