import { describe, it, expect, beforeEach } from 'vitest'
import { render, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { useAppStore } from '@/store/useAppStore'
import { makeCompletion } from '@/utils/completions'
import HabitDetailPage from '@/pages/HabitDetailPage'
import type { Activity } from '@/types'

const habit: Activity = {
  id: 'read', name: 'Read', description: '', icon: '📖', color: '#46c987', category: 'Learning',
  type: 'habit', reminderTimes: [], reminderEnabled: false, schedule: { kind: 'daily' },
  startDate: '2026-01-01', notes: '', createdAt: '', updatedAt: '',
}

beforeEach(() => useAppStore.getState().resetAll())

function mount() {
  return render(
    <MemoryRouter initialEntries={['/habits/read']}>
      <Routes><Route path="/habits/:id" element={<HabitDetailPage />} /></Routes>
    </MemoryRouter>,
  )
}

describe('habit detail page', () => {
  it('shows real stats for an existing habit', async () => {
    useAppStore.getState().addActivity(habit)
    useAppStore.getState().setCompletion(makeCompletion('read', '2026-01-09'))
    const { container, unmount } = mount()
    await waitFor(() => expect(container.textContent).toMatch(/Completion rate/))
    unmount(); cleanup()
  })

  it('does not crash when the habit is deleted while the page is open', async () => {
    useAppStore.getState().addActivity(habit)
    const { container, unmount } = mount()
    await waitFor(() => expect(container.textContent).toMatch(/Read/))
    useAppStore.getState().deleteActivity('read')
    await waitFor(() => expect(container.textContent).toMatch(/Habit not found/))
    unmount(); cleanup()
  })

  it('shows a not-found state for an unknown id', async () => {
    const { container, unmount } = mount()
    await waitFor(() => expect(container.textContent).toMatch(/Habit not found/))
    unmount(); cleanup()
  })
})
