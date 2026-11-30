import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { useCompare } from '@/lib/store'
import { CompareClient } from './CompareClient'

vi.mock('@/components/design/Footer', () => ({ DesignFooter: () => null }))

const cards = [
  { id: 'old-id', slug: 'icici-amazon-pay', name: 'Amazon Pay ICICI', bank: 'ICICI' as const, annual_fee_inr: 0, joining_fee_inr: 0, forex_markup_percent: 0, base_reward_rate: 0 },
  { id: 'sbi-cashback', slug: 'sbi-cashback', name: 'Cashback SBI Card', bank: 'SBI' as const, annual_fee_inr: 999, joining_fee_inr: 999, base_reward_rate: 1 },
]

beforeEach(() => {
  useCompare.setState({ cards: [] })
  window.history.replaceState(null, '', '/compare')
})

it('loads a card saved by another page and writes exact selections to the URL and the store', () => {
  useCompare.setState({ cards: ['old-id'] })
  render(<CompareClient cards={cards} />)
  expect(screen.getByRole('columnheader', { name: 'Amazon Pay ICICI' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Add a card' }))
  fireEvent.click(screen.getByRole('button', { name: 'Cashback SBI Card' }))
  expect(useCompare.getState().cards).toEqual(['icici-amazon-pay', 'sbi-cashback'])
  expect(new URLSearchParams(window.location.search).get('cards')).toBe('icici-amazon-pay,sbi-cashback')
})

it('opens shared aliases and distinguishes a zero markup from an unknown one', () => {
  render(<CompareClient cards={cards} requested="amazon-pay-icici,sbi-cashback" />)
  const row = screen.getByRole('row', { name: /forex markup/i })
  expect(within(row).getByText('0%')).toBeInTheDocument()
  expect(within(row).getByText('Unknown')).toBeInTheDocument()
})
