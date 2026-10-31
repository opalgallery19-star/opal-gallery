'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/analytics'
import { notifyAdminOfVisit } from '@/lib/push-notifications'
import { supabase } from '@/lib/supabase'

const VISITED_KEY = 'opal_visited_pages'
// ✅ نتأكد إن إشعار "زائر جديد" يتبعت مرة واحدة بس لكل جلسة زيارة،
// مش مع كل صفحة يفتحها الزائر جوه نفس الزيارة
const ADMIN_NOTIFIED_KEY = 'opal_admin_notified_at'
// ✅ نفس المتصفح مبيبعتش إشعار تاني قبل ما يعدي 30 دقيقة (localStorage مش
// sessionStorage، فمفيش إشعار جديد لو الزائر فتح تاب جديد أو رجع بسرعة)
const NOTIFY_WINDOW_MS = 30 * 60 * 1000

export function PageTracker() {
  const pathname = usePathname()
  const tracking = useRef(false)

  useEffect(() => {
    if (tracking.current) return

    const track = async () => {
      tracking.current = true

      try {
        // ✅ استثناء الأدمن
        const { data: { session } } = await supabase.auth.getSession()
        const user = session?.user ?? null
        if (user?.email === 'zeyadekramy4@gmail.com') return

        // ✅ جيب الصفحات اللي اتزارت في الجلسة دي
        const visitedRaw = sessionStorage.getItem(VISITED_KEY)
        const visited: string[] = visitedRaw ? JSON.parse(visitedRaw) : []

        // ✅ لو الصفحة دي اتزارت قبل كده في نفس الجلسة، متسجلش
        if (visited.includes(pathname)) return

        // ✅ سجّل الصفحة وخزّن إنها اتزارت
        visited.push(pathname)
        sessionStorage.setItem(VISITED_KEY, JSON.stringify(visited))

        const userName =
          user?.user_metadata?.full_name ??
          user?.user_metadata?.name ??
          user?.email ??
          null

        trackPageView(pathname, userName)

        // ✅ إشعار الأدمن بزائر جديد — مرة واحدة بس كل 30 دقيقة لنفس المتصفح
        const lastNotified = Number(localStorage.getItem(ADMIN_NOTIFIED_KEY) || 0)
        if (Date.now() - lastNotified > NOTIFY_WINDOW_MS) {
          localStorage.setItem(ADMIN_NOTIFIED_KEY, String(Date.now()))
          notifyAdminOfVisit(userName, pathname)
        }
      } finally {
        tracking.current = false
      }
    }

    track()
  }, [pathname])

  return null
}
