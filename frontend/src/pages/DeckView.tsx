import { startTransition, useEffect, useState, ViewTransition } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '../api/errors'
import BackLink from '../components/BackLink'
import CardItem from '../components/CardItem'
import { assignTag, createTag, deleteCard, getCards, type Card } from '../api/cards'
import { searchTags } from '../api/search'
import { countsOf, getDeck, type Deck } from '../api/decks'
import ScaleBar from '../components/ScaleBar'

export default function DeckView() {
  const { id } = useParams()
  const deckId = Number(id)
  const navigate = useNavigate()
  const [deck, setDeck] = useState<Deck | null>(null)
  const [cards, setCards] = useState<Card[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    if (!Number.isInteger(deckId)) return
    setLoading(true)
    try {
      const [deckData, cardsData] = await Promise.all([
        getDeck(deckId),
        getCards(deckId),
      ])
      setDeck(deckData)
      setCards(cardsData)
    } catch {
      setError('Could not load this deck.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [deckId])

  const remove = async (card: Card) => {
    if (!window.confirm('Delete this card?')) return
    try {
      await deleteCard(card.id)
      startTransition(() => setCards((items) => items.filter((item) => item.id !== card.id)))
      // Refreshes the counts. The card is already gone, so a failure here is not worth an error.
      getDeck(deckId).then(setDeck).catch(() => undefined)
    } catch {
      setError('Could not delete card.')
    }
  }

  const addTag = async (card: Card) => {
    const name = window.prompt('Tag name')?.trim();
    if (!name) return

    try {
      const matches = await searchTags(name)
      const tag =
        matches.find((item) => item.name.toLowerCase() === name.toLowerCase()) ??
        (await createTag(name))
      await assignTag(card.id, tag.id);
      await load()
    } catch (err) {
      setError(errorMessage(err, 'Could not assign tag.'))
    }
  }

  if (!Number.isInteger(deckId)) {
    return <main className="page-container">Invalid deck.</main>
  }

  if (loading && !deck) {
    return (
      <main className="page-container">
        <BackLink to="/">All decks</BackLink>
        <p className="loading mt-8">Loading deck…</p>
      </main>
    )
  }

  const counts = deck && countsOf(deck)

  return (
    <main className="page-container">
      <BackLink to="/">All decks</BackLink>
      <div className="arrive mb-8 mt-4 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="min-w-0">
          <h1 className="[overflow-wrap:anywhere]">{deck?.name ?? 'Deck'}</h1>
          {deck?.description && <p className="mt-1 text-sm text-ink-soft">{deck.description}</p>}
          {counts && <div className="mt-6 max-w-sm md:w-96"><ScaleBar {...counts} /></div>}
        </div>
        <div className="flex gap-2">
          <Link className="button-primary" to={`/study/${deckId}`}>Study</Link>
          <Link className="button-secondary" to={`/practice/${deckId}`}>Practice</Link>
          <Link className="button-secondary" to={`/deck/${deckId}/edit`}>Add card</Link>
        </div>
      </div>

      {error && <p className="alert mb-6">{error}</p>}
      {cards.length ? (
        <section className="arrive rounded-xl border bg-white">
          <div className="hidden gap-x-8 border-b px-6 py-2 text-xs text-ink-muted md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem]">
            <span>Front</span><span>Back</span>
          </div>
          <div className="stagger divide-y">
            {cards.map((card) => (
              <ViewTransition key={card.id} default="none" exit="row-out" update="row">
                <CardItem
                  card={card}
                  onEdit={(item) =>
                    navigate(`/deck/${deckId}/edit?card=${item.id}`, {
                      state: { card: item },
                    })
                  }
                  onDelete={remove}
                  onAssignTag={addTag}
                />
              </ViewTransition>
            ))}
          </div>
        </section>
      ) : (
        <section className="panel arrive">
          <h2>This deck is empty</h2>
          <p className="mt-1 text-sm text-ink-soft">Add a card to start studying</p>
        </section>
      )}
    </main>
  )
}
