import type { Card } from '../api/cards'

export default function CardItem({ card, onEdit, onDelete, onAssignTag }: { card: Card; onEdit: (card: Card) => void; onDelete: (card: Card) => void; onAssignTag: (card: Card) => void }) {
  return <article className="grid items-start gap-x-8 gap-y-1 p-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem] md:py-3">
    <p className="min-w-0 whitespace-pre-wrap text-sm font-medium leading-5 [overflow-wrap:anywhere] md:py-2">{card.front}</p>
    <p className="min-w-0 whitespace-pre-wrap text-sm leading-5 text-ink-soft [overflow-wrap:anywhere] md:py-2">{card.back}</p>
    {!!card.tags?.length && <div className="mt-1 flex flex-wrap gap-1 md:col-start-1 md:mb-2 md:mt-0">{card.tags.map((tag) => <span key={tag.id} className="tag">{tag.name}</span>)}</div>}
    <div className="-ml-2 mt-1 flex md:col-start-3 md:row-start-1 md:ml-0 md:mt-0 md:justify-end">
      <button className="button-quiet" onClick={() => onAssignTag(card)}>Add tag</button>
      <button className="button-quiet" onClick={() => onEdit(card)}>Edit</button>
      <button className="button-quiet-danger" onClick={() => onDelete(card)}>Delete</button>
    </div>
  </article>
}
