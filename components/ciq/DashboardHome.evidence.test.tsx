import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DashboardHome } from './DashboardHome'
const load = vi.hoisted(() => vi.fn())
vi.mock('@/lib/authed-fetch', () => ({ authedFetch: load }))
vi.mock('./rewards/useRewardActions', () => ({
  useRewardActions: () => ({ rows: [], ready: true, error: '', load: vi.fn() }),
}))
beforeEach(() => {
  load.mockReset()
})
const props = { onAddCard: vi.fn(), cards: [{ id: 'one', bank: 'HDFC', card_name: 'Infinia', points_balance: 11400, source: 'statement' as const, self_entered: false }] }
it('keeps statement provenance while readiness is loading', async () => {
  load.mockImplementation(() => new Promise(() => {}))
  render(<DashboardHome {...props} />)
  expect(screen.getByText(/100% verified/)).toBeInTheDocument()
  expect(screen.getByText(/Loading redemption readiness/)).toBeInTheDocument()
  expect(screen.getByText('Explore your redemption options')).toBeInTheDocument()
  await waitFor(() => expect(load).toHaveBeenCalledWith('/api/cockpit/summary', { signal: expect.any(AbortSignal) }))
})
it('keeps provenance and explicitly reports failed readiness', async () => {
  load.mockResolvedValue(new Response('{}', { status: 500 }))
  render(<DashboardHome {...props} />)
  await waitFor(() => expect(screen.getByText(/We could not load redemption readiness/)).toBeInTheDocument())
  expect(screen.getByText(/100% verified/)).toBeInTheDocument()
  expect(screen.queryByText(/0\.25|1\.80/)).not.toBeInTheDocument()
  expect(screen.queryByText(/No partners are mapped/)).not.toBeInTheDocument()
  expect(screen.getByText(/Your saved card identity is unchanged/)).toBeInTheDocument()
  expect(load.mock.calls.every(([url]) => ['/api/cockpit/summary', '/api/feed'].includes(url))).toBe(true)
})
it('shows missing balances as unknown, not self-entered or verified zero', async () => {
  const response = (new Response(JSON.stringify({ availability: 'partial', cards: [{ id: 'one', bank: 'HDFC', cardName: 'Infinia', last4: null, points: null, verified: false, selfEntered: false, partners: [], catalogueId: null }], summary: { total: 0, verified: 0, selfEntered: 0, verifiedPercent: 0, cardCount: 1, transferPathCount: 0 } })))
  load.mockImplementation((url: string) => Promise.resolve(url === "/api/feed" ? new Response('{"items":[]}') : response.clone()))
  render(<DashboardHome {...props} />)
  await waitFor(() => expect(screen.getByText(/Partial wallet/)).toBeInTheDocument())
  expect(screen.getByText('Unknown')).toBeInTheDocument()
  expect(screen.getByText('Balance unknown')).toBeInTheDocument()
})

it('opens the add-card flow from the empty wallet using a native button', () => {
  load.mockImplementation(() => new Promise(() => {}))
  const add = vi.fn()
  render(<DashboardHome {...props} cards={[]} onAddCard={add} />)
  const slot = screen.getByRole('button', { name: 'Add a card' })
  slot.focus()
  expect(slot).toHaveFocus()
  fireEvent.click(slot)
  expect(add).toHaveBeenCalledTimes(1)
})

it('hides every card balance and restores it without changing its provenance', () => {
  load.mockImplementation(() => new Promise(() => {}))
  render(<DashboardHome {...props} />)
  const toggle = screen.getByRole('button', { name: 'Hide balances' })
  expect(screen.getByText('11,400')).toBeInTheDocument()
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByText('11,400')).not.toBeInTheDocument()
  expect(screen.getByText('Verified')).toBeInTheDocument()
  fireEvent.click(toggle)
  expect(screen.getByText('11,400')).toBeInTheDocument()
})
