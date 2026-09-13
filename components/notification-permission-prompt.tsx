'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/lib/store'
import { toast } from 'sonner'
import {
  isPushSupported,
  getExistingSubscription,
  subscribeToPushNotifications,
} from '@/lib/push-notifications'

const DISMISSED_KEY = 'opal-push-prompt-dismissed'
// ✅ بانر "الصلاحية متمسوحة" بيتقفل للجلسة الحالية بس، عشان يفضل
// يفكّر المستخدم كل ما يزور الموقع تاني لغاية ما يفعّلها فعليًا
const DENIED_DISMISSED_KEY = 'opal-push-denied-dismissed-session'

// بانر بيظهر للمستخدم المسجل دخول في حالتين:
// 1) لسه محددش رأيه في الإشعارات (Default) → نعرض زرار "تفعيل"
// 2) رفض/مسح الصلاحية قبل كده (Denied) → المتصفح بيمنع أي موقع من
//    إظهار نافذة الإذن تاني تلقائيًا، فبنوضحله إزاي يرجعها يدوي بنفسه
export function NotificationPermissionPrompt() {
  const { user, isAuthenticated } = useAuthStore()
  const [mode, setMode] = useState<'none' | 'ask' | 'denied'>('none')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const check = async () => {
      if (!isAuthenticated || !user) return
      if (!isPushSupported()) return
      if (typeof Notification === 'undefined') return

      if (Notification.permission === 'denied') {
        if (sessionStorage.getItem(DENIED_DISMISSED_KEY) === '1') return
        setMode('denied')
        return
      }

      if (Notification.permission === 'default') {
        if (localStorage.getItem(DISMISSED_KEY) === '1') return
        const existing = await getExistingSubscription()
        if (!existing) setMode('ask')
        return
      }

      // permission === 'granted' لكن الاشتراك اتفقد لأي سبب (مسح بيانات
      // الموقع مثلاً) → نعيد الاشتراك بهدوء من غير ما نزعج المستخدم ببانر
      const existing = await getExistingSubscription()
      if (!existing) await subscribeToPushNotifications(user.id)
    }
    check()
  }, [isAuthenticated, user])

  if (mode === 'none' || !user) return null

  const handleEnable = async () => {
    setLoading(true)
    const { error } = await subscribeToPushNotifications(user.id)
    setLoading(false)
    setMode('none')
    if (error) {
      toast.error('محصلش تفعيل الإشعارات: ' + error)
    } else {
      toast.success('تم تفعيل الإشعارات بنجاح 🎉')
    }
  }

  const handleDismissAsk = () => {
    localStorage.setItem(DISMISSED_KEY, '1')
    setMode('none')
  }

  const handleDismissDenied = () => {
    sessionStorage.setItem(DENIED_DISMISSED_KEY, '1')
    setMode('none')
  }

  if (mode === 'denied') {
    return (
      <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 sm:max-w-sm z-50 bg-card border rounded-xl shadow-lg p-4 flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
          <BellOff className="h-5 w-5 text-destructive" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">الإشعارات متوقفة</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            عشان توصلك اللوحات والعروض الجديدة، فعّل الإشعارات يدويًا: دوس على أيقونة القفل 🔒
            جنب رابط الموقع فوق، وغيّر إذن "Notifications" لـ "Allow"، وحدّث الصفحة.
          </p>
          <Button size="sm" variant="ghost" className="mt-2" onClick={handleDismissDenied}>
            حسنًا
          </Button>
        </div>
        <button onClick={handleDismissDenied} className="text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 sm:max-w-sm z-50 bg-card border rounded-xl shadow-lg p-4 flex items-start gap-3">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Bell className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium">فعّل الإشعارات</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          عشان توصلك أول ما نضيف لوحة جديدة أو عرض حصري
        </p>
        <div className="flex gap-2 mt-3">
          <Button size="sm" onClick={handleEnable} disabled={loading}>
            {loading ? 'جارِ التفعيل...' : 'تفعيل'}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleDismissAsk}>
            لأ شكرًا
          </Button>
        </div>
      </div>
      <button onClick={handleDismissAsk} className="text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
