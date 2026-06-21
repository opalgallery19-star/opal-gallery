'use client'

import { useState, useMemo, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Star, Trash2, MessageSquare, TrendingUp, Search } from 'lucide-react'

// ================================================================
// نوع التقييم مطابق لجدول reviews في Supabase
// ================================================================
type SupabaseReview = {
  id: string
  product_id: string
  user_id: string | null
  user_name: string
  rating: number
  comment: string
  created_at: string
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<SupabaseReview[]>([])
  const [products, setProducts] = useState<Record<string, string>>({}) // product_id -> title
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // ================================================================
  // Fetch Reviews + Products from Supabase
  // ================================================================
  useEffect(() => {
    const fetchData = async () => {
      const [{ data: reviewsData, error: reviewsError }, { data: productsData, error: productsError }] =
        await Promise.all([
          supabase.from('reviews').select('*').order('created_at', { ascending: false }),
          supabase.from('products').select('id, title'),
        ])

      if (reviewsError) console.error('Failed to fetch reviews:', reviewsError)
      if (productsError) console.error('Failed to fetch products:', productsError)

      setReviews(reviewsData || [])

      const map: Record<string, string> = {}
      ;(productsData || []).forEach((p: any) => { map[p.id] = p.title })
      setProducts(map)

      setLoading(false)
    }

    fetchData()
  }, [])

  // ── تنسيق التاريخ بالعربي ──────────────────────────────────────
  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })

  // ================================================================
  // حذف تقييم
  // ================================================================
  const handleDelete = async (id: string) => {
    if (!confirm('متأكد عاوز تحذف التقييم ده؟')) return
    setDeletingId(id)
    const { error } = await supabase.from('reviews').delete().eq('id', id)
    if (error) {
      console.error('Failed to delete review:', error)
      alert('حصل خطأ أثناء الحذف')
    } else {
      setReviews(prev => prev.filter(r => r.id !== id))
    }
    setDeletingId(null)
  }

  // ================================================================
  // إحصائيات عامة
  // ================================================================
  const totalReviews = reviews.length
  const averageRating = totalReviews > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / totalReviews).toFixed(1)
    : '0.0'

  const ratingDistribution = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }))

  // ================================================================
  // فلترة التقييمات (بحث + تقييم)
  // ================================================================
  const filteredReviews = useMemo(() => {
    return reviews.filter(r => {
      const productTitle = products[r.product_id] || ''
      const matchesSearch = search.trim() === '' ||
        r.user_name.toLowerCase().includes(search.toLowerCase()) ||
        r.comment.toLowerCase().includes(search.toLowerCase()) ||
        productTitle.toLowerCase().includes(search.toLowerCase())
      const matchesRating = ratingFilter === null || r.rating === ratingFilter
      return matchesSearch && matchesRating
    })
  }, [reviews, products, search, ratingFilter])

  // ── عرض النجوم ──────────────────────────────────────────────────
  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/30'}`}
        />
      ))}
    </div>
  )

  // ================================================================
  // Render
  // ================================================================
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">تقييمات العملاء</h1>
        <p className="text-muted-foreground">إدارة ومراجعة تقييمات المنتجات</p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">جاري تحميل التقييمات...</p>
      ) : (
        <>
          {/* ── الإحصائيات ── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي التقييمات</CardTitle>
                <MessageSquare className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalReviews}</div>
              </CardContent>
            </Card>

            <Card className="border-primary/10">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">متوسط التقييم</CardTitle>
                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">{averageRating}</span>
                  {renderStars(Math.round(Number(averageRating)))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/10 sm:col-span-2 lg:col-span-1">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">توزيع التقييمات</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="space-y-1">
                  {ratingDistribution.map(({ star, count }) => (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-3">{star}</span>
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-400 rounded-full"
                          style={{ width: totalReviews > 0 ? `${(count / totalReviews) * 100}%` : '0%' }}
                        />
                      </div>
                      <span className="text-muted-foreground w-6 text-left">{count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── البحث والفلترة ── */}
          <Card className="border-primary/10">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث بالاسم، التعليق، أو المنتج..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pr-9"
                  />
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={ratingFilter === null ? 'default' : 'outline'}
                    onClick={() => setRatingFilter(null)}
                  >
                    الكل
                  </Button>
                  {[5, 4, 3, 2, 1].map(star => (
                    <Button
                      key={star}
                      size="sm"
                      variant={ratingFilter === star ? 'default' : 'outline'}
                      onClick={() => setRatingFilter(star)}
                      className="gap-1"
                    >
                      {star} <Star className="h-3 w-3 fill-current" />
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── قائمة التقييمات ── */}
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle>كل التقييمات ({filteredReviews.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredReviews.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">لا توجد تقييمات مطابقة</p>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map(review => (
                    <div key={review.id} className="p-4 bg-muted/40 rounded-lg space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium">{review.user_name}</p>
                            {renderStars(review.rating)}
                          </div>
                          <Badge variant="outline" className="mt-1 text-xs">
                            {products[review.product_id] || 'منتج غير معروف'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-muted-foreground">{formatDate(review.created_at)}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                            disabled={deletingId === review.id}
                            onClick={() => handleDelete(review.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{review.comment}</p>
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
