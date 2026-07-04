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
import { Bell, Package, Heart } from 'lucide-react'
import { toast } from 'sonner'

// ================================================================
// Types
// ================================================================
type OrderRow = {
  id: number
  customer_name: string
  total_amount: number
  created_at: string
}

// ✅ جديد — صف طلب "أبلغني عند التوفر" القادم من جدول waitlist
type WaitlistRow = {
  id: number
  product_title: string
  email: string
  phone: string | null
  created_at: string
}

// ✅ جديد — نوع موحّد يجمع الأوردرات وطلبات الانتظار في قائمة واحدة مرتبة بالتاريخ
type UnifiedNotification =
  | { kind: 'order'; id: number; created_at: string; data: OrderRow }
  | { kind: 'waitlist'; id: number; created_at: string; data: WaitlistRow }

const ORDERS_STORAGE_KEY = 'opal-admin-last-seen-order-id'
// ✅ جديد — مفتاح تخزين منفصل لآخر waitlist اتشاف، عشان الـ id بتاع الجدولين مختلفين عن بعض
const WAITLIST_STORAGE_KEY = 'opal-admin-last-seen-waitlist-id'

export function OrderNotificationsBell() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<UnifiedNotification[]>([])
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

  const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  // ✅ جديد — دمج الأوردرات وطلبات الانتظار في قائمة واحدة مرتبة بالأحدث أولاً
  const mergeAndSort = (orders: OrderRow[], waitlist: WaitlistRow[]): UnifiedNotification[] => {
    const merged: UnifiedNotification[] = [
      ...orders.map((o): UnifiedNotification => ({ kind: 'order', id: o.id, created_at: o.created_at, data: o })),
      ...waitlist.map((w): UnifiedNotification => ({ kind: 'waitlist', id: w.id, created_at: w.created_at, data: w })),
    ]
    return merged
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 8)
  }

  // ✅ تحميل آخر الطلبات + آخر طلبات الانتظار عند فتح الصفحة
  useEffect(() => {
    const fetchRecent = async () => {
      const [{ data: orderData }, { data: waitlistData }] = await Promise.all([
        supabase
          .from('orders')
          .select('id, customer_name, total_amount, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('waitlist')
          .select('id, product_title, email, phone, created_at')
          .order('created_at', { ascending: false })
          .limit(5),
      ])

      const orders = orderData || []
      const waitlist = waitlistData || []
      setNotifications(mergeAndSort(orders, waitlist))

      // ✅ نحسب عدد الإشعارات الجديدة (أوردرات + waitlist) اللي لسه ماشوفهاش الأدمن
      const lastSeenOrderId = Number(localStorage.getItem(ORDERS_STORAGE_KEY) || 0)
      const lastSeenWaitlistId = Number(localStorage.getItem(WAITLIST_STORAGE_KEY) || 0)
      const newOrders = orders.filter(o => o.id > lastSeenOrderId).length
      const newWaitlist = waitlist.filter(w => w.id > lastSeenWaitlistId).length
      setUnreadCount(newOrders + newWaitlist)
    }
    fetchRecent()
  }, [])

  // ✅ الاستماع اللحظي (Realtime) لطلبات جديدة في جدول orders
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-orders')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const newOrder = payload.new as OrderRow

          setNotifications(prev =>
            [{ kind: 'order' as const, id: newOrder.id, created_at: newOrder.created_at, data: newOrder }, ...prev]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .slice(0, 8)
          )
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

  // ✅ جديد — الاستماع اللحظي لطلبات جديدة في جدول waitlist (أبلغني عند التوفر)
  useEffect(() => {
    const channel = supabase
      .channel('admin-new-waitlist')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'waitlist' },
        (payload) => {
          const newEntry = payload.new as WaitlistRow

          setNotifications(prev =>
            [{ kind: 'waitlist' as const, id: newEntry.id, created_at: newEntry.created_at, data: newEntry }, ...prev]
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
              .slice(0, 8)
          )
          setUnreadCount(prev => prev + 1)
          playNotificationSound()

          toast.success(`طلب "أبلغني عند التوفر" على ${newEntry.product_title}`, {
            description: newEntry.email,
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [playNotificationSound])

  const handleOpenChange = (open: boolean) => {
    if (open && notifications.length > 0) {
      // ✅ لما الأدمن يفتح القائمة، نعتبر أحدث عنصر من كل نوع "مقروء"
      const latestOrder = notifications.find(n => n.kind === 'order')
      const latestWaitlist = notifications.find(n => n.kind === 'waitlist')
      if (latestOrder) localStorage.setItem(ORDERS_STORAGE_KEY, String(latestOrder.id))
      if (latestWaitlist) localStorage.setItem(WAITLIST_STORAGE_KEY, String(latestWaitlist.id))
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
        <DropdownMenuLabel>آخر الإشعارات</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground">
            لا توجد إشعارات حتى الآن
          </div>
        ) : (
          notifications.map((n) => (
            <DropdownMenuItem
              key={`${n.kind}-${n.id}`}
              onClick={() => router.push(n.kind === 'order' ? '/admin/orders' : '/admin')}
              className="flex items-start gap-3 py-3 cursor-pointer"
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${n.kind === 'order' ? 'bg-primary/10' : 'bg-rose-500/10'}`}>
                {n.kind === 'order'
                  ? <Package className="h-4 w-4 text-primary" />
                  : <Heart className="h-4 w-4 text-rose-500" />}
              </div>
              <div className="flex-1 min-w-0">
                {n.kind === 'order' ? (
                  <>
                    <p className="text-sm font-medium truncate">{n.data.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(n.data.total_amount)} · {formatDateTime(n.data.created_at)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium truncate">أبلغني عند التوفر — {n.data.product_title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {n.data.email} · {formatDateTime(n.data.created_at)}
                    </p>
                  </>
                )}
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
