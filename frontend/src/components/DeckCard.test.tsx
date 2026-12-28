import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import type { Deck } from '../api/decks'
import DeckCard from './DeckCard'

const renderDeck = (counts: Partial<Deck>) =>
  render(<MemoryRouter><DeckCard deck={{ id: 1, name: 'Capitals', ...counts }} /></MemoryRouter>)

it('splits a deck into due, new and resting cards', () => {
  renderDeck({ due_cards: 3, new_cards: 1, total_cards: 6 })
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['3 due', '1 new', '2 resting'])
})

it('says so when a deck has no cards', () => {
  renderDeck({ due_cards: 0, new_cards: 0, total_cards: 0 })
  expect(screen.getByText('No cards yet')).toBeInTheDocument()
})

it('still shows the due count when the server sends no other counts', () => {
  renderDeck({ due_cards: 2 })
  expect(screen.getByText('2 due')).toBeInTheDocument()
})
