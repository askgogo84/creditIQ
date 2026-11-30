'use client'

import { useCallback, useEffect, useState } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { ActionInput, RewardAction } from '@/lib/rewards-workspace'

const columns = 'id,kind,label,due_date,amount,target,notify,complete,revision'
const maxVisible = 500

function table() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  ).from('reward_actions')
}

export function useRewardActions(openOnly = false) {
  const [rows, setRows] = useState<RewardAction[] | null>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const load = useCallback(async (signal?: AbortSignal) => {
    setReady(false)
    setError('')
    try {
      const all = table().select(columns)
      const query = (openOnly ? all.eq('complete', false) : all).order('due_date').order('id').limit(maxVisible)
      const { data, error } = await (signal ? query.abortSignal(signal) : query)
      if (signal?.aborted) return
      if (error || !data) throw new Error('Tracking unavailable')
      setRows(data as RewardAction[])
      setReady(true)
    } catch {
      if (!signal?.aborted) setError('Your reminders could not be loaded. Please try again.')
    }
  }, [openOnly])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  async function create(input: ActionInput, id: string) {
    const { data, error } = await table().insert({ ...input, id }).select(columns).single()
    if (error?.code === '23505') {
      // A timed-out request can have already committed. Reload the stored row.
      const existing = await table().select(columns).eq('id', id).single()
      if (!existing.error && existing.data) {
        const row = existing.data as RewardAction
        setRows(current => [row, ...(current ?? []).filter(item => item.id !== id)])
        return
      }
    }
    if (error || !data) throw new Error('Your reminder could not be saved. Try again.')
    setRows(current => [...(current ?? []).filter(item => item.id !== id), data as RewardAction])
  }

  async function update(row: RewardAction, changes: ActionInput | { complete: boolean }) {
    const { data, error } = await table().update({ ...changes, revision: row.revision + 1 })
      .eq('id', row.id).eq('revision', row.revision).select(columns).maybeSingle()
    if (error) throw new Error('Your changes could not be saved. Try again.')
    if (!data) throw new Error('This reminder changed on another device. Reload reminders before editing it again.')
    setRows(current => current?.map(item => item.id === row.id ? data as RewardAction : item) ?? null)
  }

  async function remove(row: RewardAction) {
    const { data, error } = await table().delete().eq('id', row.id).eq('revision', row.revision).select('id').maybeSingle()
    if (error) throw new Error('Your reminder could not be deleted. Try again.')
    if (!data) throw new Error('This reminder changed on another device. Reload reminders before editing it again.')
    setRows(current => current?.filter(item => item.id !== row.id) ?? null)
  }

  return { rows, ready, error, load, create, update, remove, atLimit: (rows?.length ?? 0) >= maxVisible }
}
