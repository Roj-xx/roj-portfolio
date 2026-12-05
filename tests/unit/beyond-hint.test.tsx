import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import BeyondHint from '../../src/flight/BeyondHint'
import { LAST } from '../../src/flight/scrollDriver'
import { STOPS } from '../../src/flight/route'
import { resetFlightUI, setUI } from '../../src/flight/store'

beforeEach(() => { sessionStorage.clear(); resetFlightUI(); vi.useFakeTimers() })
afterEach(() => { cleanup(); vi.useRealTimers() })

it('LAST mirrors the route', () => expect(LAST).toBe(STOPS.length - 1))

it('first visit: absent before 4 s at Contact, then fades in; not shown elsewhere', () => {
  render(<BeyondHint />)
  act(() => setUI({ stop: LAST }))
  expect(screen.queryByRole('button')).toBeNull()
  act(() => { vi.advanceTimersByTime(4100) })
  const b = screen.getByRole('button', { name: /more of me/ })
  expect(b).not.toHaveClass('still')
  act(() => setUI({ stop: 2 }))
  expect(screen.queryByRole('button')).toBeNull()
})

it('later visits: the button is there at once, without the fade, so keyboard users always have the opener', () => {
  render(<BeyondHint />)
  act(() => setUI({ stop: LAST }))
  act(() => { vi.advanceTimersByTime(4100) }) // first visit shows it, leave, come back
  act(() => setUI({ stop: 3 }))
  act(() => setUI({ stop: LAST }))
  expect(screen.getByRole('button', { name: /more of me/ })).toHaveClass('still')
})
