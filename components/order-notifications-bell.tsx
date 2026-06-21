'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Bell, Package } from 'lucide-react'
import { toast } from 'sonner'

type NewOrderNotification = {
  id: number
  customer_name: string
  total_amount: number
  created_at: string
}

const STORAGE_KEY = 'opal-admin-last-seen-order-id'

export function OrderNotificationsBell() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<NewOrderNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  // ✅ صوت تنبيه بسيط (بيب) عند وصول طلب جديد — مولّد بـ Web Audio API، بدون أي ملف صوت خارجي
  const audioCtxRef = useRef<AudioContext | null>(null)

  const playNotificationSound = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
      }
      const ctx = audioCtxRef.current
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(880, ctx.currentTime)
      gain.gain.setValueAtTime(0.15, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start()
      oscillator.stop(ctx.currentTime + 0.4)
    } catch {
      // لو المتصفح منع الصوت (بدون تفاعل المستخدم الأول)، نتجاهل بهدوء
    }
  }, [])

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  // ✅ تحميل آخر 5 طلبات عند فتح الصفحة (مش بس الجديد بعد كده)
  useEffect(() => {
    const fetchRecentOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('id, customer_name, total_amount, created_at')
        .order('created_at', { ascending: false })
        .limit(5)

      if (data) {
        setNotifications(data)

        // ✅ نحسب عدد الطلبات الجديدة اللي لسه ماشوفهاش الأدمن (مقارنة بآخر id شافه)
        const lastSeenId = Number(localStorage.getItem(STORAGE_KEY) || 0)
        const newCount = data.filter(o => o.id > lastSeenId).length
        setUnreadCount(newCount)
      }
    }
    fetchRecentOrders()
  }, [])

  // ✅ الاستماع اللحظي (Realtime) — كل ما طلب جديد يتسجل في Supabase
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const newOrder = payload.new as NewOrderNotification

          setNotifications(prev => [newOrder, ...prev].slice(0, 5))
          setUnreadCount(prev => prev + 1)
          playNotificationSound()

          toast.success(`طلب جديد من ${newOrder.customer_name}`, {
            description: formatPrice(newOrder.total_amount),
            action: {
              label: 'عرض',
              onClick: () => router.push('/admin/orders'),
            },
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [playNotificationSound, router])

  const handleOpenChange = (open: boolean) => {
    if (open && notifications.length > 0) {
      // ✅ لما الأدمن يفتح القائمة، نعتبر كل الطلبات الظاهرة "مقروءة"
      localStorage.setItem(STORAGE_KEY, String(notifications[0].id))
      setUnreadCount(0)
    }
  }

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>آخر الطلبات</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            لا توجد طلبات حتى الآن
          </div>
        ) : (
          notifications.map((order) => (
            <DropdownMenuItem
              key={order.id}
              onClick={() => router.push('/admin/orders')}
              className="flex items-start gap-3 py-3 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Package className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{order.customer_name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatPrice(order.total_amount)} ·{' '}
                  {new Date(order.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push('/admin/orders')} className="justify-center text-sm text-primary">
          عرض كل الطلبات
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
