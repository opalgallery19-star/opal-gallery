'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { X, Share, PlusSquare, Download } from 'lucide-react'

// ✅ اسم الـ key اللي بنخزن بيه إن المستخدم قفل الرسالة (عشان منزعجوش كل زيارة)
const DISMISS_KEY = 'opal_install_prompt_dismissed_at'
// ✅ لو المستخدم قفل الرسالة، منعرضهاش تاني قبل ما يعدي الوقت ده (بالأيام)
const DISMISS_DAYS = 14

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isDismissedRecently() {
  if (typeof window === 'undefined') return true
  const raw = window.localStorage.getItem(DISMISS_KEY)
  if (!raw) return false
  const dismissedAt = Number(raw)
  if (Number.isNaN(dismissedAt)) return false
  const days = (Date.now() - dismissedAt) / (1000 * 60 * 60 * 24)
  return days < DISMISS_DAYS
}

function isStandalone() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // ✅ سفاري على الآيفون بيحط الخاصية دي لما يبقى متثبت
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

function isIos() {
  if (typeof window === 'undefined') return false
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

export function InstallPrompt() {
  const pathname = usePathname()
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showIosBanner, setShowIosBanner] = useState(false)
  const [visible, setVisible] = useState(false)

  const isAdminRoute = pathname?.startsWith('/admin')

  useEffect(() => {
    if (isAdminRoute || isStandalone() || isDismissedRecently()) return

    // ✅ أندرويد / كروم / إيدج: بيبعتوا حدث beforeinstallprompt بنمسكه ونستخدمه
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setVisible(true)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // ✅ آيفون / سفاري: مفيش beforeinstallprompt خالص، فبنعرض تعليمات يدوية بدلها
    if (isIos()) {
      const timer = setTimeout(() => {
        setShowIosBanner(true)
        setVisible(true)
      }, 1500)
      return () => {
        clearTimeout(timer)
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      }
    }

    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
  }, [isAdminRoute])

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setVisible(false)
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    // منستنى المستخدم يختار إيه (وافق / رفض) وبعدها نقفل الرسالة في الحالتين
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    setVisible(false)
  }

  if (!visible || isAdminRoute) return null

  return (
    <div
      dir="rtl"
      className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-4 sm:flex sm:justify-center animate-in slide-in-from-bottom-4 fade-in duration-300"
    >
      <div className="mx-auto w-full sm:max-w-md rounded-2xl border border-primary/20 bg-background shadow-2xl p-4 flex items-start gap-3">
        <div className="shrink-0 w-11 h-11 rounded-xl overflow-hidden border border-primary/20">
          <Image src="/icon-192.png" alt="opal gallery" width={44} height={44} className="w-full h-full object-cover" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm">أضف opal gallery للشاشة الرئيسية</p>

          {showIosBanner ? (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              اضغط على زر المشاركة{' '}
              <Share className="inline h-3.5 w-3.5 mx-0.5 -translate-y-px" />
              {' '}تحت في المتصفح، بعدها اختار{' '}
              <span className="font-medium text-foreground">
                «إضافة إلى الشاشة الرئيسية» <PlusSquare className="inline h-3.5 w-3.5 mx-0.5 -translate-y-px" />
              </span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-1">
              وصول أسرع للمتجر زي أي تطبيق عادي، من غير متصفح
            </p>
          )}

          {!showIosBanner && (
            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" onClick={handleInstallClick} className="h-8">
                <Download className="h-3.5 w-3.5 ml-1" /> إضافة للشاشة الرئيسية
              </Button>
              <Button size="sm" variant="ghost" onClick={handleDismiss} className="h-8">
                لاحقاً
              </Button>
            </div>
          )}
        </div>

        <button
          onClick={handleDismiss}
          aria-label="إغلاق"
          className="shrink-0 text-muted-foreground hover:text-foreground transition-colors -mt-1 -ml-1 p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
