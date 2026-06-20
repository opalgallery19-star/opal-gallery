'use client'

import { useState, useMemo, useEffect } from 'react'
import { supabase } from '@/lib/supabase'             // ✅ المنتجات والطلبات بقت كلهم من Supabase مباشرة
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, AreaChart, Area, CartesianGrid } from 'recharts'
import {
  DollarSign, Package, ShoppingCart, TrendingUp, TrendingDown,
  Calendar, Award, Users, XCircle, Target, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { ORDER_STATUS_AR } from '@/lib/types'

// ================================================================
// ✅ نوع الطلب مطابق لبنية جدول orders الحقيقية في Supabase
// ================================================================
type SupabaseOrderItem = {
  productId: string
  productTitle: string
  productImage?: string
  quantity: number
  price: number
}

type SupabaseOrder = {
  id: number
  created_at: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'approved'
  transaction_id: string | null
  payment_method: string
  total_amount: number
  items: SupabaseOrderItem[]
  shipping_address: string | null
  customer_name: string
  customer_email: string
  user_id: string
}

export default function AdminDashboard() {
  // ── المنتجات من Supabase ───────────────────────────────────────
  const [products, setProducts] = useState<any[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)

  // ── ✅ الطلبات بقت من Supabase مباشرة بدل الـ Zustand store ────
  const [orders, setOrders] = useState<SupabaseOrder[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)

  // ── State لفلتر التاريخ ────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  )
  const [compareDate, setCompareDate] = useState<string>('')
  const [showCompare, setShowCompare] = useState(false)

  // ================================================================
  // Fetch Products from Supabase
  // ================================================================
  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')

      if (error) {
        console.error('Failed to fetch products:', error)
        setLoadingProducts(false)
        return
      }

      const mapped = (data || []).map(p => ({
        ...p,
        categoryAr: p.category_ar || '',
        createdAt: p.created_at,
      }))

      setProducts(mapped)
      setLoadingProducts(false)
    }

    fetchProducts()
  }, [])

  // ================================================================
  // ✅ Fetch Orders from Supabase
  // ================================================================
  useEffect(() => {
    const fetchOrders = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Failed to fetch orders:', error)
        setLoadingOrders(false)
        return
      }

      setOrders(data || [])
      setLoadingOrders(false)
    }

    fetchOrders()
  }, [])

  // ── تنسيق السعر بالجنيه المصري ────────────────────────────────
  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: 0 }).format(price)

  // ── تنسيق التاريخ بالعربي ──────────────────────────────────────
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

  // ================================================================
  // Helper: جيب الطلبات اللي اتعملت في يوم معين
  // ================================================================
  const getOrdersForDate = (dateStr: string) => {
    const start = new Date(dateStr)
    start.setHours(0, 0, 0, 0)
    const end = new Date(dateStr)
    end.setHours(23, 59, 59, 999)
    return orders.filter(o => {
      const d = new Date(o.created_at)
      return d >= start && d <= end
    })
  }

  // ================================================================
  // إحصائيات اليوم الحالي
  // ================================================================
  const todayStr = new Date().toISOString().split('T')[0]
  const todayOrders = getOrdersForDate(todayStr)
  const todaySales = todayOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total_amount, 0)
  const todayCancelled = todayOrders.filter(o => o.status === 'cancelled').length

  // ================================================================
  // إحصائيات التاريخ المختار
  // ================================================================
  const selectedOrders = useMemo(() => getOrdersForDate(selectedDate), [selectedDate, orders])
  const selectedSales = selectedOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total_amount, 0)
  const selectedCancelled = selectedOrders.filter(o => o.status === 'cancelled').length
  const selectedAvgOrder = selectedOrders.length > 0
    ? selectedSales / Math.max(1, selectedOrders.filter(o => o.status !== 'cancelled').length)
    : 0

  // ================================================================
  // إحصائيات تاريخ المقارنة
  // ================================================================
  const compareOrders = useMemo(() => compareDate ? getOrdersForDate(compareDate) : [], [compareDate, orders])
  const compareSales = compareOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total_amount, 0)

  const salesDiff = compareDate && compareSales > 0
    ? Math.round(((selectedSales - compareSales) / compareSales) * 100)
    : null

  // ================================================================
  // الإحصائيات الكلية (كل الوقت)
  // ================================================================
  const totalSales = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total_amount, 0)

  const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0)
  const lowStockProducts = products.filter(p => p.stock > 0 && p.stock <= 2).length
  const outOfStockProducts = products.filter(p => p.stock === 0).length

  const avgOrderValue = orders.length > 0
    ? totalSales / Math.max(1, orders.filter(o => o.status !== 'cancelled').length)
    : 0
  const cancellationRate = orders.length > 0
    ? Math.round((orders.filter(o => o.status === 'cancelled').length / orders.length) * 100)
    : 0

  // ================================================================
  // أكثر منتج مبيعاً
  // ================================================================
  const productSales: Record<string, { title: string; count: number; revenue: number }> = {}
  orders.filter(o => o.status !== 'cancelled').forEach(order => {
    (order.items || []).forEach(item => {
      if (!productSales[item.productId]) {
        productSales[item.productId] = { title: item.productTitle, count: 0, revenue: 0 }
      }
      productSales[item.productId].count += item.quantity
      productSales[item.productId].revenue += item.price * item.quantity
    })
  })
  const bestProduct = Object.values(productSales).sort((a, b) => b.revenue - a.revenue)[0]

  // ================================================================
  // أفضل عميل (أكتر واحد صرف)
  // ================================================================
  const customerSpend: Record<string, { name: string; total: number; orders: number }> = {}
  orders.filter(o => o.status !== 'cancelled').forEach(o => {
    if (!customerSpend[o.user_id]) customerSpend[o.user_id] = { name: o.customer_name, total: 0, orders: 0 }
    customerSpend[o.user_id].total += o.total_amount
    customerSpend[o.user_id].orders++
  })
  const bestCustomer = Object.values(customerSpend).sort((a, b) => b.total - a.total)[0]

  // ================================================================
  // مقارنة الشهر الحالي بالشهر اللي فات
  // ================================================================
  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  const thisMonthSales = orders
    .filter(o => new Date(o.created_at) >= thisMonthStart && o.status !== 'cancelled')
    .reduce((s, o) => s + o.total_amount, 0)
  const lastMonthSales = orders
    .filter(o => { const d = new Date(o.created_at); return d >= lastMonthStart && d <= lastMonthEnd && o.status !== 'cancelled' })
    .reduce((s, o) => s + o.total_amount, 0)
  const salesGrowth = lastMonthSales > 0
    ? Math.round(((thisMonthSales - lastMonthSales) / lastMonthSales) * 100)
    : thisMonthSales > 0 ? 100 : 0

  // ================================================================
  // بيانات الـ chart — آخر 30 يوم
  // ================================================================
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (29 - i))
    const dateStr = date.toISOString().split('T')[0]
    const dayOrders = getOrdersForDate(dateStr).filter(o => o.status !== 'cancelled')
    return {
      day: date.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }),
      sales: dayOrders.reduce((s, o) => s + o.total_amount, 0),
      orders: dayOrders.length,
    }
  })

  // ================================================================
  // توزيع المنتجات على التصنيفات
  // ================================================================
  const categoryData = products.reduce<{ category: string; count: number }[]>((acc, product) => {
    const existing = acc.find(c => c.category === product.categoryAr)
    if (existing) existing.count++
    else acc.push({ category: product.categoryAr, count: 1 })
    return acc
  }, [])

  // ================================================================
  // توزيع طرق الدفع
  // ================================================================
  const paymentData = orders.reduce((acc, o) => {
    const method = o.payment_method || 'غير محدد'
    const existing = acc.find(p => p.method === method)
    if (existing) existing.count++
    else acc.push({ method, count: 1 })
    return acc
  }, [] as { method: string; count: number }[])

  const chartConfig = {
    sales: { label: 'المبيعات', color: 'hsl(var(--chart-1))' },
    orders: { label: 'الطلبات', color: 'hsl(var(--chart-2))' },
    count: { label: 'العدد', color: 'hsl(var(--chart-1))' },
  }

  // ================================================================
  // Render
  // ================================================================
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">لوحة التحكم</h1>
        <p className="text-muted-foreground">مرحباً بك في لوحة تحكم opal gallery</p>
      </div>

      {/* ── إحصائيات اليوم الحالي (live) ── */}
      <div className="border border-primary/20 rounded-xl p-4 bg-primary/5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <h2 className="font-semibold text-sm">إحصائيات اليوم — {formatDate(todayStr)}</h2>
        </div>
        {loadingOrders ? (
          <p className="text-sm text-muted-foreground">جاري تحميل الطلبات...</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{formatPrice(todaySales)}</p>
              <p className="text-xs text-muted-foreground">مبيعات اليوم</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{todayOrders.length}</p>
              <p className="text-xs text-muted-foreground">طلبات اليوم</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-500">{todayCancelled}</p>
              <p className="text-xs text-muted-foreground">ملغية اليوم</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{todayOrders.length - todayCancelled}</p>
              <p className="text-xs text-muted-foreground">ناجحة اليوم</p>
            </div>
          </div>
        )}
      </div>

      {/* ── الإحصائيات الكلية (4 كروت) ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* إجمالي المبيعات */}
        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي المبيعات</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(totalSales)}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
              {salesGrowth >= 0
                ? <ArrowUpRight className="h-3 w-3 text-green-500" />
                : <ArrowDownRight className="h-3 w-3 text-red-500" />}
              <span className={salesGrowth >= 0 ? 'text-green-500' : 'text-red-500'}>
                {salesGrowth >= 0 ? '+' : ''}{salesGrowth}%
              </span>
              من الشهر الماضي
            </p>
          </CardContent>
        </Card>

        {/* متوسط قيمة الطلب */}
        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">متوسط قيمة الطلب</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(avgOrderValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">{orders.length} طلب إجمالي</p>
          </CardContent>
        </Card>

        {/* نسبة الإلغاء */}
        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">نسبة الإلغاء</CardTitle>
            <XCircle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${cancellationRate > 20 ? 'text-red-500' : cancellationRate > 10 ? 'text-orange-500' : 'text-green-600'}`}>
              {cancellationRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {orders.filter(o => o.status === 'cancelled').length} طلب ملغي
            </p>
          </CardContent>
        </Card>

        {/* المخزون */}
        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">المخزون</CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loadingProducts ? (
              <p className="text-sm text-muted-foreground">جاري التحميل...</p>
            ) : (
              <>
                <div className="text-2xl font-bold">{totalStock}</div>
                <p className="text-xs mt-1 space-x-2">
                  {outOfStockProducts > 0 && <span className="text-red-500">{outOfStockProducts} نفذ </span>}
                  {lowStockProducts > 0 && <span className="text-orange-500">{lowStockProducts} قارب النفاد</span>}
                  {outOfStockProducts === 0 && lowStockProducts === 0 && <span className="text-green-600">المخزون ممتاز</span>}
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── أفضل منتج وأفضل عميل ── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">أكثر منتج مبيعاً</CardTitle>
            <Award className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            {bestProduct ? (
              <>
                <p className="font-bold text-lg truncate">{bestProduct.title}</p>
                <div className="flex gap-4 mt-1">
                  <span className="text-xs text-muted-foreground">{bestProduct.count} قطعة مباعة</span>
                  <span className="text-xs text-primary font-medium">{formatPrice(bestProduct.revenue)}</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">لا توجد مبيعات بعد</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">أفضل عميل</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            {bestCustomer ? (
              <>
                <p className="font-bold text-lg truncate">{bestCustomer.name}</p>
                <div className="flex gap-4 mt-1">
                  <span className="text-xs text-muted-foreground">{bestCustomer.orders} طلب</span>
                  <span className="text-xs text-primary font-medium">{formatPrice(bestCustomer.total)}</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">لا توجد بيانات بعد</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── فلتر التاريخ والمقارنة ── */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            تحليل يوم محدد
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <Label>اختر التاريخ</Label>
              <Input type="date" value={selectedDate} max={todayStr} onChange={(e) => setSelectedDate(e.target.value)} className="w-48" />
            </div>
            <Button variant="outline" size="sm" onClick={() => setShowCompare(!showCompare)}>
              {showCompare ? 'إلغاء المقارنة' : 'قارن مع يوم آخر'}
            </Button>
            {showCompare && (
              <div className="space-y-1">
                <Label>تاريخ المقارنة</Label>
                <Input type="date" value={compareDate} max={todayStr} onChange={(e) => setCompareDate(e.target.value)} className="w-48" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg">
            <div className="text-center">
              <p className="text-xl font-bold text-primary">{formatPrice(selectedSales)}</p>
              <p className="text-xs text-muted-foreground">المبيعات</p>
              {salesDiff !== null && (
                <Badge variant={salesDiff >= 0 ? 'default' : 'destructive'} className="text-xs mt-1">
                  {salesDiff >= 0 ? '+' : ''}{salesDiff}%
                </Badge>
              )}
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{selectedOrders.length}</p>
              <p className="text-xs text-muted-foreground">طلبات</p>
              {showCompare && compareDate && (
                <p className="text-xs text-muted-foreground mt-1">vs {compareOrders.length}</p>
              )}
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-orange-500">{selectedCancelled}</p>
              <p className="text-xs text-muted-foreground">ملغية</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{formatPrice(selectedAvgOrder || 0)}</p>
              <p className="text-xs text-muted-foreground">متوسط الطلب</p>
            </div>
          </div>

          {showCompare && compareDate && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="text-center">
                <p className="text-xl font-bold text-blue-600">{formatPrice(compareSales)}</p>
                <p className="text-xs text-muted-foreground">مبيعات {formatDate(compareDate)}</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-blue-600">{compareOrders.length}</p>
                <p className="text-xs text-muted-foreground">طلبات</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-blue-600">{compareOrders.filter(o => o.status === 'cancelled').length}</p>
                <p className="text-xs text-muted-foreground">ملغية</p>
              </div>
              <div className="text-center">
                <p className={`text-xl font-bold ${salesDiff && salesDiff >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {salesDiff !== null ? `${salesDiff >= 0 ? '+' : ''}${salesDiff}%` : '-'}
                </p>
                <p className="text-xs text-muted-foreground">الفرق</p>
              </div>
            </div>
          )}

          {selectedOrders.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">طلبات {formatDate(selectedDate)}</p>
              {selectedOrders.map(order => (
                <div key={order.id} className="flex items-center justify-between p-3 bg-muted/40 rounded-lg text-sm">
                  <div>
                    <p className="font-medium">{order.customer_name}</p>
                    <p className="text-xs text-muted-foreground">{(order.items || []).length} منتج — {order.payment_method}</p>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-primary">{formatPrice(order.total_amount)}</p>
                    <Badge variant={order.status === 'cancelled' ? 'destructive' : 'outline'} className="text-xs">
                      {ORDER_STATUS_AR[order.status as keyof typeof ORDER_STATUS_AR] || order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedOrders.length === 0 && !loadingOrders && (
            <p className="text-center text-muted-foreground text-sm py-4">
              لا توجد طلبات في {formatDate(selectedDate)}
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── الـ Charts ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-primary/10">
          <CardHeader>
            <CardTitle>المبيعات (آخر 30 يوم)</CardTitle>
          </CardHeader>
          <CardContent>
            {last30Days.every(d => d.sales === 0) ? (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                لا توجد مبيعات في آخر 30 يوم
              </div>
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <AreaChart data={last30Days} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={4} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Area type="monotone" dataKey="sales" stroke="hsl(var(--chart-1))" fill="url(#salesGradient)" strokeWidth={2} />
                </AreaChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/10">
          <CardHeader>
            <CardTitle>توزيع التصنيفات</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingProducts ? (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
                جاري تحميل البيانات...
              </div>
            ) : (
              <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={80} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="count" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── طرق الدفع ── */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle>طرق الدفع المستخدمة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {paymentData.map(p => (
              <div key={p.method} className="flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-full">
                <ShoppingCart className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">{p.method}</span>
                <Badge variant="outline">{p.count}</Badge>
              </div>
            ))}
            {paymentData.length === 0 && (
              <p className="text-muted-foreground text-sm">لا توجد بيانات</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── آخر الطلبات ── */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle>آخر الطلبات</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingOrders ? (
            <p className="text-center text-muted-foreground py-8">جاري تحميل الطلبات...</p>
          ) : orders.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">لا توجد طلبات بعد</p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 5).map((order) => (
                <div key={order.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <ShoppingCart className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString('ar-EG')} — {(order.items || []).length} منتج
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-primary">{formatPrice(order.total_amount)}</p>
                    <Badge variant={order.status === 'cancelled' ? 'destructive' : 'outline'} className="text-xs">
                      {ORDER_STATUS_AR[order.status as keyof typeof ORDER_STATUS_AR] || order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
