'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle2, Circle, Package, Truck, Search, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useAuthStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'

type TimelineStep = {
  status: string
  label: string
  description: string
  completed: boolean
  current: boolean
}

type TrackResult = {
  orderId: string | number
  status: string
  createdAt: string
  totalAmount: number
  itemsCount: number
  customerName: string
  timeline: TimelineStep[]
  events?: { id: string; status: string; description: string | null; completed: boolean; date: string }[]
  courier: {
    name: string | null
    trackingNumber: string | null
    phone: string | null
    estimatedDelivery: string | null
  } | null
}

function TrackOrderContent() {
  const searchParams = useSearchParams()
  const [orderId, setOrderId] = useState(searchParams.get('order') || '')
  const [email, setEmail] = useState('')
  const { isAuthenticated, isHydrated } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<TrackResult | null>(null)
  const [error, setError] = useState('')

  const handleTrack = async (e?: React.FormEvent, overrideOrderId?: string) => {
    e?.preventDefault()
    const id = (overrideOrderId ?? orderId).trim()
    // ✅ المسجل دخول مش محتاج إيميل — الهوية بتتأكد من الـ token على السيرفر
    if (!id || (!isAuthenticated && !email.trim())) {
      toast.error(isAuthenticated ? 'برجاء إدخال رقم الطلب' : 'برجاء إدخال رقم الطلب والبريد الإلكتروني')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      let body: Record<string, string> = { orderId: id }
      if (isAuthenticated) {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`
      }
      if (!headers.Authorization) body.email = email.trim()

      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || 'لم يتم العثور على الطلب')
        return
      }
      setResult(json)
    } catch {
      setError('حصل خطأ في الاتصال، حاول تاني')
    } finally {
      setLoading(false)
    }
  }

  // ✅ لو جاي من لينك فيه رقم الطلب (من حسابي أو إيميل التحديث) والعميل مسجل دخول:
  // بنبحث تلقائياً من غير ما يكتب أي حاجة.
  const autoTrackedRef = useRef(false)
  useEffect(() => {
    const preset = searchParams.get('order')
    if (!isHydrated || !isAuthenticated || !preset || autoTrackedRef.current) return
    autoTrackedRef.current = true
    handleTrack(undefined, preset)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, isAuthenticated, searchParams])

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const formatDate = (dateString: string) =>
    new Intl.DateTimeFormat('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(dateString))

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">
        {/* ── HERO ── */}
        <section className="relative py-20 overflow-hidden" style={{ background: '#0A1729' }}>
          <div
            style={{
              position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
              background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)',
            }}
          />
          <div className="relative z-10 container mx-auto px-4 text-center">
            <span style={{ fontSize: 11, letterSpacing: 5, color: '#C9A84C', display: 'block', marginBottom: 16, fontWeight: 500 }}>
              OPAL GALLERY
            </span>
            <h1 style={{ fontFamily: 'serif', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 700, color: '#FFFFFF', marginBottom: 12 }}>
              تتبع طلبك
            </h1>
            <p style={{ color: 'rgba(245,240,224,0.75)', fontSize: 15 }}>
              {isAuthenticated
                ? 'اكتب رقم الطلب وهنوريك حالته'
                : 'اكتب رقم الطلب والبريد الإلكتروني اللي استخدمته وقت الشراء'}
            </p>
          </div>
        </section>

        {/* ── SEARCH FORM ── */}
        <section className="py-12">
          <div className="container mx-auto px-4 max-w-xl">
            <Card style={{ borderColor: '#E0D5B0' }}>
              <CardContent className="p-6">
                <form onSubmit={handleTrack} className="space-y-4">
                  <div>
                    <Label htmlFor="orderId">رقم الطلب</Label>
                    <Input
                      id="orderId"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      placeholder="مثال: 1024"
                      className="mt-1.5"
                    />
                  </div>
                  {!isAuthenticated && (
                    <div>
                      <Label htmlFor="email">البريد الإلكتروني</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="example@email.com"
                        className="mt-1.5"
                      />
                    </div>
                  )}
                  <Button type="submit" className="w-full" disabled={loading}>
                    <Search className="ml-2 h-4 w-4" />
                    {loading ? 'جاري البحث...' : 'تتبع الطلب'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {error && (
              <div
                className="mt-6 flex items-center gap-3 rounded-lg border p-4"
                style={{ borderColor: '#f3d0d0', background: '#fdf2f2' }}
              >
                <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {result && (
              <Card className="mt-6" style={{ borderColor: '#E0D5B0' }}>
                <CardContent className="p-6 space-y-6">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <p className="text-sm text-muted-foreground">رقم الطلب</p>
                      <p className="font-bold text-lg">#{result.orderId}</p>
                    </div>
                    <div className="text-left">
                      <p className="text-sm text-muted-foreground">تاريخ الطلب</p>
                      <p className="font-medium">{formatDate(result.createdAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="h-4 w-4" />
                    {result.itemsCount} منتج — الإجمالي {formatPrice(result.totalAmount)}
                  </div>

                  {/* ── TIMELINE ── */}
                  <div className="space-y-0">
                    {result.timeline.map((step, i) => (
                      <div key={step.status} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          {step.completed ? (
                            <CheckCircle2
                              className="h-6 w-6 flex-shrink-0"
                              style={{ color: step.status === 'cancelled' ? '#dc2626' : '#C9A84C' }}
                            />
                          ) : (
                            <Circle className="h-6 w-6 flex-shrink-0 text-gray-300" />
                          )}
                          {i < result.timeline.length - 1 && (
                            <div
                              className="w-0.5 flex-1 my-1"
                              style={{ background: step.completed ? '#C9A84C' : '#e5e7eb', minHeight: 28 }}
                            />
                          )}
                        </div>
                        <div className="pb-6">
                          <p className={`font-bold ${step.current ? '' : step.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {step.label}
                          </p>
                          <p className="text-sm text-muted-foreground">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {result.events && result.events.length > 0 && (
                    <div className="space-y-2 border-t pt-4">
                      <p className="font-bold text-sm">تفاصيل الشحنة</p>
                      {result.events.map((ev) => (
                        <div key={ev.id} className="flex items-start gap-2 text-sm">
                          {ev.completed
                            ? <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" style={{ color: '#C9A84C' }} />
                            : <Circle className="h-4 w-4 mt-0.5 flex-shrink-0 text-gray-300" />}
                          <div>
                            <p className={ev.completed ? 'font-medium' : 'text-muted-foreground'}>{ev.status}</p>
                            {ev.description && <p className="text-xs text-muted-foreground">{ev.description}</p>}
                            {ev.completed && <p className="text-xs text-muted-foreground">{formatDate(ev.date)}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {result.courier && (result.courier.name || result.courier.trackingNumber) && (
                    <div className="rounded-lg p-4 flex items-start gap-3" style={{ background: '#F8F4EA' }}>
                      <Truck className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: '#C9A84C' }} />
                      <div className="text-sm space-y-1">
                        {result.courier.name && <p><span className="text-muted-foreground">شركة الشحن:</span> {result.courier.name}</p>}
                        {result.courier.trackingNumber && <p><span className="text-muted-foreground">رقم التتبع:</span> {result.courier.trackingNumber}</p>}
                        {result.courier.phone && <p><span className="text-muted-foreground">هاتف المندوب:</span> {result.courier.phone}</p>}
                        {result.courier.estimatedDelivery && (
                          <p><span className="text-muted-foreground">موعد التسليم المتوقع:</span> {formatDate(result.courier.estimatedDelivery)}</p>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={null}>
      <TrackOrderContent />
    </Suspense>
  )
}
