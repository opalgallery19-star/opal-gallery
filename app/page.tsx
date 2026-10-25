'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { OffersBanner } from '@/components/home/offers-banner'
import { Hero } from '@/components/home/hero'
import { HomeProductCard } from '@/components/home/home-product-card'
import { WhySection } from '@/components/home/why-section'
import { CtaBanner } from '@/components/home/cta-banner'
import { TrackOrderStrip } from '@/components/home/track-order-strip'
import { useSiteSettings } from '@/components/site-settings-provider'
import { DEFAULT_SIZES, DEFAULT_FRAMING } from '@/lib/types'

// ── Page ─────────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [products, setProducts] = useState<any[]>([])
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([])
  const [newProducts, setNewProducts] = useState<any[]>([])   // ✅ جديد
  const [bannerOffers, setBannerOffers] = useState<any[]>([]) // ✅ عروض البانر المتحرك
  const [dynamicCategories, setDynamicCategories] = useState<{ id: string; nameAr: string }[]>([])
  const [isMounted, setIsMounted] = useState(false)
  const [activeSlide, setActiveSlide] = useState(0)
  const sliderRef = useRef<HTMLDivElement>(null)
  const { siteName } = useSiteSettings()

  useEffect(() => {
    // ✅ مهم: الصفحة كانت بتفضل بيضا لو الطلب فشل بـ exception (مش error عادي)
    // أو لو أول محاولة فشلت — دلوقتي بنعيد المحاولة مرة وبنفتح الصفحة في كل الأحوال
    const fetchProductsOnce = async () =>
      supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

    const fetchProducts = async () => {
      let data: any[] | null = null
      try {
        let res = await fetchProductsOnce()
        if (res.error) {
          await new Promise(r => setTimeout(r, 800))
          res = await fetchProductsOnce()
        }
        data = res.error ? null : res.data
      } catch {
        data = null
      }

      if (!data) { setIsMounted(true); return }

      const mapped = (data || []).map(p => ({
        ...p,
        titleAr: p.title_ar || '',
        descriptionAr: p.description_ar || '',
        artistAr: p.artist_ar || '',
        categoryAr: p.category_ar || '',
        sizeAr: p.size_ar || '',
        mediumAr: p.medium_ar || '',
        createdAt: p.created_at,
        dominantColors: p.dominant_colors || [],
        availableSizes: DEFAULT_SIZES,
        framingOptions: DEFAULT_FRAMING,
        name: p.title_ar || '',
      }))

      setProducts(mapped)
      setFeaturedProducts(mapped.filter(p => p.featured))
      setNewProducts(mapped.filter(p => p.is_new))   // ✅ فلتر المنتجات الجديدة

      // ✅ عروض البانر المتحرك — المنتجات المتعلّمة "عرض" واللي الأدمن فعّل ظهورها في البانر
      const banner = mapped
        .filter(p => p.is_offer && p.show_in_banner)
        .sort((a, b) => (a.banner_order ?? 999) - (b.banner_order ?? 999))
      setBannerOffers(banner)

      const seen = new Set<string>()
      const cats: { id: string; nameAr: string }[] = []
      mapped.forEach(p => {
        const catId = (p.category || '').trim()
        const catName = (p.category_ar || p.category || '').trim()
        if (catId && !seen.has(catId)) { seen.add(catId); cats.push({ id: catId, nameAr: catName }) }
      })
      setDynamicCategories(cats)
      setIsMounted(true)
    }
    fetchProducts()
  }, [])

  // Auto-slide
  useEffect(() => {
    if (featuredProducts.length <= 1) return
    const timer = setInterval(() => {
      setActiveSlide(prev => (prev + 1) % Math.min(featuredProducts.length, 5))
    }, 4000)
    return () => clearInterval(timer)
  }, [featuredProducts.length])

  if (!isMounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-highlight"
          role="status"
          aria-label="جاري التحميل"
        />
      </div>
    )
  }

  // الهيرو: المنتجات المميزة (نفس منطق السلايدر الأصلي: أول 5)، ولو مفيش مميز نعرض أحدث لوحة
  const featured5 = featuredProducts.slice(0, 5)
  const heroSlides = featured5.length > 0 ? featured5 : products.slice(0, 1)
  // أحدث اللوحات: المنتجات الجديدة، ولو مفيش نرجع لأحدث المنتجات (الترتيب بالأحدث أصلاً)
  const latest = (newProducts.length > 0 ? newProducts : products).slice(0, 4)

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />

      <main className="flex-1">
        <Hero
          slides={heroSlides}
          activeSlide={Math.min(activeSlide, Math.max(heroSlides.length - 1, 0))}
          onSlideChange={setActiveSlide}
        />

        {/* بانر العروض المتحرك (بيتحكم فيه من /admin/offers) — بيظهر بس لما فيه عروض */}
        <OffersBanner offers={bannerOffers} />

        {/* ── أحدث اللوحات ── */}
        <section aria-labelledby="latest-title" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 id="latest-title" className="text-2xl font-extrabold text-foreground sm:text-3xl">
              أحدث اللوحات
            </h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-highlight transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              عرض الكل
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          {latest.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {latest.map((product) => (
                <HomeProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-muted-foreground">لا توجد لوحات حالياً</p>
          )}
        </section>

        <WhySection
          siteName={siteName}
          fallbackImage={heroSlides[0]?.image}
          fallbackAlt={heroSlides[0]?.titleAr ?? ''}
        />

        <TrackOrderStrip />

        <CtaBanner />
      </main>

      <Footer />
    </div>
  )
}
