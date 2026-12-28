import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage } from '../api/errors'
import BackLink from '../components/BackLink'
import { dropCard } from '../components/dropCard'
import IndexCard from '../components/IndexCard'

import { getPracticeCards } from '../api/study'

interface PracticeCard {
  id: number
  front: string
  back: string
}

export default function PracticeSession() {
  const { id } = useParams()

  const deckId = Number(id)

  const [cards, setCards] = useState<PracticeCard[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  const [revealed, setRevealed] = useState(false)
  const [complete, setComplete] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const cardRef = useRef<HTMLElement>(null)

  const loadCards = useCallback(async () => {
    setLoading(true)

    try {
      const response = await getPracticeCards(deckId)

      setCards(response)

      if (response.length === 0) {
        setComplete(true)
      }
    } catch (err) {
      setError(errorMessage(err, 'Could not load cards.'))
    } finally {
      setLoading(false)
    }
  }, [deckId])

  useEffect(() => {
    if (Number.isInteger(deckId)) {
      void loadCards()
    }
  }, [deckId, loadCards])

  const nextCard = () => {
    dropCard(cardRef.current)
    setRevealed(false)

    if (currentIndex + 1 >= cards.length) {
      setComplete(true)
      return
    }

    setCurrentIndex((prev) => prev + 1)
  }

  if (!Number.isInteger(deckId)) {
    return <main className="page-container">Invalid deck.</main>
  }

  const card = cards[currentIndex]

  return (
    <main className="page-container max-w-3xl">
      <BackLink to={`/deck/${deckId}`}>Back to deck</BackLink>
      <div className="mt-4 flex items-end justify-between gap-4">
        <h1>Practice</h1>
        {!complete && cards.length > 0 && (
          <p className="pb-1 text-sm tabular-nums text-ink-soft">
            Card {currentIndex + 1} of {cards.length}
          </p>
        )}
      </div>

      {error && <p className="alert mt-6">{error}</p>}
      <div className="mt-8">
        {loading ? (
          <p className="loading">Loading cards…</p>
        ) : (
          <div className="arrive">
            {complete ? (
              <section className="panel">
                <h2>{cards.length ? 'Practice complete' : 'This deck is empty'}</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {cards.length ? 'You went through every card in this deck' : 'Add a card to start practicing'}
                </p>
                <Link className="button-primary mt-6" to={`/deck/${deckId}`}>Back to deck</Link>
              </section>
            ) : card ? (
              <IndexCard
                key={card.id}
                ref={cardRef}
                front={card.front}
                back={card.back}
                revealed={revealed}
                waiting={cards.length - currentIndex - 1}
              >
                <button
                  className="button-primary h-11 w-full"
                  onClick={revealed ? nextCard : () => setRevealed(true)}
                >
                  {revealed ? 'Next card' : 'Reveal answer'}
                </button>
              </IndexCard>
            ) : null}
          </div>
        )}
      </div>
    </main>
  )
}
