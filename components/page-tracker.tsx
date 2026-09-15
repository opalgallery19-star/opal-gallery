'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/analytics'
import { notifyAdminOfVisit } from '@/lib/push-notifications'
import { supabase } from '@/lib/supabase'

const VISITED_KEY = 'opal_visited_pages'
// ✅ نتأكد إن إشعار "زائر جديد" يتبعت مرة واحدة بس لكل جلسة زيارة،
// مش مع كل صفحة يفتحها الزائر جوه نفس الزيارة
const ADMIN_NOTIFIED_KEY = 'opal_admin_notified_session'

export function PageTracker() {
  const pathname = usePathname()
  const tracking = useRef(false)

  useEffect(() => {
    if (tracking.current) return

    const track = async () => {
      tracking.current = true

      try {
        // ✅ استثناء الأدمن
        const { data: { user } } = await supabase.auth.getUser()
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

        // ✅ إشعار الأدمن بزائر جديد — مرة واحدة بس لكل جلسة (أول صفحة
        // يدخلها الزائر في الزيارة دي)
        if (!sessionStorage.getItem(ADMIN_NOTIFIED_KEY)) {
          sessionStorage.setItem(ADMIN_NOTIFIED_KEY, '1')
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
