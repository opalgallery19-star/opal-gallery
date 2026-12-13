'use client'

import { useEffect, useState } from 'react'
import { isSupabaseConfigured } from '@/lib/supabase'

const STORAGE_KEY = 'opal-gallery:preview-notice-dismissed'

/**
 * A slim banner that appears only when the Supabase credentials are missing.
 * A visitor then gets a working page that explains why it has no content,
 * instead of a blank screen or a server error.
 */
export function PreviewModeNotice() {
  // Starts visible so it is part of the server-rendered HTML too, then hides
  // itself if the visitor already dismissed it in this tab.
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (window.sessionStorage.getItem(STORAGE_KEY) === '1') setDismissed(true)
  }, [])

  if (isSupabaseConfigured || dismissed) return null

  return (
    <div
      role="status"
      className="border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100"
    >
      <span dir="rtl">
        وضع المعاينة: قاعدة البيانات غير متصلة، لذلك اللوحات والإعدادات مش هتظهر. أضف مفاتيح Supabase في ملف
        <code className="mx-1 rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-500/20">.env.local</code>
        لتشغيل الموقع ببياناته.
      </span>
      <span dir="ltr" className="mt-1 block opacity-80">
        Preview mode: no database is connected, so products and site settings are not loaded. Add your Supabase keys to
        <code className="mx-1 rounded bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-500/20">.env.local</code>
        to run the site with data.
      </span>
      <button
        type="button"
        onClick={() => {
          window.sessionStorage.setItem(STORAGE_KEY, '1')
          setDismissed(true)
        }}
        className="mt-1 text-[11px] underline underline-offset-2 opacity-70 hover:opacity-100"
      >
        إغلاق / Dismiss
      </button>
    </div>
  )
}
