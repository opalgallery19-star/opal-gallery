'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useAuthStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Palette, Clock, FileText, ArrowRight } from 'lucide-react'

// ✅ نفس الحالات المستخدمة في صفحة الأدمن، مع رسالة مبسطة للعميل تحت كل حالة
type CustomOrderStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'completed' | 'cancelled'

const STATUS_AR: Record<CustomOrderStatus, string> = {
  pending: 'قيد المراجعة',
  accepted: 'تم قبول طلبك',
  rejected: 'تم رفض الطلب',
  in_progress: 'جاري تنفيذ لوحتك',
  completed: 'تم تنفيذ اللوحة',
  cancelled: 'ملغي',
}

const STATUS_DESCRIPTION_AR: Record<CustomOrderStatus, string> = {
  pending: 'طلبك تحت المراجعة، هيتم التواصل معاك قريبًا',
  accepted: 'تم قبول طلبك وهيتم التواصل معاك لبدء التنفيذ',
  rejected: 'نأسف، لم نتمكن من قبول هذا الطلب في الوقت الحالي',
  in_progress: 'فنانينا بيشتغلوا على لوحتك دلوقتي',
  completed: 'لوحتك جاهزة! هيتم التواصل معاك للتسليم',
  cancelled: 'تم إلغاء هذا الطلب',
}

const STATUS_COLORS: Record<CustomOrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  accepted: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  rejected: 'bg-red-100 text-red-800 hover:bg-red-100',
  in_progress: 'bg-purple-100 text-purple-800 hover:bg-purple-100',
  completed: 'bg-green-100 text-green-800 hover:bg-green-100',
  cancelled: 'bg-gray-100 text-gray-800 hover:bg-gray-100',
}

type CustomOrder = {
  id: number
  customer_name: string
  description: string
  reference_image_url: string | null
  status: CustomOrderStatus
  created_at: string
}

export default function MyCustomOrdersPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [isMounted, setIsMounted] = useState(false)
  const [orders, setOrders] = useState<CustomOrder[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { setIsMounted(true) }, [])

  useEffect(() => {
    if (isMounted && !isAuthenticated) {
      router.push('/signin?redirect=/my-custom-orders')
    }
  }, [isMounted, isAuthenticated, router])

  useEffect(() => {
    if (!user) return

    const fetchOrders = async () => {
      const { data, error } = await supabase
        .from('custom_orders')
        .select('id, customer_name, description, reference_image_url, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Failed to fetch my custom orders:', error)
        setLoading(false)
        return
      }

      setOrders(data || [])
      setLoading(false)
    }

    fetchOrders()

    // ✅ realtime — لو الأدمن غيّر حالة الطلب، تتحدث فورًا هنا
    const channel = supabase
      .channel(`my_custom_orders_${user.id}`)
      .on(
        'postgres_changes' as any,
        { event: '*', schema: 'public', table: 'custom_orders', filter: `user_id=eq.${user.id}` },
        () => fetchOrders()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user])

  const formatDate = (dateString: string) =>
    new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric', month: 'long', day: 'numeric',
    }).format(new Date(dateString))

  if (!isMounted || !isAuthenticated) return null

  return (
    <div dir="rtl" className="min-h-screen py-10 px-4" style={{ background: '#F7F4EC' }}>
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium hover:underline"
          style={{ color: '#0D1F3C' }}
        >
          <ArrowRight className="h-4 w-4" />
          رجوع
        </button>
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-serif" style={{ color: '#0D1F3C' }}>
            طلبات لوحاتي الخاصة
          </h1>
          <p className="text-muted-foreground mt-1">تابع حالة طلبات اللوحات المخصصة اللي طلبتها</p>
        </div>

        {loading ? (
          <p className="text-center py-12 text-muted-foreground">جاري التحميل...</p>
        ) : orders.length === 0 ? (
          <Card className="border-primary/10">
            <CardContent className="py-16 text-center">
              <Palette className="h-14 w-14 text-muted-foreground/40 mx-auto mb-4" />
              <p className="text-lg font-medium mb-1">لسه مقدمتش أي طلب لوحة خاصة</p>
              <a href="/custom-order" className="text-sm underline" style={{ color: '#C9A84C' }}>
                اطلب لوحتك الخاصة الآن
              </a>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id} className="border-primary/10 overflow-hidden">
                <CardContent className="p-4 flex gap-4">
                  <div className="relative w-24 h-24 rounded-lg overflow-hidden border flex-shrink-0 bg-muted/30">
                    {order.reference_image_url ? (
                      <Image src={order.reference_image_url} alt="صورة مرجعية" fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Palette className="h-8 w-8 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-xs text-muted-foreground font-mono">
                        #{String(order.id).slice(-8)}
                      </span>
                      <Badge className={STATUS_COLORS[order.status]}>{STATUS_AR[order.status]}</Badge>
                    </div>

                    <p className="text-sm flex items-start gap-1.5 mb-2">
                      <FileText className="h-3.5 w-3.5 mt-0.5 text-muted-foreground flex-shrink-0" />
                      <span className="line-clamp-2 text-muted-foreground">{order.description}</span>
                    </p>

                    <p className="text-sm mb-2" style={{ color: '#0D1F3C' }}>
                      {STATUS_DESCRIPTION_AR[order.status]}
                    </p>

                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
