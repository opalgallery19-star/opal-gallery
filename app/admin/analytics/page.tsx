'use client'

import { useState, useMemo, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, AreaChart, Area, CartesianGrid } from 'recharts'
import {
  Eye, MousePointerClick, ShoppingCart, Users, TrendingUp, Award,
} from 'lucide-react'

type AnalyticsEvent = {
  id: number
  event_type: 'page_view' | 'product_click' | 'add_to_cart'
  session_id: string
  page_path: string | null
  product_id: string | null
  product_title: string | null
  user_id: string | null
  user_name: string | null
  created_at: string
}

export default function AnalyticsPage() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEvents = async () => {
      const { data, error } = await supabase
        .from('analytics_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20000)

      if (error) {
        console.error('Failed to fetch analytics events:', error)
        setLoading(false)
        return
      }

      setEvents(data || [])
      setLoading(false)
    }

    fetchEvents()
  }, [])

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

  const formatDateTime = (dateStr: string) =>
    new Date(dateStr).toLocaleString('ar-EG', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    })

  const pageViews = useMemo(() => events.filter(e => e.event_type === 'page_view'), [events])
  const productClicks = useMemo(() => events.filter(e => e.event_type === 'product_click'), [events])
  const addToCartClicks = useMemo(() => events.filter(e => e.event_type === 'add_to_cart'), [events])

  const totalVisits = pageViews.length
  const loggedInVisits = useMemo(() => pageViews.filter(e => e.user_name !== null).length, [pageViews])
  const guestVisits = useMemo(() => pageViews.filter(e => e.user_name === null).length, [pageViews])

  const uniqueVisitors = useMemo(
    () => new Set(pageViews.map(e => e.session_id)).size,
    [pageViews]
  )
  const totalProductClicks = productClicks.length
  const totalAddToCart = addToCartClicks.length

  const conversionRate = uniqueVisitors > 0
    ? Math.round((new Set(addToCartClicks.map(e => e.session_id)).size / uniqueVisitors) * 100)
    : 0

  const todayStr = new Date().toISOString().split('T')[0]
  const isToday = (dateStr: string) => dateStr.startsWith(todayStr)

  const todayVisits = pageViews.filter(e => isToday(e.created_at)).length
  const todayUniqueVisitors = new Set(
    pageViews.filter(e => isToday(e.created_at)).map(e => e.session_id)
  ).size
  const todayProductClicks = productClicks.filter(e => isToday(e.created_at)).length
  const todayAddToCart = addToCartClicks.filter(e => isToday(e.created_at)).length

  const clicksByProduct: Record<string, { title: string; count: number }> = {}
  productClicks.forEach(e => {
    if (!e.product_id) return
    if (!clicksByProduct[e.product_id]) {
      clicksByProduct[e.product_id] = { title: e.product_title || e.product_id, count: 0 }
    }
    clicksByProduct[e.product_id].count++
  })
  const topClickedProducts = Object.values(clicksByProduct)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const cartsByProduct: Record<string, { title: string; count: number }> = {}
  addToCartClicks.forEach(e => {
    if (!e.product_id) return
    if (!cartsByProduct[e.product_id]) {
      cartsByProduct[e.product_id] = { title: e.product_title || e.product_id, count: 0 }
    }
    cartsByProduct[e.product_id].count++
  })
  const topCartProducts = Object.values(cartsByProduct)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (29 - i))
    const dateStr = date.toISOString().split('T')[0]

    const dayViews = pageViews.filter(e => e.created_at.startsWith(dateStr))
    const dayUniqueVisitors = new Set(dayViews.map(e => e.session_id)).size
    const dayCartClicks = addToCartClicks.filter(e => e.created_at.startsWith(dateStr)).length

    return {
      day: date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }),
      زيارات: dayViews.length,
      زوار: dayUniqueVisitors,
      اضافات_للسلة: dayCartClicks,
    }
  })

  const chartConfig = {
    زيارات: { label: 'الزيارات', color: 'hsl(var(--chart-1))' },
    زوار: { label: 'زوار مختلفين', color: 'hsl(var(--chart-2))' },
    اضافات_للسلة: { label: 'إضافات للسلة', color: 'hsl(var(--chart-3))' },
    count: { label: 'العدد', color: 'hsl(var(--chart-1))' },
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">إحصائيات الزيارات والتفاعل</h1>
        <p className="text-muted-foreground">تتبع عدد الزوار والضغطات على المنتجات وأزرار السلة</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">جاري تحميل الإحصائيات...</p>
      ) : (
        <>
          {/* ── إحصائيات اليوم ── */}
          <div className="border border-primary/20 rounded-xl p-4 bg-primary/5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <h2 className="font-semibold text-sm">إحصائيات اليوم — {formatDate(todayStr)}</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{todayVisits}</p>
                <p className="text-xs text-muted-foreground">زيارات اليوم</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{todayUniqueVisitors}</p>
                <p className="text-xs text-muted-foreground">زوار مختلفين</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{todayProductClicks}</p>
                <p className="text-xs text-muted-foreground">ضغطات منتجات</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{todayAddToCart}</p>
                <p className="text-xs text-muted-foreground">إضافات للسلة</p>
              </div>
            </div>
          </div>

          {/* ── الإحصائيات الكلية ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {/* ✅ كارت الزيارات مع التقسيم */}
            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي الزيارات</CardTitle>
                <Eye className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalVisits}</div>
                <p className="text-xs text-muted-foreground mt-1">منذ بداية التتبع</p>
                <div className="mt-3 pt-3 border-t space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">مسجلين دخول</span>
                    <Badge variant="outline" className="text-xs">{loggedInVisits}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">بدون تسجيل</span>
                    <Badge variant="outline" className="text-xs">{guestVisits}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">زوار مختلفين</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{uniqueVisitors}</div>
                <p className="text-xs text-muted-foreground mt-1">حسب الجهاز/المتصفح</p>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">ضغطات على المنتجات</CardTitle>
                <MousePointerClick className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalProductClicks}</div>
                <p className="text-xs text-muted-foreground mt-1">دخول على صفحات منتجات</p>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">نسبة التحويل</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{conversionRate}%</div>
                <p className="text-xs text-muted-foreground mt-1">{totalAddToCart} إضافة للسلة</p>
              </CardContent>
            </Card>
          </div>

          {/* ── أكثر منتجات ── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">أكثر منتجات تم الضغط عليها</CardTitle>
                <Award className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                {topClickedProducts.length > 0 ? (
                  <div className="space-y-2">
                    {topClickedProducts.map((p, i) => (
                      <div key={p.title + i} className="flex items-center justify-between text-sm">
                        <span className="truncate">{i + 1}. {p.title}</span>
                        <Badge variant="outline">{p.count} ضغطة</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">أكثر منتجات أُضيفت للسلة</CardTitle>
                <ShoppingCart className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                {topCartProducts.length > 0 ? (
                  <div className="space-y-2">
                    {topCartProducts.map((p, i) => (
                      <div key={p.title + i} className="flex items-center justify-between text-sm">
                        <span className="truncate">{i + 1}. {p.title}</span>
                        <Badge variant="outline">{p.count} مرة</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── الـ Charts ── */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle>الزيارات والزوار (آخر 30 يوم)</CardTitle>
              </CardHeader>
              <CardContent>
                {last30Days.every(d => d.زيارات === 0) ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                    لا توجد زيارات في آخر 30 يوم
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <AreaChart data={last30Days} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="visitsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={4} />
                      <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area type="monotone" dataKey="زيارات" stroke="hsl(var(--chart-1))" fill="url(#visitsGradient)" strokeWidth={2} />
                      <Area type="monotone" dataKey="زوار" stroke="hsl(var(--chart-2))" fillOpacity={0} strokeWidth={2} />
                    </AreaChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle>إضافات السلة (آخر 30 يوم)</CardTitle>
              </CardHeader>
              <CardContent>
                {last30Days.every(d => d.اضافات_للسلة === 0) ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                    لا توجد إضافات للسلة في آخر 30 يوم
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart data={last30Days} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={4} />
                      <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="اضافات_للسلة" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── جدول آخر الزوار ── */}
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">آخر الزوار</CardTitle>
            </CardHeader>
            <CardContent>
              {pageViews.length === 0 ? (
                <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
              ) : (
                <div className="space-y-2">
                  {pageViews.slice(0, 10).map((e, i) => (
                    <div key={e.id} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground text-xs">{i + 1}.</span>
                        <span className="font-medium">{e.user_name ?? 'زائر مجهول'}</span>
                      </div>
                      <div className="flex items-center gap-3 text-muted-foreground text-xs">
                        <span className="hidden sm:block">{e.page_path}</span>
                        <span>{formatDateTime(e.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
