import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { errorMessage } from '../api/errors'
import BackLink from '../components/BackLink'
import { assignTag, createCard, createTag, getCards, removeTag, updateCard, type Card, type Tag } from '../api/cards'
import { searchTags } from '../api/search'

export default function CardEditor() {
  const { id } = useParams()
  const deckId = Number(id)
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const requestedCardId = Number(params.get('card'))
  const initial = (location.state as { card?: Card } | null)?.card
  const [card, setCard] = useState<Card | null>(initial ?? null)
  const [front, setFront] = useState(initial?.front ?? '')
  const [back, setBack] = useState(initial?.back ?? '')
  const [tags, setTags] = useState<Tag[]>(initial?.tags ?? [])
  const [tagName, setTagName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!requestedCardId || initial || !Number.isInteger(deckId)) return

    getCards(deckId)
      .then((cards) => {
        const found = cards.find((item) => item.id === requestedCardId)
        if (!found) {
          setError('Card not found.')
          return
        }

        setCard(found)
        setFront(found.front)
        setBack(found.back)
        setTags(found.tags ?? [])
      })
      .catch(() => setError('Could not load card.'))
  }, [deckId, initial, requestedCardId])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      const input = { deck_id: deckId, front, back }
      const saved = card
        ? await updateCard(card.id, input)
        : await createCard(input)
      setCard(saved)
      navigate(`/deck/${deckId}`, { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Could not save card.'))
    } finally {
      setSaving(false)
    }
  }

  const addTag = async () => {
    const name = tagName.trim()
    if (!name) return
    if (!card) {
      setError('Save the card before adding tags.')
      return
    }

    try {
      const matches = await searchTags(name)
      const tag =
        matches.find((item) => item.name.toLowerCase() === name.toLowerCase()) ??
        (await createTag(name))
      await assignTag(card.id, tag.id)
      setTags((items) =>
        items.some((item) => item.id === tag.id) ? items : [...items, tag],
      )
      setTagName('')
    } catch (err) {
      setError(errorMessage(err, 'Could not add tag.'))
    }
  }

  const deleteTag = async (tag: Tag) => {
    if (!card) return

    try {
      await removeTag(card.id, tag.id)
      setTags((items) => items.filter((item) => item.id !== tag.id))
    } catch {
      setError('Could not remove tag.')
    }
  }

  if (!Number.isInteger(deckId)) return <main className="page-container">Invalid deck.</main>
  return (
    <main className="page-container max-w-3xl">
      <BackLink to={`/deck/${deckId}`}>Back to deck</BackLink>
      <h1 className="mt-4">{card ? 'Edit card' : 'New card'}</h1>
      <form className="panel mt-6 space-y-6" onSubmit={save}>
        {error && <p className="alert">{error}</p>}
        <label className="label">
          <span>Front</span>
          <textarea
            className="field min-h-28"
            value={front}
            onChange={(e) => setFront(e.target.value)}
            required
          />
        </label>
        <label className="label">
          <span>Back</span>
          <textarea
            className="field min-h-28"
            value={back}
            onChange={(e) => setBack(e.target.value)}
            required
          />
        </label>
        <div>
          <p className="text-sm font-medium">Tags</p>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {tags.map((tag) => (
                <button
                  type="button"
                  key={tag.id}
                  onClick={() => deleteTag(tag)}
                  className="tag arrive py-1 transition-colors duration-150 hover:bg-danger-wash hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-sea"
                  title="Remove tag"
                >
                  {tag.name} ×
                </button>
              ))}
            </div>
          )}
          {card ? (
            <div className="mt-2 flex gap-2">
              <input
                className="field"
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="New tag"
                aria-label="New tag"
              />
              <button type="button" className="button-secondary" onClick={addTag}>
                Add tag
              </button>
            </div>
          ) : (
            <p className="mt-1 text-sm text-ink-muted">Save the card first, then edit it to add tags</p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t pt-6">
          <Link className="button-secondary" to={`/deck/${deckId}`}>Cancel</Link>
          <button className="button-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save card'}
          </button>
        </div>
      </form>
    </main>
  )
}
