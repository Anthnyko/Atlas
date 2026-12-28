import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage } from '../api/errors'
import IndexCard from '../components/IndexCard'
import ScaleBar from '../components/ScaleBar'
import {
  getNextCard,
  getProgress,
  startSession,
  submitAnswer,
  type Progress,
  type StudyCard,
  type StudyQuality,
} from '../api/study'

const GRADES: { label: string; quality: StudyQuality }[] = [
  { label: 'Again', quality: 1 },
  { label: 'Hard', quality: 3 },
  { label: 'Good', quality: 4 },
  { label: 'Easy', quality: 5 },
]

export default function StudySession() {
  const { id } = useParams()
  const deckId = Number(id)
  const [card, setCard] = useState<StudyCard | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [complete, setComplete] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const next = useCallback(async () => {
    const response = await getNextCard(deckId)
    const result =
      response.card ??
      (response.card_id
        ? {
            card_id: response.card_id,
            front: response.front ?? '',
            back: response.back ?? '',
          }
        : null)
    setCard(result)
    setComplete(!result)
    setRevealed(false)
  }, [deckId])

  const setup = useCallback(async () => {
    setLoading(true)
    try {
      await startSession(deckId)
      await Promise.all([next(), getProgress(deckId).then(setProgress)])
    } catch (err) {
      setError(errorMessage(err, 'Could not start study session.'))
    } finally {
      setLoading(false)
    }
  }, [deckId, next])

  useEffect(() => {
    if (Number.isInteger(deckId)) void setup()
  }, [deckId, setup])

  const answer = async (quality: StudyQuality) => {
    if (!card) return
    setLoading(true)
    try {
      await submitAnswer(card.card_id, quality)
      await Promise.all([next(), getProgress(deckId).then(setProgress)])
    } catch {
      setError('Could not record your answer.')
    } finally {
      setLoading(false)
    }
  }

  if (!Number.isInteger(deckId)) {
    return <main className="page-container">Invalid deck.</main>
  }
  return (
    <main className="page-container max-w-3xl">
      <Link to={`/deck/${deckId}`} className="link">← Back to deck</Link>
      <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h1>Study session</h1>
        {progress && (
          <div className="sm:w-64">
            <ScaleBar due={progress.due_cards} fresh={progress.new_cards} resting={progress.completed_cards} />
          </div>
        )}
      </div>

      {error && <p className="alert mt-6">{error}</p>}
      <div className="mt-8">
        {loading && !card && !complete ? (
          <p className="text-sm text-ink-muted">Loading next card…</p>
        ) : complete ? (
          <section className="panel">
            <h2>Session complete</h2>
            <p className="mt-1 text-sm text-ink-soft">No cards in this deck are waiting right now</p>
            <Link className="button-primary mt-6" to={`/deck/${deckId}`}>Back to deck</Link>
          </section>
        ) : card ? (
          <IndexCard
            key={card.card_id}
            front={card.front}
            back={card.back}
            revealed={revealed}
            waiting={progress ? progress.due_cards + progress.new_cards - 1 : 0}
          >
            {revealed ? (
              <>
                <p className="text-sm text-ink-soft">How well did you remember it?</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {GRADES.map(({ label, quality }) => (
                    <button
                      key={label}
                      className="button-secondary h-11 px-2"
                      onClick={() => void answer(quality)}
                      disabled={loading}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button className="button-primary h-11 w-full" onClick={() => setRevealed(true)}>
                Reveal answer
              </button>
            )}
          </IndexCard>
        ) : null}
      </div>
    </main>
  )
}
