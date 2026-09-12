'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ExternalLink, X } from 'lucide-react'
import { getInAppBrowserName, isIos, openInSystemBrowser } from '@/lib/device'

const LABELS: Record<string, string> = {
  facebook: 'فيسبوك',
  instagram: 'إنستجرام',
  messenger: 'ماسنجر',
  tiktok: 'تيك توك',
  line: 'لاين',
}

export function OpenInBrowserPrompt() {
  const pathname = usePathname()
  const [appName, setAppName] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState(false)

  const isAdminRoute = pathname?.startsWith('/admin')

  useEffect(() => {
    if (isAdminRoute) return
    const detected = getInAppBrowserName()
    if (detected) setAppName(detected)
  }, [isAdminRoute])

  if (!appName || dismissed || isAdminRoute) return null

  const browserLabel = isIos() ? 'Safari' : 'Chrome'

  return (
    <div
      dir="rtl"
      className="fixed inset-x-0 top-0 z-[110] p-3 sm:p-4 sm:flex sm:justify-center animate-in slide-in-from-top-4 fade-in duration-300"
    >
      <div className="mx-auto w-full sm:max-w-md rounded-2xl border border-primary/20 bg-background shadow-2xl p-4 flex items-start gap-3">
        <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
          <ExternalLink className="h-4 w-4 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">
            بتتصفح من متصفح {LABELS[appName] || appName}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            لأفضل تجربة، افتح الموقع في {browserLabel}
          </p>

          <div className="flex items-center gap-2 mt-3">
            <Button
              size="sm"
              onClick={() => openInSystemBrowser()}
              className="h-8"
            >
              <ExternalLink className="h-3.5 w-3.5 ml-1" /> افتح في {browserLabel}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDismissed(true)} className="h-8">
              لا شكراً
            </Button>
          </div>
        </div>

        <button
          onClick={() => setDismissed(true)}
          aria-label="إغلاق"
          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors -mt-1 -ml-1 p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
