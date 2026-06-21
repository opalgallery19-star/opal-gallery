'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/analytics'
import { supabase } from '@/lib/supabase'

const VISIT_KEY = 'opal_visit_tracked'

export function PageTracker() {
  const pathname = usePathname()

  useEffect(() => {
    // ✅ لو الصفحة اتسجلت في هذه الجلسة، متسجلش تاني
    const visited = sessionStorage.getItem(VISIT_KEY)
    if (visited) return

    const track = async () => {
      // ✅ لو في يوزر مسجل دخول، انتظر ثانية عشان AuthSync يخلص
      // وبكده مش هيتسجل مرتين (مرة قبل الـ auth ومرة بعده)
      const { data: { user } } = await supabase.auth.getUser()
      if (user?.email === 'zeyadekramy4@gmail.com') return

      sessionStorage.setItem(VISIT_KEY, '1')
      trackPageView(pathname, user?.user_metadata?.full_name ?? user?.email ?? null)
    }

    track()
  }, [pathname]) // ✅ pathname عشان لو دخل صفحة جديدة يتحسب

  return null
}
