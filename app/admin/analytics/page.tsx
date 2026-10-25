'use client'

import { useState, useMemo, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, AreaChart, Area, CartesianGrid } from 'recharts'
import {
  Eye, MousePointerClick, ShoppingCart, Users, TrendingUp, TrendingDown, Award, MapPin, Calendar,
  RotateCcw, Clock, UserPlus, UserCheck, ChevronDown,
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
  country: string | null
  city: string | null
  device: string | null
  source: string | null
  created_at: string
}

// ✅ مفتاح الزائر: لو مسجل دخول بنستخدم الـ user_id (فيتعد مرة واحدة حتى لو
// دخل من أكتر من جهاز أو متصفح)، ولو ضيف بنستخدم الـ session_id بتاع متصفحه
const visitorKey = (e: { user_id: string | null; session_id: string }) => e.user_id ?? e.session_id

// اسم مفهوم للصفحة
function pageLabel(path: string | null) {
  if (!path || path === '/') return 'الصفحة الرئيسية'
  if (path.startsWith('/shop/')) return 'صفحة منتج'
  const names: Record<string, string> = {
    '/shop': 'المتجر',
    '/checkout': 'إتمام الطلب',
    '/about': 'من نحن',
    '/contact-us': 'تواصل معنا',
    '/custom-order': 'طلب مخصص',
    '/my-custom-orders': 'طلباتي المخصصة',
    '/track-order': 'تتبع الطلب',
    '/profile': 'الملف الشخصي',
    '/blog': 'المدونة',
    '/signin': 'تسجيل الدخول',
    '/signup': 'إنشاء حساب',
    '/privacy-policy': 'سياسة الخصوصية',
    '/return-policy': 'سياسة الاسترجاع',
  }
  if (names[path]) return names[path]
  if (path.startsWith('/blog/')) return 'مقال في المدونة'
  return path
}

function formatGap(ms: number) {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s} ث`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} د ${s % 60} ث`
  return `${Math.floor(m / 60)} س ${m % 60} د`
}

