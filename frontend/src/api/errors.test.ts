import { AxiosError, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { errorMessage } from './errors'

const errorWith = (data: unknown) =>
  new AxiosError('failed', 'ERR', undefined, undefined, { status: 422, data } as AxiosResponse)

describe('errorMessage', () => {
  it('shows a text detail as it is', () => {
    expect(errorMessage(errorWith({ detail: 'Deck not found.' }), 'Fallback')).toBe('Deck not found.')
  })

  it('turns a validation error list into text', () => {
    const detail = [{ msg: 'Value error, must not be blank' }, { msg: 'Too long' }]
    expect(errorMessage(errorWith({ detail }), 'Fallback')).toBe('must not be blank. Too long')
  })

  it.each([undefined, '<html>', { detail: null }, { detail: {} }, { detail: [] }, { detail: [null] }])(
    'falls back when the response has no usable detail: %j',
    (data) => expect(errorMessage(errorWith(data), 'Fallback')).toBe('Fallback'),
  )

  it('falls back for errors that did not come from the API', () => {
    expect(errorMessage(new Error('internal'), 'Fallback')).toBe('Fallback')
  })
})
