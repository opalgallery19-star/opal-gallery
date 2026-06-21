'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/analytics'
import { supabase } from '@/lib/supabase'

const VISITED_KEY = 'opal_visited_pages'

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
      } finally {
        tracking.current = false
      }
    }

    track()
  }, [pathname])

  return null
}
