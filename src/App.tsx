import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/common/Skeleton'
import { Toaster } from '@/components/common/Toast'

const TodayPage = lazy(() => import('@/pages/TodayPage'))
const FocusPage = lazy(() => import('@/pages/FocusPage'))
const InsightsPage = lazy(() => import('@/pages/InsightsPage'))
const HabitsPage = lazy(() => import('@/pages/HabitsPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const HabitDetailPage = lazy(() => import('@/pages/HabitDetailPage'))
const CalendarPage = lazy(() => import('@/pages/CalendarPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

function RouteFallback() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/today" replace />} />
            <Route path="/today" element={<TodayPage />} />
            <Route path="/focus" element={<FocusPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/habits" element={<HabitsPage />} />
            <Route path="/habits/:id" element={<HabitDetailPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
      <Toaster />
    </BrowserRouter>
  )
}
