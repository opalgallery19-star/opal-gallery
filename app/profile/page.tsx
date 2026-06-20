'use client'

import { useAuthStore } from '@/lib/store'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import Link from 'next/link'
import Image from 'next/image'
import {
  Package, User, Mail, ArrowLeft, Truck, CheckCircle2, Circle,
  Phone, MapPin, Copy, Check, ExternalLink
} from 'lucide-react'
import { ORDER_STATUS_AR, ORDER_STATUS_COLORS, type OrderStatus } from '@/lib/types'
import { toast } from 'sonner'
import type { ShippingTracking } from '@/lib/types'
import { supabase } from '@/lib/supabase'

// ================================================================
// ✅ نوع الطلب مطابق فعلياً لأعمدة جدول orders في Supabase
// ================================================================
type SupabaseOrderItem = {
  productId: string
  productTitle: string
  productImage: string
  quantity: number
  price: number
}

type SupabaseOrder = {
  id: number
  user_id: string
  customer_name: string
  customer_email: string
  items: SupabaseOrderItem[]
  total_amount: number
  status: OrderStatus
  shipping_address: string
  payment_method: string
  transaction_id: string | null
  payment_proof: string | null
  created_at: string
}

export default function ProfilePage() {
  const router = useRouter()
  // ✅ التعديل الأساسي: نجيب isHydrated بدل isLoading للتحقق من الدخول
  const { user, isAuthenticated, isHydrated } = useAuthStore()

  // ================================================================
  // ✅ أوردرات المستخدم بتيجي من Supabase مباشرة بدل local store
  // ================================================================
  const [orders, setOrders] = useState<SupabaseOrder[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)

  const [trackingData, setTrackingData] = useState<Record<string, ShippingTracking>>({})
  const [selectedTracking, setSelectedTracking] = useState<ShippingTracking | null>(null)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [isTrackingOpen, setIsTrackingOpen] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [loadingTracking, setLoadingTracking] = useState(true)

  // ✅ التعديل الأساسي: نستنى isHydrated=true قبل اتخاذ قرار التحويل لصفحة الدخول
  // ده اللي بيمنع الـ redirect الخاطئ بعد كل refresh
  useEffect(() => {
    if (!isHydrated) return // لسه بنتحقق من Supabase، متاخدش قرار لسه

    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول للوصول لهذه الصفحة')
      router.push('/signin')
    }
  }, [isHydrated, isAuthenticated, router])

  // ================================================================
  // ✅ جيب أوردرات المستخدم من Supabase
  // ================================================================
  useEffect(() => {
    if (!user) return

    const fetchOrders = async () => {
      setLoadingOrders(true)

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Failed to fetch orders:', error)
        toast.error('فشل تحميل الطلبات: ' + error.message)
        setLoadingOrders(false)
        return
      }

      setOrders(data || [])
      setLoadingOrders(false)
    }

    fetchOrders()
  }, [user])

  // ================================================================
  // جيب بيانات التتبع من Supabase
  // ================================================================
  useEffect(() => {
    if (!user) return

    const fetchTracking = async () => {
      setLoadingTracking(true)

      const { data: trackingRows, error: trackingError } = await supabase
        .from('order_tracking')
        .select('*')

      if (trackingError) {
        console.error('Failed to fetch tracking:', trackingError)
        setLoadingTracking(false)
        return
      }

      const { data: events, error: eventsError } = await supabase
        .from('tracking_events')
        .select('*')
        .order('event_date', { ascending: true })

      if (eventsError) {
        console.error('Failed to fetch tracking events:', eventsError)
        setLoadingTracking(false)
        return
      }

      // حوّل البيانات لنفس شكل ShippingTracking المستخدم في الكود
      const mapped: Record<string, ShippingTracking> = {}

      for (const row of trackingRows || []) {
        const orderIdKey = String(row.order_id)
        mapped[orderIdKey] = {
          courierName: row.courier_name,
          trackingNumber: row.tracking_number,
          courierPhone: row.courier_phone,
          estimatedDelivery: row.estimated_delivery,
          events: (events || [])
            .filter(e => String(e.order_id) === orderIdKey)
            .map(e => ({
              id: String(e.id),
              status: e.status,
              description: e.description,
              completed: e.completed,
              date: e.event_date,
            })),
        }
      }

      setTrackingData(mapped)
      setLoadingTracking(false)
    }

    fetchTracking()
  }, [user])

  // ✅ التعديل الأساسي: شاشة التحميل بتظهر طول ما isHydrated لسه false
  // أو لو خلصت hydration وطلع المستخدم مش مسجل دخول (لحظة الـ redirect)
  if (!isHydrated || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-8">
          <div className="container mx-auto px-4 max-w-4xl">
            <Skeleton className="h-12 w-48 mb-8" />
            <Skeleton className="h-48 w-full mb-6" />
            <Skeleton className="h-64 w-full" />
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(price)

  const formatDate = (dateString: string) =>
    new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateString))

  const openTracking = (orderId: number) => {
    const key = String(orderId)
    const tracking = trackingData[key]
    if (!tracking) {
      toast.info('لا توجد تفاصيل شحن متاحة لهذا الطلب بعد')
      return
    }
    setSelectedTracking(tracking)
    setSelectedOrderId(key)
    setIsTrackingOpen(true)
  }

  const copyTrackingNumber = (number: string) => {
    navigator.clipboard.writeText(number)
    setCopiedId(true)
    toast.success('تم نسخ رقم التتبع')
    setTimeout(() => setCopiedId(false), 2000)
  }

  const completedEvents = selectedTracking?.events.filter(e => e.completed).length || 0
  const totalEvents = selectedTracking?.events.length || 0
  const progressPercent = totalEvents > 0 ? Math.round((completedEvents / totalEvents) * 100) : 0

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-3xl font-bold font-serif mb-8">حسابي</h1>

          {/* User Info Card */}
          <Card className="mb-8 border-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                معلومات الحساب
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">الاسم</p>
                    <p className="font-medium">{user.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                    <p className="font-medium" dir="ltr">{user.email}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Orders Section */}
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                طلباتي ({orders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingOrders ? (
                <div className="space-y-4">
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">لا توجد طلبات بعد</p>
                  <p className="text-muted-foreground mb-4">ابدأ التسوق واستمتع بمجموعتنا من اللوحات الفنية</p>
                  <Button asChild>
                    <Link href="/shop">
                      تصفح المتجر
                      <ArrowLeft className="mr-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {orders.map((order) => {
                    const orderKey = String(order.id)
                    const hasTracking = !!trackingData[orderKey]
                    const tracking = trackingData[orderKey]
                    const completedSteps = tracking?.events.filter(e => e.completed).length || 0
                    const totalSteps = tracking?.events.length || 0

                    return (
                      <div key={order.id} className="border border-primary/10 rounded-lg overflow-hidden">
                        {/* Order Header */}
                        <div className="bg-muted/50 p-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <p className="text-xs text-muted-foreground">رقم الطلب</p>
                              <p className="font-mono text-sm">#{orderKey.slice(-8)}</p>
                            </div>
                            <Separator orientation="vertical" className="h-8 hidden sm:block" />
                            <div>
                              <p className="text-xs text-muted-foreground">تاريخ الطلب</p>
                              <p className="text-sm">{formatDate(order.created_at)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={ORDER_STATUS_COLORS[order.status]}>
                              {ORDER_STATUS_AR[order.status]}
                            </Badge>
                          </div>
                        </div>

                        {/* Order Items */}
                        <div className="p-4">
                          <div className="space-y-4">
                            {order.items.map((item, index) => (
                              <div key={index} className="flex items-center gap-4">
                                <div className="relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                                  <Image src={item.productImage} alt={item.productTitle} fill sizes="64px" className="object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{item.productTitle}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {item.quantity} × {formatPrice(item.price)}
                                  </p>
                                </div>
                                <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                              </div>
                            ))}
                          </div>

                          <Separator className="my-4" />

                          {/* Tracking progress bar */}
                          {loadingTracking ? (
                            <div className="mb-4 h-10 bg-muted/40 rounded-lg animate-pulse" />
                          ) : hasTracking && totalSteps > 0 ? (
                            <div className="mb-4 p-3 bg-primary/5 rounded-lg border border-primary/10">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-muted-foreground">
                                  {completedSteps} من {totalSteps} خطوات مكتملة
                                </span>
                                <span className="text-xs font-medium text-primary">
                                  {Math.round((completedSteps / totalSteps) * 100)}%
                                </span>
                              </div>
                              <div className="w-full bg-muted rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all"
                                  style={{ width: `${Math.round((completedSteps / totalSteps) * 100)}%` }}
                                />
                              </div>
                              {tracking.estimatedDelivery && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  موعد التسليم المتوقع:{' '}
                                  <span className="text-primary font-medium">{tracking.estimatedDelivery}</span>
                                </p>
                              )}
                            </div>
                          ) : null}

                          {/* Order Footer */}
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2">
                              <Button
                                variant={hasTracking ? 'default' : 'outline'}
                                size="sm"
                                className="gap-2"
                                onClick={() => openTracking(order.id)}
                                disabled={loadingTracking}
                              >
                                <Truck className="h-4 w-4" />
                                {loadingTracking ? 'جاري التحميل...' : hasTracking ? 'تتبع الشحنة' : 'لا يوجد شحن بعد'}
                              </Button>
                            </div>
                            <div className="text-left">
                              <p className="text-sm text-muted-foreground">المجموع</p>
                              <p className="text-xl font-bold text-primary">{formatPrice(order.total_amount)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />

      {/* Tracking Dialog */}
      <Dialog open={isTrackingOpen} onOpenChange={setIsTrackingOpen}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              تتبع شحنتك
            </DialogTitle>
            <DialogDescription>
              طلب رقم #{selectedOrderId?.slice(-8)}
            </DialogDescription>
          </DialogHeader>

          {selectedTracking && (
            <div className="space-y-5">
              {/* Courier Info */}
              <div className="bg-muted/50 rounded-lg p-4 space-y-3 text-sm">
                {selectedTracking.courierName && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{selectedTracking.courierName}</span>
                    <span className="text-muted-foreground">شركة الشحن</span>
                  </div>
                )}
                {selectedTracking.trackingNumber && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm">{selectedTracking.trackingNumber}</span>
                      <button onClick={() => copyTrackingNumber(selectedTracking.trackingNumber!)}>
                        {copiedId ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
                      </button>
                    </div>
                    <span className="text-muted-foreground">رقم التتبع</span>
                  </div>
                )}
                {selectedTracking.courierPhone && (
                  <div className="flex items-center justify-between">
                    <span dir="ltr" className="font-medium">{selectedTracking.courierPhone}</span>
                    <span className="text-muted-foreground">رقم المندوب</span>
                  </div>
                )}
                {selectedTracking.estimatedDelivery && (
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-primary">{selectedTracking.estimatedDelivery}</span>
                    <span className="text-muted-foreground">موعد التسليم</span>
                  </div>
                )}
              </div>

              {/* Progress */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">تقدم الشحنة</span>
                  <span className="text-sm text-primary font-bold">{progressPercent}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 mb-4">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Timeline */}
              <div className="space-y-1">
                {selectedTracking.events.map((event, index) => (
                  <div key={event.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        event.completed
                          ? 'bg-green-100 text-green-600 dark:bg-green-950'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {event.completed
                          ? <CheckCircle2 className="h-5 w-5" />
                          : <Circle className="h-5 w-5" />
                        }
                      </div>
                      {index < selectedTracking.events.length - 1 && (
                        <div className={`w-0.5 h-6 my-1 ${event.completed ? 'bg-green-400' : 'bg-border'}`} />
                      )}
                    </div>
                    <div className="pb-4 flex-1">
                      <p className={`font-medium text-sm ${event.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {event.status}
                      </p>
                      {event.description && (
                        <p className="text-xs text-muted-foreground">{event.description}</p>
                      )}
                      {event.completed && (
                        <p className="text-xs text-green-600 mt-0.5">
                          {new Date(event.date).toLocaleDateString('ar-EG', {
                            weekday: 'long', day: 'numeric', month: 'long',
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
