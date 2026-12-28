import { beforeEach, expect, it, vi } from 'vitest'
import { dropCard } from './dropCard'

const setup = (reducedMotion: boolean) => {
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  document.body.innerHTML = '<div><section>The Danube <button>Good</button></section></div>'
  const fall = {} as Animation
  const animate = vi.fn(() => fall)
  Element.prototype.animate = animate as never
  dropCard(document.querySelector('section'))
  return { fall, animate, cards: () => document.querySelectorAll('section') }
}

beforeEach(() => vi.unstubAllGlobals())

it('drops a copy nobody can click, then removes it', () => {
  const { fall, cards } = setup(false)
  expect(cards()).toHaveLength(2)
  expect(cards()[0].inert).toBeFalsy()
  expect(cards()[1].inert).toBe(true)

  fall.onfinish?.({} as AnimationPlaybackEvent)
  expect(cards()).toHaveLength(1)
})

it('does nothing for people who ask for less motion', () => {
  const { animate, cards } = setup(true)
  expect(animate).not.toHaveBeenCalled()
  expect(cards()).toHaveLength(1)
})
