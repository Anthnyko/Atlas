import { startTransition, useEffect, useState, ViewTransition, type FormEvent } from 'react'
import { errorMessage } from '../api/errors'
import DeckCard from '../components/DeckCard'
import { createDeck, deleteDeck, getDecks, type Deck } from '../api/decks'

export default function Dashboard() {
  const [decks, setDecks] = useState<Deck[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      setDecks(await getDecks())
    } catch {
      setError('Could not load your decks.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const addDeck = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    setCreating(true)
    try {
      const deck = await createDeck({ name: name.trim() });
      setDecks((items) => [...items, deck])
      setName('')
    } catch (err) {
      setError(errorMessage(err, 'Could not create deck.'))
    } finally {
      setCreating(false)
    }
  }

  const removeDeck = async (deck: Deck) => {
    if (!window.confirm(`Delete “${deck.name}”? This cannot be undone.`)) return
    try {
      await deleteDeck(deck.id);
      startTransition(() => setDecks((items) => items.filter((item) => item.id !== deck.id)))
    } catch {
      setError('Could not delete deck.')
    }
  }

  const due = decks.reduce((total, deck) => total + (deck.due_cards ?? 0), 0)

  return (
    <main className="page-container">
      <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <h1>Your decks</h1>
          {/* Takes up its line while loading, so the list below doesn't jump. */}
          <div className="mt-1 min-h-5 text-sm tabular-nums text-ink-soft">
            {!loading && decks.length > 0 && (
              <p className="arrive">
                {due ? `${due} ${due === 1 ? 'card' : 'cards'} due for review` : 'No cards due for review'}
              </p>
            )}
          </div>
        </div>
        <form onSubmit={addDeck} className="flex gap-2 sm:w-80">
          <input
            className="field"
            placeholder="New deck name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="New deck name"
          />
          <button className="button-secondary" disabled={creating}>
            {creating ? 'Creating…' : 'Create deck'}
          </button>
        </form>
      </div>

      {error && <p className="alert mb-6">{error}</p>}
      {loading ? (
        <p className="loading">Loading decks…</p>
      ) : decks.length ? (
        <section className="rows stagger">
          {decks.map((deck) => (
            <ViewTransition key={deck.id} default="none" exit="row-out" update="row">
              <DeckCard deck={deck} onDelete={removeDeck} />
            </ViewTransition>
          ))}
        </section>
      ) : (
        <section className="panel arrive">
          <h2>No decks yet</h2>
          <p className="mt-1 text-sm text-ink-soft">Name your first deck above, then add cards to it</p>
        </section>
      )}
    </main>
  )
}
