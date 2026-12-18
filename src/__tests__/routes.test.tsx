import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Suspense } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { AppShell } from '@/components/layout/AppShell'
import { Toaster } from '@/components/common/Toast'

// matchMedia / ResizeObserver are absent in jsdom; charts and layout rely on them.
beforeEach(() => {
  useAppStore.getState().resetAll()
  if (!window.matchMedia) {
    window.matchMedia = ((q: string) => ({
      matches: false, media: q, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false },
    })) as unknown as typeof window.matchMedia
  }
  if (!('ResizeObserver' in window)) {
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
  }
  vi.stubGlobal('Notification', undefined)
})

async function renderAt(path: string) {
  const [pages] = await Promise.all([
    Promise.all([
      import('@/pages/TodayPage'),
      import('@/pages/FocusPage'),
      import('@/pages/InsightsPage'),
      import('@/pages/HabitsPage'),
      import('@/pages/HabitDetailPage'),
      import('@/pages/CalendarPage'),
      import('@/pages/ProfilePage'),
      import('@/pages/SettingsPage'),
      import('@/pages/NotFoundPage'),
    ]),
  ])
  const [Today, Focus, Insights, Habits, HabitDetail, Calendar, Profile, Settings, NotFound] = pages
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Suspense fallback={<div>loading</div>}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/today" element={<Today.default />} />
            <Route path="/focus" element={<Focus.default />} />
            <Route path="/insights" element={<Insights.default />} />
            <Route path="/habits" element={<Habits.default />} />
            <Route path="/habits/:id" element={<HabitDetail.default />} />
            <Route path="/calendar" element={<Calendar.default />} />
            <Route path="/profile" element={<Profile.default />} />
            <Route path="/settings" element={<Settings.default />} />
            <Route path="*" element={<NotFound.default />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </MemoryRouter>,
  )
}

const routes: Array<[string, RegExp]> = [
  ['/today', /Activities|No activities scheduled|Good (morning|afternoon|evening)|Late session|Day review/i],
  ['/focus', /countdown|stopwatch|pomodoro/i],
  ['/insights', /Insights|No data yet/i],
  ['/habits', /Habits|No habits yet/i],
  ['/calendar', /Calendar/i],
  ['/profile', /achievements/i],
  ['/settings', /Settings/i],
]

describe('every route renders without crashing', () => {
  for (const [path, text] of routes) {
    it(`renders ${path}`, async () => {
      const { container, unmount } = await renderAt(path)
      await waitFor(() => expect(container.textContent).toMatch(text), { timeout: 4000 })
      expect(container.textContent).not.toMatch(/Something went wrong|Unhandled|undefined is not/i)
      unmount()
      cleanup()
    })
  }

  it('unknown routes show the not-found page', async () => {
    const { container, unmount } = await renderAt('/does-not-exist')
    await waitFor(() => expect(container.textContent).toMatch(/Page not found/i), { timeout: 4000 })
    unmount()
  })
})

describe('primary navigation', () => {
  it('exposes all five primary destinations plus calendar', async () => {
    const { container, unmount } = await renderAt('/today')
    await waitFor(() => expect(screen.getAllByRole('navigation', { name: 'Primary' }).length).toBeGreaterThan(0))
    const labels = ['Today', 'Focus', 'Insights', 'Calendar', 'Habits', 'Profile']
    for (const l of labels) {
      expect(container.querySelectorAll(`a[href="/${l.toLowerCase()}"]`).length).toBeGreaterThan(0)
    }
    unmount()
  })
})

describe('new-activity modal', () => {
  it('opens from the Today page and validates an empty name', async () => {
    const { unmount } = await renderAt('/today')
    const user = (await import('@testing-library/user-event')).default.setup()
    const newBtn = await screen.findByRole('button', { name: /New/i })
    await user.click(newBtn)
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()
    const create = screen.getByRole('button', { name: /Create habit/i })
    await user.click(create)
    expect(await screen.findByText(/Name is required/i)).toBeTruthy()
    unmount()
  })
})
