'use client'

import { useEffect } from 'react'
import { trackPageView } from '@/lib/analytics'

const VISIT_KEY = 'opal_visit_tracked'

export function PageTracker() {
  useEffect(() => {
    if (sessionStorage.getItem(VISIT_KEY)) return
    sessionStorage.setItem(VISIT_KEY, '1')
    trackPageView()
  }, [])

  return null
}
