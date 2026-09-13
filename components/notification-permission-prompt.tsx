'use client'

import { useEffect, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/lib/store'
import { toast } from 'sonner'
import {
  isPushSupported,
  getExistingSubscription,
  subscribeToPushNotifications,
} from '@/lib/push-notifications'

const DISMISSED_KEY = 'opal-push-prompt-dismissed'

// بانر بسيط بيظهر للمستخدم المسجل دخول لو لسه مفعّلش الإشعارات، وبيدّي
// اختيار واضح (تفعيل / لأ شكرًا) — من غير ما نطلب الإذن تلقائيًا بدون تفاعل
export function NotificationPermissionPrompt() {
  const { user, isAuthenticated } = useAuthStore()
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const check = async () => {
      if (!isAuthenticated || !user) return
      if (!isPushSupported()) return
      if (typeof Notification === 'undefined' || Notification.permission !== 'default') return
      if (localStorage.getItem(DISMISSED_KEY) === '1') return

      const existing = await getExistingSubscription()
      if (!existing) setShow(true)
    }
    check()
  }, [isAuthenticated, user])

  if (!show || !user) return null

  const handleEnable = async () => {
    setLoading(true)
    const { error } = await subscribeToPushNotifications(user.id)
    setLoading(false)
    setShow(false)
    if (error) {
      toast.error('محصلش تفعيل الإشعارات: ' + error)
    } else {
      toast.success('تم تفعيل الإشعارات بنجاح 🎉')
    }
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, '1')
    setShow(false)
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
          <Button size="sm" variant="ghost" onClick={handleDismiss}>
            لأ شكرًا
          </Button>
        </div>
      </div>
      <button onClick={handleDismiss} className="text-muted-foreground hover:text-foreground">
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