// بيعدّ القيم ويرجّع الأكتر تكرارًا (القيم الفاضية بتتسمى "غير معروف")
function topCounts(values: (string | null)[], limit = 8) {
  const map: Record<string, number> = {}
  values.forEach(v => {
    const key = v ?? 'غير معروف'
    map[key] = (map[key] || 0) + 1
  })
  return Object.entries(map)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export default function AnalyticsPage() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedVisitor, setExpandedVisitor] = useState<string | null>(null)

  // ✅ date range — في أول الصفحة يأثر على كل الإحصائيات
  const defaultFrom = new Date()
  defaultFrom.setDate(defaultFrom.getDate() - 29)
  const [dateFrom, setDateFrom] = useState(defaultFrom.toISOString().split('T')[0])
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0])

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

  const formatTime = (dateStr: string) =>
    new Date(dateStr).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  // ✅ فلترة كل الأحداث حسب الفترة المختارة
  const filteredEvents = useMemo(() => {
    const from = new Date(dateFrom)
    from.setHours(0, 0, 0, 0)
    const to = new Date(dateTo)
    to.setHours(23, 59, 59, 999)
    return events.filter(e => {
      const d = new Date(e.created_at)
      return d >= from && d <= to
    })
  }, [events, dateFrom, dateTo])

  const pageViews = useMemo(() => filteredEvents.filter(e => e.event_type === 'page_view'), [filteredEvents])
  const productClicks = useMemo(() => filteredEvents.filter(e => e.event_type === 'product_click'), [filteredEvents])
  const addToCartClicks = useMemo(() => filteredEvents.filter(e => e.event_type === 'add_to_cart'), [filteredEvents])

  const totalVisits = pageViews.length
  const loggedInVisits = useMemo(() => pageViews.filter(e => e.user_name !== null).length, [pageViews])
  const guestVisits = useMemo(() => pageViews.filter(e => e.user_name === null).length, [pageViews])

  const uniqueVisitors = useMemo(
    () => new Set(pageViews.map(visitorKey)).size,
    [pageViews]
  )
  const totalProductClicks = productClicks.length
  const totalAddToCart = addToCartClicks.length

  const conversionRate = uniqueVisitors > 0
    ? Math.round((new Set(addToCartClicks.map(visitorKey)).size / uniqueVisitors) * 100)
    : 0

  const todayStr = new Date().toISOString().split('T')[0]
  const isToday = (dateStr: string) => dateStr.startsWith(todayStr)

  // إحصائيات اليوم دايماً من كل الأحداث مش المفلترة
  const allPageViews = useMemo(() => events.filter(e => e.event_type === 'page_view'), [events])
  const allProductClicks = useMemo(() => events.filter(e => e.event_type === 'product_click'), [events])
  const allAddToCart = useMemo(() => events.filter(e => e.event_type === 'add_to_cart'), [events])

  const todayVisits = allPageViews.filter(e => isToday(e.created_at)).length
  const todayUniqueVisitors = new Set(
    allPageViews.filter(e => isToday(e.created_at)).map(visitorKey)
  ).size
  const todayProductClicks = allProductClicks.filter(e => isToday(e.created_at)).length
  const todayAddToCart = allAddToCart.filter(e => isToday(e.created_at)).length

  // ════════════════════════════════════════════════════════════════════
  // ✅ إحصائيات الشهر الحالي — بتتصفر لوحدها أول كل شهر لأنها بتتحسب
  // من أول يوم في الشهر الحالي لحد دلوقتي، مش من رقم مخزّن بيتصفّر يدويًا
  // ════════════════════════════════════════════════════════════════════
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
  const monthLabel = now.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })

  const monthPageViews = useMemo(
    () => allPageViews.filter(e => new Date(e.created_at) >= monthStart),
    [allPageViews]
  )
  const prevMonthPageViews = useMemo(
    () => allPageViews.filter(e => {
      const d = new Date(e.created_at)
      return d >= prevMonthStart && d <= prevMonthEnd
    }),
    [allPageViews]
  )
  const monthProductClicksList = useMemo(
    () => allProductClicks.filter(e => new Date(e.created_at) >= monthStart),
    [allProductClicks]
  )
  const monthAddToCartList = useMemo(
    () => allAddToCart.filter(e => new Date(e.created_at) >= monthStart),
    [allAddToCart]
  )

  const monthVisits = monthPageViews.length
  const prevMonthVisits = prevMonthPageViews.length
  const monthUniqueVisitors = new Set(monthPageViews.map(visitorKey)).size
  const prevMonthUniqueVisitors = new Set(prevMonthPageViews.map(visitorKey)).size
  const monthProductClicks = monthProductClicksList.length
  const monthAddToCart = monthAddToCartList.length

  // نسبة النمو مقارنة بالشهر اللي فات (لو مفيش بيانات للشهر اللي فات، بنعتبرها 100% لو فيه زيارات دلوقتي)
  const calcGrowth = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0
    return Math.round(((current - previous) / previous) * 100)
  }
  const visitsGrowth = calcGrowth(monthVisits, prevMonthVisits)
  const uniqueGrowth = calcGrowth(monthUniqueVisitors, prevMonthUniqueVisitors)

  // ✅ زوار جدد مقابل عائدين — بنستخدم إن الـ session_id متخزن في localStorage
  // عند الزائر (مش بيتصفر بين الزيارات)، فلو ظهر قبل بداية الشهر يبقى "عائد"
  const sessionsBeforeThisMonth = useMemo(
    () => new Set(allPageViews.filter(e => new Date(e.created_at) < monthStart).map(visitorKey)),
    [allPageViews]
  )
  const monthSessionIds = useMemo(() => new Set(monthPageViews.map(visitorKey)), [monthPageViews])
  const returningVisitors = useMemo(
    () => [...monthSessionIds].filter(id => sessionsBeforeThisMonth.has(id)).length,
    [monthSessionIds, sessionsBeforeThisMonth]
  )
  const newVisitors = monthSessionIds.size - returningVisitors

  // ✅ أكتر ساعة بيدخل فيها الزوار الموقع الشهر ده
  const busiestHour = useMemo(() => {
    const hourCounts: Record<number, number> = {}
    monthPageViews.forEach(e => {
      const h = new Date(e.created_at).getHours()
      hourCounts[h] = (hourCounts[h] || 0) + 1
    })
    const sorted = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])
    if (sorted.length === 0) return null
    const hour = parseInt(sorted[0][0])
    const period = hour >= 12 ? 'م' : 'ص'
    const hour12 = hour % 12 === 0 ? 12 : hour % 12
    return `${hour12}:00 ${period}`
  }, [monthPageViews])

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const daysElapsed = now.getDate()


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

  // ✅ زيارات لكل صفحة — مفلترة بالتاريخ
  const visitsByPage = useMemo(() => {
    const map: Record<string, { path: string; total: number; unique: Set<string> }> = {}
    pageViews.forEach(e => {
      const path = e.page_path || '/'
      if (!map[path]) map[path] = { path, total: 0, unique: new Set() }
      map[path].total++
      map[path].unique.add(visitorKey(e))
    })
    return Object.values(map)
      .map(p => ({ path: p.path, total: p.total, unique: p.unique.size }))
      .sort((a, b) => b.total - a.total)
  }, [pageViews])

  // ✅ زائر = جلسة واحدة (session_id) — بنجمع كل زياراتها في سطر واحد
  // الأحداث مرتبة من الأحدث للأقدم، فأول حدث للجلسة هو آخر نشاط ليها.
  // لو الزائر سجّل دخول في أي لحظة، اسمه بيظهر على كل زياراته.
  const sessionInfo = useMemo(() => {
    const map = new Map<string, {
      name: string | null
      place: string | null
      device: string | null
      source: string | null
      pages: number
      lastSeen: string
      lastPath: string | null
    }>()

    pageViews.forEach(e => {
      const place = [e.city, e.country].filter(Boolean).join('، ') || null
      const cur = map.get(visitorKey(e))
      if (!cur) {
        map.set(visitorKey(e), {
          name: e.user_name,
          place,
          device: e.device,
          source: e.source,
          pages: 1,
          lastSeen: e.created_at,
          lastPath: e.page_path,
        })
      } else {
        cur.pages++
        cur.name = cur.name ?? e.user_name
        cur.place = cur.place ?? place
        cur.device = cur.device ?? e.device
        cur.source = cur.source ?? e.source
      }
    })

    return [...map.entries()].map(([id, v]) => ({ id, ...v }))
  }, [pageViews])

  // ✅ رحلة كل زائر: كل أحداثه (صفحات، ضغط على منتجات، إضافة للسلة) بالترتيب الزمني
  const journeyByVisitor = useMemo(() => {
    const map = new Map<string, AnalyticsEvent[]>()
    filteredEvents.forEach(e => {
      const key = visitorKey(e)
      const list = map.get(key)
      if (list) list.push(e)
      else map.set(key, [e])
    })
    map.forEach(list =>
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    )
    return map
  }, [filteredEvents])

  const visitorsByLocation = useMemo(() => topCounts(sessionInfo.map(s => s.place)), [sessionInfo])
  const visitorsBySource = useMemo(() => topCounts(sessionInfo.map(s => s.source)), [sessionInfo])

  // ✅ بيانات الـ charts — مفلترة بالتاريخ
  const chartData = useMemo(() => {
    const from = new Date(dateFrom)
    const to = new Date(dateTo)
    to.setHours(23, 59, 59)

    const days: { day: string; زيارات: number; زوار: number; اضافات_للسلة: number }[] = []
    const current = new Date(from)

    while (current <= to) {
      const dateStr = current.toISOString().split('T')[0]
      const dayViews = pageViews.filter(e => e.created_at.startsWith(dateStr))
      const dayUniqueVisitors = new Set(dayViews.map(visitorKey)).size
      const dayCartClicks = addToCartClicks.filter(e => e.created_at.startsWith(dateStr)).length

      days.push({
        day: current.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }),
        زيارات: dayViews.length,
        زوار: dayUniqueVisitors,
        اضافات_للسلة: dayCartClicks,
      })

      current.setDate(current.getDate() + 1)
    }

    return days
  }, [pageViews, addToCartClicks, dateFrom, dateTo])

  const chartConfig = {
    زيارات: { label: 'الزيارات', color: 'hsl(var(--chart-1))' },
    زوار: { label: 'زوار مختلفين', color: 'hsl(var(--chart-2))' },
    اضافات_للسلة: { label: 'إضافات للسلة', color: 'hsl(var(--chart-3))' },
    count: { label: 'العدد', color: 'hsl(var(--chart-1))' },
  }

  return (
    <div className="space-y-6">

      {/* ── العنوان + date picker في الأعلى ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">إحصائيات الزيارات والتفاعل</h1>
          <p className="text-muted-foreground">تتبع عدد الزوار والضغطات على المنتجات وأزرار السلة</p>
        </div>

        {/* ✅ date picker — يأثر على كل الصفحة */}
        <div className="flex items-center gap-2 bg-muted/40 border rounded-lg px-3 py-2">
          <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="text-xs bg-transparent border-none outline-none"
          />
          <span className="text-xs text-muted-foreground">—</span>
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="text-xs bg-transparent border-none outline-none"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">جاري تحميل الإحصائيات...</p>
      ) : (
        <>
          {/* ── إحصائيات اليوم — دايماً اليوم الحالي ── */}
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

          {/* ── إحصائيات الشهر الحالي — بتتصفر لوحدها أول كل شهر ── */}
          <div className="border border-primary/20 rounded-xl p-4 bg-gradient-to-br from-primary/5 to-transparent">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-primary" />
                <h2 className="font-semibold text-sm">إحصائيات شهر {monthLabel}</h2>
              </div>
              <Badge variant="outline" className="text-xs">
                يوم {daysElapsed} من {daysInMonth} — هيتصفر تلقائي أول الشهر الجاي
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{monthVisits}</p>
                <p className="text-xs text-muted-foreground">إجمالي الزيارات</p>
                <div className={`flex items-center justify-center gap-1 text-xs mt-1 ${visitsGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {visitsGrowth >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {Math.abs(visitsGrowth)}% عن الشهر اللي فات
                </div>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold">{monthUniqueVisitors}</p>
                <p className="text-xs text-muted-foreground">زوار مختلفين</p>
                <div className={`flex items-center justify-center gap-1 text-xs mt-1 ${uniqueGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {uniqueGrowth >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {Math.abs(uniqueGrowth)}% عن الشهر اللي فات
                </div>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{monthProductClicks}</p>
                <p className="text-xs text-muted-foreground">ضغطات منتجات</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{monthAddToCart}</p>
                <p className="text-xs text-muted-foreground">إضافات للسلة</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm">
                <UserPlus className="h-4 w-4 text-green-600 shrink-0" />
                <span className="text-muted-foreground">زوار جدد:</span>
                <span className="font-semibold">{newVisitors}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-blue-600 shrink-0" />
                <span className="text-muted-foreground">زوار عائدين:</span>
                <span className="font-semibold">{returningVisitors}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-primary shrink-0" />
                <span className="text-muted-foreground">أكتر وقت زحمة:</span>
                <span className="font-semibold" dir="ltr">{busiestHour ?? '—'}</span>
              </div>
            </div>
          </div>

          {/* ── الإحصائيات الكلية — مفلترة بالتاريخ ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي الزيارات</CardTitle>
                <Eye className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalVisits}</div>
                <p className="text-xs text-muted-foreground mt-1">في الفترة المحددة</p>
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
                <CardTitle>الزيارات والزوار</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.every(d => d.زيارات === 0) ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                    لا توجد زيارات في هذه الفترة
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="visitsGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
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
                <CardTitle>إضافات السلة</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.every(d => d.اضافات_للسلة === 0) ? (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                    لا توجد إضافات للسلة في هذه الفترة
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="اضافات_للسلة" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── جدول زيارات لكل صفحة ── */}
          <Card className="border-primary/10">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">الزيارات لكل صفحة</CardTitle>
              <MapPin className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {visitsByPage.length === 0 ? (
                <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground text-xs">
                        <th className="text-right pb-2 font-medium">#</th>
                        <th className="text-right pb-2 font-medium">الصفحة</th>
                        <th className="text-center pb-2 font-medium">إجمالي الزيارات</th>
                        <th className="text-center pb-2 font-medium">زوار مختلفين</th>
                        <th className="text-center pb-2 font-medium">النسبة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visitsByPage.map((row, i) => (
                        <tr key={row.path} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="py-2 text-muted-foreground text-xs">{i + 1}</td>
                          <td className="py-2 font-mono text-xs">{row.path}</td>
                          <td className="py-2 text-center">
                            <Badge variant="outline">{row.total}</Badge>
                          </td>
                          <td className="py-2 text-center">
                            <Badge variant="secondary">{row.unique}</Badge>
                          </td>
                          <td className="py-2 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <div className="h-1.5 bg-muted rounded-full w-16 overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full"
                                  style={{ width: `${totalVisits > 0 ? Math.round((row.total / totalVisits) * 100) : 0}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {totalVisits > 0 ? Math.round((row.total / totalVisits) * 100) : 0}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── الزوار حسب المكان والمصدر ── */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  الزوار حسب المكان
                </CardTitle>
              </CardHeader>
              <CardContent>
                {visitorsByLocation.length === 0 ? (
                  <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
                ) : (
                  <div className="space-y-3">
                    {visitorsByLocation.map(row => (
                      <div key={row.label} className="flex items-center justify-between text-sm">
                        <span>{row.label}</span>
                        <Badge variant="secondary">{row.count} زائر</Badge>
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground mt-4">
                  المكان تقريبي ويظهر للزيارات الجديدة فقط.
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  الزوار حسب المصدر
                </CardTitle>
              </CardHeader>
              <CardContent>
                {visitorsBySource.length === 0 ? (
                  <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
                ) : (
                  <div className="space-y-3">
                    {visitorsBySource.map(row => (
                      <div key={row.label} className="flex items-center justify-between text-sm">
                        <span>{row.label}</span>
                        <Badge variant="secondary">{row.count} زائر</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── آخر الزوار (كل زائر في سطر) ── */}
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">آخر الزوار</CardTitle>
            </CardHeader>
            <CardContent>
              {sessionInfo.length === 0 ? (
                <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
              ) : (
                <div className="space-y-3">
                  {sessionInfo.slice(0, 20).map((v, i) => {
                    const isOpen = expandedVisitor === v.id
                    const journey = journeyByVisitor.get(v.id) ?? []
                    const first = journey[0]
                    const last = journey[journey.length - 1]
                    const stayMs = first && last
                      ? new Date(last.created_at).getTime() - new Date(first.created_at).getTime()
                      : 0
                    const clicks = journey.filter(e => e.event_type === 'product_click').length
                    const carts = journey.filter(e => e.event_type === 'add_to_cart').length

                    return (
                      <div key={v.id} className="border-b pb-3 last:border-0">
                        <button
                          type="button"
                          onClick={() => setExpandedVisitor(isOpen ? null : v.id)}
                          className="w-full text-right flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm hover:bg-muted/40 rounded-md p-2 -m-2 transition-colors"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <ChevronDown
                              className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            />
                            <span className="text-muted-foreground text-xs">{i + 1}.</span>
                            <span className="font-medium">
                              {v.name ?? `زائر #${v.id.slice(0, 4).toUpperCase()}`}
                            </span>
                            {v.name ? (
                              <Badge className="text-[10px]">مسجل</Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px]">غير مسجل</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-x-3 gap-y-1 text-muted-foreground text-xs flex-wrap">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {v.place ?? 'مكان غير معروف'}
                            </span>
                            <span>{v.device ?? 'جهاز غير معروف'}</span>
                            <span>{v.source ?? 'مصدر غير معروف'}</span>
                            <span>{v.pages} صفحة</span>
                            <span>{formatDateTime(v.lastSeen)}</span>
                          </div>
                        </button>

                        {isOpen && (
                          <div className="mt-4 mr-2 sm:mr-6 rounded-lg bg-muted/30 p-4 space-y-4">
                            {/* ملخص الرحلة */}
                            <div className="flex flex-wrap gap-2 text-xs">
                              <Badge variant="outline">{v.pages} صفحة</Badge>
                              <Badge variant="outline">{clicks} ضغطة على منتج</Badge>
                              <Badge variant="outline">{carts} إضافة للسلة</Badge>
                              <Badge variant="outline">مدة التصفح: {stayMs > 0 ? formatGap(stayMs) : 'أقل من ثانية'}</Badge>
                            </div>

                            {/* خط زمني للحركة */}
                            <ol className="relative border-r-2 border-primary/20 pr-4 space-y-3">
                              {journey.map((e, idx) => {
                                const prev = idx > 0 ? journey[idx - 1] : null
                                const gap = prev
                                  ? new Date(e.created_at).getTime() - new Date(prev.created_at).getTime()
                                  : null
                                const Icon =
                                  e.event_type === 'page_view' ? Eye
                                  : e.event_type === 'product_click' ? MousePointerClick
                                  : ShoppingCart

                                let text = ''
                                if (e.event_type === 'page_view') {
                                  text = `فتح: ${pageLabel(e.page_path)}`
                                } else if (e.event_type === 'product_click') {
                                  text = `ضغط على منتج: ${e.product_title ?? e.product_id ?? ''}`
                                } else {
                                  text = `أضاف للسلة: ${e.product_title ?? e.product_id ?? ''}`
                                }

                                return (
                                  <li key={e.id} className="relative text-sm">
                                    <span className="absolute -right-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-background border border-primary/40">
                                      <Icon className="h-2.5 w-2.5 text-primary" />
                                    </span>
                                    <div className="flex items-center justify-between gap-3 flex-wrap">
                                      <span>{text}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {formatTime(e.created_at)}
                                        {gap !== null && ` • بعد ${formatGap(gap)}`}
                                      </span>
                                    </div>
                                    {e.event_type === 'page_view' && e.page_path && e.page_path !== '/' && (
                                      <span className="text-[11px] text-muted-foreground font-mono">{e.page_path}</span>
                                    )}
                                  </li>
                                )
                              })}
                            </ol>
                            <p className="text-[11px] text-muted-foreground">
                              الرحلة بتظهر ضمن الفترة المختارة في فلتر التاريخ.
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
