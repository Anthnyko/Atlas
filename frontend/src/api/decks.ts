import api from './axios'

export interface Deck { id: number; name: string; description?: string | null; due_cards?: number; new_cards?: number | null; total_cards?: number | null }
export interface DeckCounts { due: number; fresh: number; resting: number }
export interface DeckInput { name: string; description?: string }

export const getDecks = async () => (await api.get<Deck[]>('/decks/')).data
export const getDeck = async (id: number) => (await api.get<Deck>(`/decks/${id}`)).data
export const createDeck = async (deck: DeckInput) => (await api.post<Deck>('/decks/', deck)).data
export const deleteDeck = async (id: number) => api.delete(`/decks/${id}`)

/** Null when the server did not send every count, for example from an older version. */
export function countsOf({ due_cards: due, new_cards: fresh, total_cards: total }: Deck): DeckCounts | null {
  if (due == null || fresh == null || total == null) return null
  return { due, fresh, resting: total - due - fresh }
}
