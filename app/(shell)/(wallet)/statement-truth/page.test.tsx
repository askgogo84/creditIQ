import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import StatementTruthPage from './page'

const call = vi.hoisted(() => vi.fn())
vi.mock('@/lib/authed-fetch', () => ({ authedFetch: call }))
beforeEach(() => { call.mockReset() })

it('sends multipart input, stays busy, and renders extracted zeros distinctly from missing balances', async () => {
  let respond!: (response: Response) => void
  call.mockImplementation(() => new Promise(resolve => { respond = resolve }))
  render(<StatementTruthPage />)
  const file = new File(['%PDF-1.4'], 'synthetic.pdf', { type: 'application/pdf' })
  fireEvent.change(screen.getByLabelText('Credit card statement PDF'), { target: { files: [file] } })
  fireEvent.click(screen.getByRole('button', { name: 'Analyse my statement' }))
  expect(screen.getByRole('button', { name: 'Analysing…' })).toBeDisabled()
  await waitFor(() => expect(call).toHaveBeenCalledTimes(1))
  const [url, init] = call.mock.calls[0]
  expect(url).toBe('/api/statement-truth')
  expect(init.body.get('statement').name).toBe('synthetic.pdf')
  respond(new Response(JSON.stringify({ success: true, data: { card_type: 'Test card', points: { points_earned_this_cycle: 0 } } })))
  expect(await screen.findByRole('heading', { name: 'Test card' })).toBeInTheDocument()
  expect(screen.getByText('0')).toBeInTheDocument()
  expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0)
})

it('shows the entitlement error and leaves a retry path and the local sample', async () => {
  call.mockResolvedValue(new Response('{}', { status: 402 }))
  render(<StatementTruthPage />)
  fireEvent.change(screen.getByLabelText('Credit card statement PDF'), {
    target: { files: [new File(['%PDF-1.4'], 'synthetic.pdf', { type: 'application/pdf' })] },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Analyse my statement' }))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('CreditIQ Pro'))
  expect(screen.getByRole('button', { name: 'Analyse my statement' })).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'View sample report' }))
  expect(screen.getByText(/synthetic data/)).toBeInTheDocument()
  expect(call).toHaveBeenCalledTimes(1)
})
