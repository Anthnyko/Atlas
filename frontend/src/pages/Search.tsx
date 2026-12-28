import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { searchCards, searchDecks, searchTags } from '../api/search'
import type { Card, Tag } from '../api/cards'
import type { Deck } from '../api/decks'

export default function Search() {
  const [query, setQuery] = useState('')
  const [cards, setCards] = useState<Card[]>([])
  const [decks, setDecks] = useState<Deck[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    setLoading(true)
    setError('')
    try {
      const [cardResults, deckResults, tagResults] = await Promise.all(
        [
          searchCards(value),
          searchDecks(value),
          searchTags(value),
        ],
      )
      setCards(cardResults)
      setDecks(deckResults)
      setTags(tagResults)
      setSearched(true)
    } catch {
      setError('Search could not be completed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page-container max-w-3xl">
      <h1>Search</h1>
      <form className="mt-6 flex gap-2" onSubmit={submit}>
        <input
          className="field"
          placeholder="Cards, decks and tags"
          aria-label="Search cards, decks and tags"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="button-primary" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && <p className="alert mt-6">{error}</p>}
      {searched && (
        <div className="arrive mt-8 space-y-8">
          <ResultGroup title="Decks" empty="No matching decks">
            {decks.length > 0 && (
              <div className="rows stagger overflow-hidden">
                {decks.map((deck) => (
                  <ResultLink key={deck.id} to={`/deck/${deck.id}`} title={deck.name} detail={deck.description} />
                ))}
              </div>
            )}
          </ResultGroup>
          <ResultGroup title="Cards" empty="No matching cards">
            {cards.length > 0 && (
              <div className="rows stagger overflow-hidden">
                {cards.map((card) => (
                  <ResultLink key={card.id} to={`/deck/${card.deck_id}`} title={card.front} detail={card.back} />
                ))}
              </div>
            )}
          </ResultGroup>
          <ResultGroup title="Tags" empty="No matching tags">
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.map((tag) => <span key={tag.id} className="tag">{tag.name}</span>)}
              </div>
            )}
          </ResultGroup>
        </div>
      )}
    </main>
  )
}

function ResultLink({ to, title, detail }: { to: string; title: string; detail?: string | null }) {
  return (
    <Link
      to={to}
      className="block px-4 py-3 text-sm transition-colors duration-150 hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sea sm:px-6"
    >
      <p className="font-medium [overflow-wrap:anywhere]">{title}</p>
      {detail && <p className="text-ink-soft [overflow-wrap:anywhere]">{detail}</p>}
    </Link>
  )
}

function ResultGroup({ title, empty, children }: { title: string; empty: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3">{title}</h2>
      {children || <p className="text-sm text-ink-muted">{empty}</p>}
    </section>
  )
}
