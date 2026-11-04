'use client'

// ================================================================
// Imports
// ================================================================
import { useState, useEffect, useRef, useCallback, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useCartStore, useAuthStore } from '@/lib/store'
import { DEFAULT_SIZES, DEFAULT_FRAMING, type ProductSize, type FramingOption } from '@/lib/types'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ProductCard } from '@/components/shop/product-card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { renderStyledText, stripSpans } from '@/lib/styled-text'
import { OfferCountdown } from '@/components/shop/offer-countdown'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { trackAddToCart } from '@/lib/analytics'
import {
  ShoppingCart, Share2, ArrowRight, Check, Palette,
  Ruler, Calendar, Paintbrush, User, Sun, Lightbulb,
  Moon, Frame, Eye, Star, Bell, Quote, Sparkles, ImageIcon, Upload, X, ZoomIn, ZoomOut,
  ChevronLeft, ChevronRight
} from 'lucide-react'
import { toast } from 'sonner'
// ================================================================
// Types
// ================================================================
type LightingMode = 'warm' | 'cool' | 'natural' | 'gallery'
type WallColor =
  | 'cream' | 'white' | 'gray' | 'charcoal' | 'navy'
  | 'sage' | 'olive' | 'terracotta' | 'blush' | 'beige'
type ProductImageEntry = {
  url: string
  frameId: string
}
type SupabaseReview = {
  id: string
  product_id: string
  user_id: string | null
  user_name: string
  rating: number
  comment: string
  created_at: string
}
// ✅ جديد — نوع الحجم القادم من جدول size_options في Supabase
type SupabaseSize = {
  id: string
  dimensions_ar: string
  dimensions_en: string | null
  price_modifier: number
  sort_order: number
  is_active: boolean
}
// ================================================================
// Constants
// ================================================================
const LIGHTING_MODES = [
  { id: 'warm'    as LightingMode, nameAr: 'إضاءة دافئة',     icon: <Sun className="h-4 w-4" />,       filter: 'sepia(20%) saturate(110%) brightness(105%)' },
  { id: 'cool'    as LightingMode, nameAr: 'إضاءة LED باردة', icon: <Lightbulb className="h-4 w-4" />, filter: 'saturate(95%) brightness(110%) hue-rotate(-5deg)' },
  { id: 'natural' as LightingMode, nameAr: 'ضوء طبيعي',       icon: <Moon className="h-4 w-4" />,      filter: 'none' },
  { id: 'gallery' as LightingMode, nameAr: 'إضاءة معرض',      icon: <Frame className="h-4 w-4" />,     filter: 'contrast(120%) brightness(110%)' },
]
const WALL_COLORS = [
  { id: 'cream'      as WallColor, nameAr: 'كريمي',      color: '#F5F0E8' },
  { id: 'white'      as WallColor, nameAr: 'أبيض',       color: '#FAFAFA' },
  { id: 'gray'       as WallColor, nameAr: 'رمادي فاتح', color: '#D1D5DB' },
  { id: 'charcoal'   as WallColor, nameAr: 'فحمي',       color: '#374151' },
  { id: 'navy'       as WallColor, nameAr: 'كحلي',       color: '#1E3A5F' },
  { id: 'sage'       as WallColor, nameAr: 'أخضر فاتح',  color: '#9CAF88' },
  { id: 'olive'      as WallColor, nameAr: 'زيتوني',     color: '#6B7C45' },
  { id: 'terracotta' as WallColor, nameAr: 'تراكوتا',    color: '#C26B4E' },
  { id: 'blush'      as WallColor, nameAr: 'وردي فاتح',  color: '#E8C4B8' },
  { id: 'beige'      as WallColor, nameAr: 'بيج',        color: '#C8B99A' },
]
// ✅ حجم افتراضي بدون أي تكلفة إضافية — يُستخدم لو المنتج مفيهوش أحجام محددة
const NO_SIZE: ProductSize = { id: 'no-size', dimensions: '', dimensionsAr: '', priceModifier: 0 }
// ================================================================
// Main Component
// ================================================================
export default function ProductDetailClient({ id }: { id: string }) {
  const { addItem, openCart } = useCartStore()
  const { user, isAuthenticated } = useAuthStore()
  const [product, setProduct] = useState<any>(null)
  const [relatedProducts, setRelatedProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [notFoundState, setNotFoundState] = useState(false)
  const [productImages, setProductImages] = useState<ProductImageEntry[]>([])
  const [framingOptions, setFramingOptions] = useState<FramingOption[]>(DEFAULT_FRAMING)
  // ✅ الأحجام بقت جاية ديناميكياً من Supabase حسب المنتج، ومش لازم يكون فيه حجم مختار
  const [availableSizes, setAvailableSizes] = useState<ProductSize[]>([])
  const [selectedSize, setSelectedSize] = useState<ProductSize>(NO_SIZE)
  // ✅ مفيش إطار متعلّم عليه أول ما العميل يدخل — العميل هو اللي يختار
  const [selectedFrame, setSelectedFrame] = useState<FramingOption | null>(null)
  // ✅ الصورة المعروضة دلوقتي — مستقلة تمامًا عن اختيار الإطار
  const [activeIndex, setActiveIndex] = useState(0)
  // ✅ زوم الهوفر (زي أمازون): مكان الماوس بالنسبة المئوية جوه الصورة
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const swipeStart = useRef<{ x: number; moved: boolean } | null>(null)
  const [lightingMode, setLightingMode] = useState<LightingMode>('natural')
  const [wallColor, setWallColor] = useState<WallColor>('cream')
  const [wallVisualizerOpen, setWallVisualizerOpen] = useState(false)
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [waitlistPhone, setWaitlistPhone] = useState('')
  // ✅ جديد — حالة إرسال طلب "أبلغني عند التوفر" لمنع الضغط المتكرر
  const [submittingWaitlist, setSubmittingWaitlist] = useState(false)

  const [productReviews, setProductReviews] = useState<SupabaseReview[]>([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [reviewImages, setReviewImages] = useState<string[]>([])
  const [submittingReview, setSubmittingReview] = useState(false)

  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const [customWallImage, setCustomWallImage] = useState<string | null>(null)
  const wallImageInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  const [paintingPos, setPaintingPos] = useState({ x: 50, y: 12 })
  const [paintingSize, setPaintingSize] = useState(180)
  // ✅ نسبة أبعاد اللوحة الحقيقية (عرض/ارتفاع) زي ما هي متخزنة في Supabase
  const [paintingAspect, setPaintingAspect] = useState(4 / 5)

  const isDragging = useRef(false)
  const dragStart = useRef({ mouseX: 0, mouseY: 0, paintingX: 0, paintingY: 0 })

  const isResizing = useRef(false)
  const resizeStart = useRef({ mouseX: 0, mouseY: 0, startSize: 180 })

  const containerRef = useRef<HTMLDivElement>(null)

  // ================================================================
  // Fetch Product + Frames + Sizes + Reviews
  // ================================================================
  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()
      if (error || !data) {
        setNotFoundState(true)
        setLoading(false)
        return
      }
      const mapped = {
        ...data,
        titleAr: data.title_ar || '',
        subtitle: data.subtitle || '',
        descriptionAr: data.description_ar || '',
        artistAr: data.artist_ar || '',
        artistBioAr: data.artist_bio_ar || '',
        artistInspirationAr: data.artist_inspiration_ar || '',
        paintingStoryAr: data.painting_story_ar || '',
        categoryAr: data.category_ar || '',
        sizeAr: data.size_ar || '',
        mediumAr: data.medium_ar || '',
        createdAt: data.created_at,
        dominantColors: data.dominant_colors || [],
        availableSizes: DEFAULT_SIZES,
        framingOptions: DEFAULT_FRAMING,
      }
      setProduct(mapped)
      const { data: imgs } = await supabase
        .from('product_images')
        .select('url, frame_id')
        .eq('product_id', id)
        .order('order', { ascending: true })
      const dedupedImages: ProductImageEntry[] =
        imgs && imgs.length > 0
          ? Array.from(
              new Map(
                imgs.map((i: any) => [i.url, { url: i.url, frameId: i.frame_id || 'none' }])
              ).values()
            )
          : [{ url: data.image, frameId: 'none' }]
      setProductImages(dedupedImages)
      setActiveIndex(0)
      setSelectedFrame(null)
      const { data: frameData } = await supabase
        .from('framing_options')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
      if (frameData && frameData.length > 0) {
        const mappedFrames: FramingOption[] = frameData.map((f: any) => ({
          id: f.id,
          name: f.name_en || f.name_ar,
          nameAr: f.name_ar,
          priceModifier: f.price_modifier ?? 0,
        }))
        setFramingOptions(mappedFrames)
      }

      // ✅ جديد — جلب الأحجام المتاحة لهذا المنتج تحديداً من size_options
      const sizeIds: string[] = data.available_size_ids || []
      if (sizeIds.length > 0) {
        const { data: sizeData } = await supabase
          .from('size_options')
          .select('*')
          .in('id', sizeIds)
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
        if (sizeData && sizeData.length > 0) {
          const mappedSizes: ProductSize[] = sizeData.map((s: SupabaseSize) => ({
            id: s.id,
            dimensions: s.dimensions_en || s.dimensions_ar,
            dimensionsAr: s.dimensions_ar,
            priceModifier: s.price_modifier ?? 0,
          }))
          setAvailableSizes(mappedSizes)
          setSelectedSize(mappedSizes[0])
        } else {
          // الأحجام المحفوظة لم تعد موجودة/مفعّلة — منتج بدون خيارات حجم
          setAvailableSizes([])
          setSelectedSize(NO_SIZE)
        }
      } else {
        // المنتج مالوش أحجام محددة أصلاً — اختياري
        setAvailableSizes([])
        setSelectedSize(NO_SIZE)
      }

      const { data: related } = await supabase
        .from('products')
        .select('*')
        .eq('category', data.category)
        .neq('id', id)
        .limit(4)
      if (related) {
        setRelatedProducts(related.map(p => ({
          ...p,
          titleAr: p.title_ar || '',
          subtitle: p.subtitle || '',
          descriptionAr: p.description_ar || '',
          artistAr: p.artist_ar || '',
          categoryAr: p.category_ar || '',
          createdAt: p.created_at,
          dominantColors: p.dominant_colors || [],
          availableSizes: DEFAULT_SIZES,
          framingOptions: DEFAULT_FRAMING,
        })))
      }
      const { data: reviewsData, error: reviewsError } = await supabase
        .from('reviews')
        .select('*')
        .eq('product_id', id)
        .order('created_at', { ascending: false })
      if (reviewsError) {
        console.error('Failed to fetch reviews:', reviewsError)
      } else {
        setProductReviews(reviewsData || [])
      }
      setLoading(false)
    }
    fetchProduct()
  }, [id])

  // ================================================================
  // ✅ حساب نسبة أبعاد صورة اللوحة الحقيقية (من Supabase) لعرضها
  // بنفس نسبتها الأصلية في معاينة الحائط، بدل نسبة ثابتة 4:5
  // (بيتحسب من نفس منطق getDisplayImage عشان الـ hook يفضل شغال
  // قبل أي return مبكر في الكومبوننت)
  // ================================================================
  useEffect(() => {
    if (!product) return
    // ✅ معاينة الحائط دايمًا بتاخد صورة "بدون إطار" بس، مش صورة الإطار المختار
    const match = productImages.find(img => img.frameId === 'none')
    const imgUrl = match?.url || productImages[0]?.url || product.image
    if (!imgUrl) return
    const img = new window.Image()
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setPaintingAspect(img.naturalWidth / img.naturalHeight)
      }
    }
    img.src = imgUrl
  }, [product, productImages])

  // ================================================================
  // Loading / Not Found
  // ================================================================
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">جاري تحميل المنتج...</p>
        </main>
        <Footer />
      </div>
    )
  }
  if (notFoundState || !product) return notFound()

  // ================================================================
  // Helpers
  // ================================================================
  const reviews = productReviews
  const averageRating = reviews.length > 0
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0
  const currentLighting = LIGHTING_MODES.find(l => l.id === lightingMode)

  // ✅ الصورة المعروضة تتحدد بالـ activeIndex بس (قلب الصور مش مرتبط بالإطار)
  const safeIndex = Math.min(activeIndex, Math.max(productImages.length - 1, 0))
  const getDisplayImage = () => productImages[safeIndex]?.url || product.image
  const displayImage = getDisplayImage()

  // ✅ صورة معاينة الحائط: دايمًا صورة "بدون إطار" فقط، بغض النظر عن الإطار المختار
  const getWallPreviewImage = () => {
    const match = productImages.find(img => img.frameId === 'none')
    if (match) return match.url
    return productImages[0]?.url || product.image
  }
  const wallPreviewImage = getWallPreviewImage()

  const calculatePrice = () =>
    product.price + (selectedSize?.priceModifier || 0) + (selectedFrame?.priceModifier || 0)
  const formatPrice = (price: number) => `${price.toLocaleString('ar-EG')} ج.م`

  const handleAddToCart = () => {
    if (product.stock <= 0) { toast.error('عذراً، هذا المنتج غير متوفر حالياً'); return }
    addItem(product, 1, selectedSize, selectedFrame ?? undefined)
    trackAddToCart(product.id, product.titleAr)
    toast.success('تمت إضافة اللوحة إلى السلة بنجاح')
    openCart()
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.titleAr, text: product.descriptionAr, url: window.location.href })
      } else {
        await navigator.clipboard.writeText(window.location.href)
        toast.success('تم نسخ الرابط')
      }
    } catch {}
  }

  // ✅ جديد — بيسجل الطلب في جدول waitlist بـ Supabase بدل الـ local store
  // ده اللي بيخلي إشعار الأدمن (الجرس) يشتغل realtime لحظة ما حد يسجل
  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waitlistEmail.trim()) { toast.error('الرجاء إدخال البريد الإلكتروني'); return }
    setSubmittingWaitlist(true)
    const { error } = await supabase.from('waitlist').insert({
      product_id: product.id,
      product_title: product.titleAr,
      email: waitlistEmail.trim(),
      phone: waitlistPhone.trim() || null,
    })
    setSubmittingWaitlist(false)
    if (error) {
      console.error('Failed to submit waitlist request:', error)
      toast.error('حصل خطأ أثناء التسجيل، حاول تاني')
      return
    }
    toast.success('تم تسجيلك في قائمة الانتظار!')
    setWaitlistEmail('')
    setWaitlistPhone('')
  }

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated || !user) { toast.error('يجب تسجيل الدخول لإضافة تقييم'); return }
    if (!reviewComment.trim()) { toast.error('الرجاء كتابة تعليق'); return }
    setSubmittingReview(true)
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        product_id: product.id,
        user_id: user.id,
        user_name: user.name,
        rating: reviewRating,
        comment: reviewComment,
      })
      .select()
      .single()
    setSubmittingReview(false)
    if (error) {
      console.error('Failed to submit review:', error)
      toast.error('حصل خطأ أثناء إرسال التقييم، حاول تاني')
      return
    }
    setProductReviews(prev => [data, ...prev])
    toast.success('تم إرسال تقييمك بنجاح')
    setReviewComment(''); setReviewRating(5); setReviewImages([])
  }

  // رفع صورة الحيطة (مشترك بين الكاميرا والمعرض)
  const handleWallImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('الرجاء اختيار صورة صحيحة'); return }
    const reader = new FileReader()
    reader.onload = (ev) => {
      setCustomWallImage(ev.target?.result as string)
      setPaintingPos({ x: 50, y: 12 })
      setPaintingSize(180)
      toast.success('تم رفع صورة الحائط!')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  // ================================================================
  // ✅ قلب الصور + اختيار الإطار + الزوم
  // ================================================================
  const goTo = (dir: 1 | -1) => {
    if (productImages.length < 2) return
    setActiveIndex(i => (i + dir + productImages.length) % productImages.length)
  }

  // اختيار إطار بيعرض أول صورة متعلّم عليها الإطار ده (لو موجودة)، من غير ما يمنع قلب باقي الصور
  const handleSelectFrame = (frame: FramingOption) => {
    setSelectedFrame(frame)
    const idx = productImages.findIndex(img => img.frameId === frame.id)
    if (idx >= 0) setActiveIndex(idx)
  }

  const handleZoomMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100))
    setZoom({ x, y })
  }

  const handleMainTouchStart = (e: React.TouchEvent) => {
    swipeStart.current = { x: e.touches[0].clientX, moved: false }
  }
  const handleMainTouchMove = (e: React.TouchEvent) => {
    if (swipeStart.current && Math.abs(e.touches[0].clientX - swipeStart.current.x) > 10) swipeStart.current.moved = true
  }
  const handleMainTouchEnd = (e: React.TouchEvent) => {
    const t = swipeStart.current
    swipeStart.current = null
    if (!t || !t.moved) return
    const dx = e.changedTouches[0].clientX - t.x
    if (Math.abs(dx) < 40) return
    e.preventDefault() // ما يفتحش اللايت بوكس بعد السحب
    goTo(dx < 0 ? 1 : -1)
  }

  // ================================================================
  // Drag handlers
  // ================================================================
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isResizing.current) return
    e.preventDefault()
    isDragging.current = true
    dragStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      paintingX: paintingPos.x,
      paintingY: paintingPos.y,
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    if (isResizing.current) {
      const dx = e.clientX - resizeStart.current.mouseX
      const dy = e.clientY - resizeStart.current.mouseY
      const delta = Math.hypot(dx, dy) * (dx + dy > 0 ? 1 : -1)
      const newSize = Math.min(380, Math.max(60, resizeStart.current.startSize + delta))
      setPaintingSize(newSize)
      return
    }
    if (!isDragging.current) return
    const dx = ((e.clientX - dragStart.current.mouseX) / rect.width) * 100
    const dy = ((e.clientY - dragStart.current.mouseY) / rect.height) * 100
    setPaintingPos({
      x: Math.min(85, Math.max(10, dragStart.current.paintingX + dx)),
      y: Math.min(75, Math.max(2,  dragStart.current.paintingY + dy)),
    })
  }

  const handleMouseUp = () => {
    isDragging.current = false
    isResizing.current = false
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return
    const touch = e.touches[0]
    isDragging.current = true
    dragStart.current = {
      mouseX: touch.clientX,
      mouseY: touch.clientY,
      paintingX: paintingPos.x,
      paintingY: paintingPos.y,
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current || !containerRef.current || e.touches.length !== 1) return
    e.preventDefault()
    const touch = e.touches[0]
    const rect = containerRef.current.getBoundingClientRect()
    const dx = ((touch.clientX - dragStart.current.mouseX) / rect.width) * 100
    const dy = ((touch.clientY - dragStart.current.mouseY) / rect.height) * 100
    setPaintingPos({
      x: Math.min(85, Math.max(10, dragStart.current.paintingX + dx)),
      y: Math.min(75, Math.max(2,  dragStart.current.paintingY + dy)),
    })
  }

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    isResizing.current = true
    resizeStart.current = { mouseX: e.clientX, mouseY: e.clientY, startSize: paintingSize }
  }

  // ================================================================
  // Render
  // ================================================================
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
            <Link href="/" className="hover:text-primary">الرئيسية</Link>
            <ArrowRight className="h-4 w-4 rotate-180" />
            <Link href="/shop" className="hover:text-primary">المتجر</Link>
            <ArrowRight className="h-4 w-4 rotate-180" />
            <span className="text-foreground">{product.titleAr}</span>
          </nav>

          {/* Product Details */}
          <div className="grid lg:grid-cols-2 gap-12 mb-16">
            {/* ── العمود الأيسر: الصورة ── */}
            <div className="space-y-4">
              {/* Lightbox */}
              {lightboxOpen && (
                <div
                  className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92"
                  onClick={() => setLightboxOpen(false)}
                >
                  <button
                    className="absolute top-4 right-4 text-white bg-white/10 hover:bg-white/25 rounded-full p-2 transition-colors z-10"
                    onClick={() => setLightboxOpen(false)}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  {productImages.length > 1 && (
                    <button
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/25 rounded-full p-3 transition-colors z-10"
                      onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => (i - 1 + productImages.length) % productImages.length) }}
                    >
                      <ArrowRight className="h-6 w-6" />
                    </button>
                  )}
                  <div className="flex items-center justify-center px-20" style={{ maxHeight: '75vh', maxWidth: '100vw' }} onClick={(e) => e.stopPropagation()}>
                    <img
                      src={productImages[lightboxIndex]?.url || displayImage}
                      alt={product.titleAr}
                      style={{ maxHeight: '72vh', maxWidth: '100%', objectFit: 'contain', borderRadius: 8, filter: currentLighting?.filter, boxShadow: '0 8px 40px rgba(0,0,0,0.7)' }}
                    />
                  </div>
                  {productImages.length > 1 && (
                    <button
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/25 rounded-full p-3 transition-colors z-10"
                      onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => (i + 1) % productImages.length) }}
                    >
                      <ArrowRight className="h-6 w-6 rotate-180" />
                    </button>
                  )}
                  {productImages.length > 1 && (
                    <div className="flex gap-2 mt-4 overflow-x-auto px-4 max-w-lg" onClick={(e) => e.stopPropagation()}>
                      {productImages.map((img, idx) => (
                        <button key={idx} onClick={() => setLightboxIndex(idx)}
                          className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${lightboxIndex === idx ? 'border-primary opacity-100 scale-105' : 'border-white/20 opacity-50 hover:opacity-80'}`}>
                          <img src={img.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </button>
                      ))}
                    </div>
                  )}
                  {productImages.length > 1 && <p className="text-white/50 text-sm mt-3">{lightboxIndex + 1} / {productImages.length}</p>}
                </div>
              )}

              {/* الصورة الرئيسية — زوم بالهوفر زي أمازون + أسهم + سحب بالإصبع */}
              <div
                className="relative aspect-[4/5] max-h-[70vh] mx-auto rounded-2xl overflow-hidden bg-muted cursor-zoom-in group touch-pan-y"
                onClick={() => { setLightboxIndex(safeIndex); setLightboxOpen(true) }}
                onPointerEnter={handleZoomMove}
                onPointerMove={handleZoomMove}
                onPointerLeave={() => setZoom(null)}
                onTouchStart={handleMainTouchStart}
                onTouchMove={handleMainTouchMove}
                onTouchEnd={handleMainTouchEnd}
              >
                <img
                  key={displayImage}
                  src={displayImage}
                  alt={product.titleAr}
                  draggable={false}
                  style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                    objectFit: 'cover',
                    filter: currentLighting?.filter,
                    transform: zoom ? 'scale(2.5)' : 'scale(1)',
                    transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : 'center',
                    transition: zoom ? 'transform 0.12s ease-out' : 'transform 0.3s ease',
                    willChange: 'transform',
                  }}
                />

                {productImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="الصورة السابقة"
                      onClick={(e) => { e.stopPropagation(); goTo(-1) }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background md:opacity-0 md:group-hover:opacity-100"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="الصورة التالية"
                      onClick={(e) => { e.stopPropagation(); goTo(1) }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur transition hover:bg-background md:opacity-0 md:group-hover:opacity-100"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 rounded-full bg-black/50 px-2.5 py-0.5 text-xs text-white" dir="ltr">
                      {safeIndex + 1} / {productImages.length}
                    </div>
                  </>
                )}

                <div className={`absolute bottom-3 left-3 bg-black/50 text-white rounded-full p-1.5 transition-opacity z-10 ${zoom ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'}`}>
                  <Eye className="h-4 w-4" />
                </div>
                {product.featured && <Badge className="absolute top-4 right-4 bg-primary text-primary-foreground z-20">مميز</Badge>}
              </div>

              {/* صور المعرض المصغّرة — الضغط عليها بيقلب الصورة بس، من غير ما يغيّر الإطار */}
              {productImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {productImages.map((img, idx) => (
                    <button key={idx} type="button"
                      onClick={() => setActiveIndex(idx)}
                      onDoubleClick={() => { setLightboxIndex(idx); setLightboxOpen(true) }}
                      className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all hover:opacity-100 ${safeIndex === idx ? 'border-primary opacity-100' : 'border-transparent opacity-60'}`}
                    >
                      <img src={img.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </button>
                  ))}
                </div>
              )}

              {/* أزرار الإضاءة */}
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" /> محاكاة الإضاءة
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex gap-2">
                    {LIGHTING_MODES.map((mode) => (
                      <Button
                        key={mode.id}
                        variant={lightingMode === mode.id ? 'default' : 'outline'}
                        size="sm"
                        className="flex-1 h-auto flex-col gap-1 py-2 whitespace-normal text-center"
                        onClick={() => setLightingMode(mode.id)}
                      >
                        {mode.icon}
                        <span className="text-[11px] leading-tight">{mode.nameAr}</span>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Wall Visualizer */}
              <Dialog open={wallVisualizerOpen} onOpenChange={setWallVisualizerOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Eye className="ml-2 h-4 w-4" />معاينة على الحائط
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>معاينة اللوحة على الحائط</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">

                    {/* خيارات رفع صورة الحيطة */}
                    <div className="flex items-center gap-3">

                      <input
                        ref={wallImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleWallImageUpload}
                      />

                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleWallImageUpload}
                      />

                      {!customWallImage ? (
                        <div className="flex gap-2 flex-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => cameraInputRef.current?.click()}
                          >
                            <svg className="ml-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                              <circle cx="12" cy="13" r="4"/>
                            </svg>
                            صوّر الأوضة
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => wallImageInputRef.current?.click()}
                          >
                            <Upload className="ml-2 h-4 w-4" />
                            من المعرض
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2 flex-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => wallImageInputRef.current?.click()}
                          >
                            <Upload className="ml-2 h-4 w-4" />
                            تغيير الصورة
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setCustomWallImage(null); setPaintingPos({ x: 50, y: 12 }); setPaintingSize(180) }}
                          >
                            <X className="h-4 w-4" /><span className="mr-1">إزالة</span>
                          </Button>
                        </div>
                      )}
                    </div>

                    {customWallImage && (
                      <p className="text-xs text-muted-foreground text-center">
                        🖼️ اسحب اللوحة لتحريكها • اسحب الزاوية ◢ لتغيير الحجم
                      </p>
                    )}

                    {/* منطقة المعاينة — بتظهر بس بعد اختيار صورة الحيطة */}
                    {!customWallImage ? (
                      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed py-16 text-center text-muted-foreground">
                        <Upload className="h-8 w-8 opacity-50" />
                        <p className="text-sm">صوّر أوضتك أو اختار صورة من المعرض عشان تشوف اللوحة على الحائط</p>
                      </div>
                    ) : (
                    <div
                      ref={containerRef}
                      className="relative rounded-xl overflow-hidden select-none"
                      style={{ height: '420px' }}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseUp}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={() => { isDragging.current = false }}
                    >
                      <img
                        src={customWallImage}
                        alt="حائط"
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
                      />
                      <div className="absolute top-0 inset-x-0 h-8" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.18), transparent)' }} />

                      {/* اللوحة القابلة للسحب */}
                      <div
                        style={{
                          position: 'absolute',
                          top: `${paintingPos.y}%`,
                          left: `${paintingPos.x}%`,
                          transform: 'translateX(-50%)',
                          width: `${paintingSize}px`,
                          cursor: customWallImage ? (isDragging.current ? 'grabbing' : 'grab') : 'default',
                          userSelect: 'none',
                        }}
                        onMouseDown={customWallImage ? handleMouseDown : undefined}
                        onTouchStart={customWallImage ? handleTouchStart : undefined}
                      >
                        <div style={{
                          position: 'absolute', inset: 0,
                          transform: 'translateY(8px) scaleX(0.9)',
                          filter: 'blur(14px)',
                          backgroundColor: 'rgba(0,0,0,0.5)',
                          borderRadius: '4px', zIndex: 0,
                        }} />
                        <div
                          className="relative rounded-sm overflow-hidden"
                          style={{ zIndex: 1, aspectRatio: paintingAspect }}
                        >
                          <img
                            src={wallPreviewImage}
                            alt={product.titleAr}
                            draggable={false}
                            style={{
                              position: 'absolute', top: 0, left: 0,
                              width: '100%', height: '100%',
                              objectFit: 'contain',
                              filter: currentLighting?.filter,
                              pointerEvents: 'none',
                            }}
                          />
                        </div>
                        {customWallImage && (
                          <div
                            onMouseDown={handleResizeMouseDown}
                            style={{
                              position: 'absolute',
                              bottom: -8, right: -8,
                              width: 20, height: 20,
                              background: 'white',
                              border: '2px solid hsl(var(--primary))',
                              borderRadius: '50%',
                              cursor: 'nwse-resize',
                              zIndex: 10,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                            }}
                          >
                            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                              <path d="M1 7L7 1M4 7L7 4M7 7L7 7" stroke="hsl(var(--primary))" strokeWidth="1.5" strokeLinecap="round"/>
                            </svg>
                          </div>
                        )}
                      </div>
                    </div>
                    )}

                    {/* Slider للتحكم في الحجم */}
                    {customWallImage && (
                      <div className="flex items-center gap-3 px-1">
                        <button
                          onClick={() => setPaintingSize(s => Math.max(60, s - 15))}
                          className="p-1.5 rounded-lg border hover:bg-muted transition-colors flex-shrink-0"
                        >
                          <ZoomOut className="h-4 w-4" />
                        </button>
                        <input
                          type="range"
                          min={60}
                          max={380}
                          value={paintingSize}
                          onChange={(e) => setPaintingSize(Number(e.target.value))}
                          className="flex-1 accent-primary"
                        />
                        <button
                          onClick={() => setPaintingSize(s => Math.min(380, s + 15))}
                          className="p-1.5 rounded-lg border hover:bg-muted transition-colors flex-shrink-0"
                        >
                          <ZoomIn className="h-4 w-4" />
                        </button>
                        <span className="text-xs text-muted-foreground w-10 text-center flex-shrink-0">
                          {Math.round(paintingSize)}px
                        </span>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {/* ── العمود الأيمن: معلومات المنتج ── */}
            <div className="space-y-6">
              <div>
                <p className="text-muted-foreground mb-2">{product.categoryAr}</p>
                <h1 className="text-3xl md:text-4xl font-bold font-serif mb-2 text-balance">{product.titleAr}</h1>

                {/* Subtitle — يظهر فقط لو موجود */}
                {product.subtitle && (
                  <p
                    className="text-xl font-medium mb-4 text-highlight"
                  >
                    {product.subtitle}
                  </p>
                )}

                {averageRating > 0 && (
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} className={`h-4 w-4 ${s <= averageRating ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground/40'}`} />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">({reviews.length} تقييم)</span>
                  </div>
                )}
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-bold text-primary whitespace-nowrap">{formatPrice(calculatePrice())}</span>
                  {product.old_price && product.old_price > product.price && (
                    <span className="text-lg text-muted-foreground line-through whitespace-nowrap">{formatPrice(product.old_price)}</span>
                  )}
                  {product.old_price && product.old_price > product.price && (
                    <Badge variant="outline" className="text-destructive border-destructive whitespace-nowrap">
                      خصم {Math.round((1 - product.price / product.old_price) * 100)}%
                    </Badge>
                  )}
                </div>
                <div className="mt-2">
                  {product.stock > 0 ? (
                    <Badge variant="outline" className="text-green-600 border-green-600 dark:text-green-400 dark:border-green-400">
                      <Check className="ml-1 h-3 w-3" />متوفر
                    </Badge>
                  ) : (
                    <Badge variant="destructive">نفذ المخزون</Badge>
                  )}
                </div>
                {/* ⏳ عداد انتهاء العرض — بيظهر بس لو في وقت انتهاء محدد ولسه ماخلصش */}
                {product.stock > 0 && product.offer_ends_at && (
                  <div className="mt-3">
                    <OfferCountdown endsAt={product.offer_ends_at} />
                  </div>
                )}
              </div>
              <Separator />

              {/* ✅ اختيار الحجم — يظهر فقط لو المنتج له أحجام متاحة */}
              {availableSizes.length > 0 && (
                <div>
                  <Label className="text-base font-semibold mb-3 flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-primary" />اختر الحجم
                  </Label>
                  <RadioGroup
                    value={selectedSize.id}
                    onValueChange={(v) => { const s = availableSizes.find(s => s.id === v); if (s) setSelectedSize(s) }}
                    className="grid grid-cols-2 gap-2"
                  >
                    {availableSizes.map((size) => (
                      <Label key={size.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${selectedSize.id === size.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value={size.id} />
                          <span>{size.dimensionsAr}</span>
                        </div>
                        {size.priceModifier > 0 && <span className="text-sm text-primary">+{formatPrice(size.priceModifier)}</span>}
                      </Label>
                    ))}
                  </RadioGroup>
                </div>
              )}

              {/* اختيار الإطار */}
              <div>
                <Label className="text-base font-semibold mb-3 flex items-center gap-2">
                  <Frame className="h-4 w-4 text-primary" />اختر الإطار
                </Label>
                <RadioGroup
                  value={selectedFrame?.id ?? ''}
                  onValueChange={(v) => { const f = framingOptions.find(f => f.id === v); if (f) handleSelectFrame(f) }}
                  className="grid grid-cols-2 gap-2"
                >
                  {framingOptions.map((frame) => (
                    <Label key={frame.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all ${selectedFrame?.id === frame.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value={frame.id} />
                        <span>{frame.nameAr}</span>
                      </div>
                      {frame.priceModifier > 0 && <span className="text-sm text-primary">+{formatPrice(frame.priceModifier)}</span>}
                    </Label>
                  ))}
                </RadioGroup>
                {selectedFrame && (
                  <button
                    type="button"
                    onClick={() => setSelectedFrame(null)}
                    className="mt-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  >
                    إلغاء اختيار الإطار
                  </button>
                )}
              </div>
              <Separator />

              {/* مواصفات سريعة */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Paintbrush className="h-5 w-5 text-primary" />
                  <div><p className="text-xs text-muted-foreground">الوسيط</p><p className="font-medium">{product.medium_ar}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <User className="h-5 w-5 text-primary" />
                  <div><p className="text-xs text-muted-foreground">الفنان</p><p className="font-medium">{product.artist_ar}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Calendar className="h-5 w-5 text-primary" />
                  <div><p className="text-xs text-muted-foreground">السنة</p><p className="font-medium">{product.year}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                  <Palette className="h-5 w-5 text-primary" />
                  <div><p className="text-xs text-muted-foreground">التصنيف</p><p className="font-medium">{product.category_ar}</p></div>
                </div>
              </div>
              <Separator />

              {/* زر الإضافة للسلة */}
              {product.stock > 0 ? (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button size="lg" className="flex-1 text-lg" onClick={handleAddToCart}>
                    <ShoppingCart className="ml-2 h-5 w-5" />
                    إضافة إلى السلة - {formatPrice(calculatePrice())}
                  </Button>
                  <Button size="lg" variant="outline" onClick={handleShare}>
                    <Share2 className="h-5 w-5" />
                  </Button>
                </div>
              ) : (
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Bell className="h-5 w-5 text-primary" />أبلغني عند التوفر
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                      <Input type="email" placeholder="البريد الإلكتروني" value={waitlistEmail} onChange={(e) => setWaitlistEmail(e.target.value)} required className="text-right" dir="rtl" />
                      <Input type="tel" placeholder="رقم الهاتف (اختياري)" value={waitlistPhone} onChange={(e) => setWaitlistPhone(e.target.value)} className="text-right" dir="rtl" />
                      <Button type="submit" className="w-full" disabled={submittingWaitlist}>
                        {submittingWaitlist ? 'جاري التسجيل...' : 'تسجيل في قائمة الانتظار'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* قصة اللوحة والفنان */}
          <section className="mb-16">
            <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20 overflow-hidden">
              <CardContent className="p-8 md:p-12">
                <div className="grid md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary">
                      <Quote className="h-4 w-4" />
                      <span className="text-sm font-medium">قصة اللوحة</span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold font-serif text-balance">{product.titleAr}</h2>
{(() => {
                      const descStyle: CSSProperties = {
                        whiteSpace: 'pre-wrap',
                        fontSize: `${product.description_font_size || 15}px`,
                        ...(product.description_color ? ({ '--pd-color': product.description_color } as CSSProperties) : {}),
                        textAlign: (product.description_align as any) || 'right',
                        fontWeight: product.description_bold ? 700 : 400,
                        lineHeight: 1.7,
                        margin: 0,
                      }
                      // ✅ التابات اللي الأدمن ضافها (الاسم والمحتوى من لوحة التحكم)
                      const storyTabs: any[] = (
                        Array.isArray(product.story_tabs) ? product.story_tabs : []
                      ).filter((t: any) => t && (t.title?.trim() || stripSpans(t.content || '').trim() || t.rows?.some((r: any) => r.label?.trim() || r.value?.trim())))
                      if (storyTabs.length === 0) {
                        return (
                          <p className="pd-desc" style={descStyle}>
                            {product.paintingStoryAr || product.descriptionAr}
                          </p>
                        )
                      }
                      return (
                        <Tabs defaultValue={storyTabs[0].id} dir="rtl" className="w-full gap-4">
                          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-primary/10">
                            {storyTabs.map((t, i) => (
                              <TabsTrigger
                                key={t.id}
                                value={t.id}
                                className="flex-none px-4 py-2"
                                style={{
                                  fontFamily: t.titleFont || undefined,
                                  fontSize: t.titleSize ? `${t.titleSize}px` : undefined,
                                  fontWeight: t.titleBold ? 700 : undefined,
                                  color: t.titleColor || undefined,
                                }}
                              >
                                {t.title?.trim() || `تاب ${i + 1}`}
                              </TabsTrigger>
                            ))}
                          </TabsList>
                          {storyTabs.map((t) => (
                            <TabsContent key={t.id} value={t.id}>
                              {(() => {
                                const textStyle: CSSProperties = {
                                  ...descStyle,
                                  ...(t.font ? { fontFamily: t.font } : {}),
                                  ...(t.size ? { fontSize: `${t.size}px` } : {}),
                                  ...(t.color ? ({ '--pd-color': t.color } as CSSProperties) : {}),
                                  ...(t.align ? { textAlign: t.align } : {}),
                                  ...(t.bold !== undefined ? { fontWeight: t.bold ? 700 : 400 } : {}),
                                  ...(t.italic ? { fontStyle: 'italic' } : {}),
                                  ...(t.lineHeight ? { lineHeight: t.lineHeight } : {}),
                                }
                                if (t.type === 'specs') {
                                  const rows = (t.rows || []).filter((r: any) => r.label?.trim() || r.value?.trim())
                                  return (
                                    <div className="overflow-hidden rounded-xl border border-primary/20 bg-background/60">
                                      <table className="w-full border-collapse">
                                        <tbody>
                                          {rows.map((r: any, i: number) => (
                                            <tr key={i} className={i % 2 === 0 ? 'bg-primary/5' : ''}>
                                              <th className="pd-desc w-2/5 border-l border-primary/10 px-4 py-3 text-right align-top" style={{ ...textStyle, textAlign: 'right', fontWeight: 700 }}>{renderStyledText(r.label, t.spans)}</th>
                                              <td className="pd-desc px-4 py-3 align-top" style={{ ...textStyle, textAlign: 'right' }}>{renderStyledText(r.value, t.spans)}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )
                                }
                                return <p className="pd-desc" style={textStyle}>{renderStyledText(t.content, t.spans)}</p>
                              })()}
                            </TabsContent>
                          ))}
                        </Tabs>
                      )
                    })()}
                    <Separator />
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Palette className="h-8 w-8 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg mb-1">{product.artist_ar}</h3>
                        <p className="text-muted-foreground text-sm mb-3">{product.artist_bio_ar}</p>
                        {product.artistInspirationAr && (
                          <p className="text-sm italic text-primary/80">&ldquo;{product.artistInspirationAr}&rdquo;</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="relative aspect-square rounded-2xl overflow-hidden">
                    <Image src={product.image} alt={product.titleAr} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute bottom-4 right-4 left-4">
                      <Badge variant="secondary" className="bg-background/90 text-foreground">{product.medium_ar} • {product.year}</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* التقييمات */}
          <section className="mb-16">
            <Tabs defaultValue="reviews" className="w-full">
              <TabsList className="w-full max-w-md mx-auto grid grid-cols-2">
                <TabsTrigger value="reviews">التقييمات ({reviews.length})</TabsTrigger>
                <TabsTrigger value="write-review">اكتب تقييماً</TabsTrigger>
              </TabsList>
              <TabsContent value="reviews" className="mt-8">
                {reviews.length > 0 ? (
                  <div className="space-y-6">
                    {reviews.map((review) => (
                      <Card key={review.id}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-semibold">{review.user_name}</p>
                                <p className="text-sm text-muted-foreground">{new Date(review.created_at).toLocaleDateString('ar-EG')}</p>
                              </div>
                            </div>
                            <div className="flex">
                              {[1,2,3,4,5].map(s => (
                                <Star key={s} className={`h-4 w-4 ${s <= review.rating ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground/40'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="text-muted-foreground">{review.comment}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Star className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>لا توجد تقييمات بعد. كن أول من يقيّم هذه اللوحة!</p>
                  </div>
                )}
              </TabsContent>
              <TabsContent value="write-review" className="mt-8">
                <Card className="max-w-2xl mx-auto">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-primary" />شاركنا رأيك
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isAuthenticated ? (
                      <form onSubmit={handleReviewSubmit} className="space-y-6">
                        <div>
                          <Label className="mb-2 block">تقييمك</Label>
                          <div className="flex gap-1">
                            {[1,2,3,4,5].map(star => (
                              <button key={star} type="button" onClick={() => setReviewRating(star)} className="p-1 hover:scale-110 transition-transform">
                                <Star className={`h-8 w-8 ${star <= reviewRating ? 'fill-yellow-500 text-yellow-500' : 'text-muted-foreground/40'}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="review-comment" className="mb-2 block">تعليقك</Label>
                          <Textarea id="review-comment" placeholder="شاركنا تجربتك..." value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} rows={4} className="text-right" dir="rtl" />
                        </div>
                        <Button type="submit" className="w-full" disabled={submittingReview}>
                          {submittingReview ? 'جاري الإرسال...' : 'إرسال التقييم'}
                        </Button>
                      </form>
                    ) : (
                      <div className="text-center py-8">
                        <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground/20" />
                        <p className="text-muted-foreground mb-4">يجب تسجيل الدخول لإضافة تقييم</p>
                        <Button asChild><Link href="/signin">تسجيل الدخول</Link></Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </section>

          {/* المنتجات المشابهة */}
          {relatedProducts.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold font-serif mb-8">لوحات مشابهة</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
