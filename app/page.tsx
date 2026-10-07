'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { OffersBanner } from '@/components/home/offers-banner'
import { Truck, Shield, Star, ArrowLeft, Sparkles } from 'lucide-react'
import { DEFAULT_SIZES, DEFAULT_FRAMING } from '@/lib/types'

// ── Marquee Text (خط متحرك) ──────────────────────────────────────────────────
function MarqueeText() {
  const items = ['لوحات زيتية', 'فن تجريدي', 'بورتريه', 'مناظر طبيعية', 'فن خط عربي', 'أعمال معاصرة']
  return (
    <div style={{
      background: '#C9A84C', padding: '10px 0', overflow: 'hidden',
      display: 'flex', gap: 0,
    }}>
      <div style={{
        display: 'flex', gap: 48, animation: 'marquee 18s linear infinite',
        whiteSpace: 'nowrap', flexShrink: 0,
      }}>
        {[...items, ...items, ...items].map((item, i) => (
          <span key={i} style={{
            fontSize: 12, fontWeight: 700, color: '#0A1729',
            letterSpacing: 3, textTransform: 'uppercase',
            display: 'flex', alignItems: 'center', gap: 16,
          }}>
            {item}
            <span style={{ opacity: 0.4 }}>✦</span>
          </span>
        ))}
      </div>
      <style>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-33.33%); }
        }
      `}</style>
    </div>
  )
}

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
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#F8F4EA' }}>
        <div
          className="h-10 w-10 rounded-full border-2 animate-spin"
          style={{ borderColor: '#E0D5B0', borderTopColor: '#C9A84C' }}
          aria-label="جاري التحميل"
        />
      </div>
    )
  }

  const featured5 = featuredProducts.slice(0, 5)

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">

        {/* ══════════════════════════════════════════════════════
            HERO
        ══════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden" style={{ background: '#0A1729' }}>

          <div
            className="absolute pointer-events-none"
            style={{
              top: -120, right: -120, width: 420, height: 420, borderRadius: '50%',
              border: '1px solid rgba(201,168,76,0.08)',
            }}
          />
          <div
            className="absolute pointer-events-none"
            style={{
              bottom: -160, left: -140, width: 360, height: 360, borderRadius: '50%',
              border: '1px solid rgba(201,168,76,0.06)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: 'radial-gradient(circle at 50% 0%, rgba(201,168,76,0.07), transparent 60%)',
            }}
          />

          <div className="relative flex flex-col items-center text-center px-5 py-16 lg:px-16 lg:py-24 max-w-3xl mx-auto">

            <div className="relative w-24 h-24 lg:w-36 lg:h-36 mb-6 lg:mb-8">
              <div
                className="absolute -inset-3 rounded-full"
                style={{ border: '1px solid rgba(201,168,76,0.25)' }}
              />
              <Image src="/logo.png" alt="Opal Gallery" fill className="object-contain" priority />
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div style={{ width: 28, height: 1, background: 'rgba(201,168,76,0.5)' }} />
              <span style={{ letterSpacing: 4, color: '#C9A84C' }} className="text-[11px] lg:text-sm font-medium">
                FINE ART GALLERY
              </span>
              <div style={{ width: 28, height: 1, background: 'rgba(201,168,76,0.5)' }} />
            </div>

            <h1
              style={{ fontFamily: 'serif', fontWeight: 700, color: '#F5F0E0', letterSpacing: 1 }}
              className="text-3xl lg:text-5xl mb-5 lg:mb-6"
            >
              لوحات فنية تروي حكايتك
            </h1>

            <p
              style={{ color: 'rgba(245,240,224,0.55)', lineHeight: 1.9 }}
              className="text-sm lg:text-base max-w-xl mb-9 lg:mb-10"
            >
              اكتشف مجموعتنا الفريدة من اللوحات الفنية الراقية — كل لوحة تحمل قصة
              وتضيف لمسة جمال لمنزلك
            </p>

            <div className="flex gap-3 flex-wrap justify-center mb-12 lg:mb-16">
              <Link href="/shop">
                <button
                  style={{
                    background: 'linear-gradient(135deg, #E0C170, #C9A84C)',
                    color: '#0A1729',
                    border: 'none', padding: '14px 32px',
                    fontWeight: 700, letterSpacing: 1,
                    cursor: 'pointer', fontFamily: 'inherit',
                    display: 'flex', alignItems: 'center', gap: 8,
                    boxShadow: '0 8px 24px -8px rgba(201,168,76,0.5)',
                  }}
                  className="text-xs"
                >
                  تصفح المجموعة <ArrowLeft size={15} />
                </button>
              </Link>
              <Link href="/about">
                <button
                  style={{
                    background: 'rgba(245,240,224,0.04)',
                    color: 'rgba(245,240,224,0.8)',
                    border: '1px solid rgba(245,240,224,0.18)',
                    padding: '14px 28px',
                    cursor: 'pointer', fontFamily: 'inherit',
                  }}
                  className="text-xs"
                >
                  تعرّف علينا
                </button>
              </Link>
            </div>

            <div
              className="grid grid-cols-3 w-full max-w-md"
              style={{ borderTop: '1px solid rgba(201,168,76,0.12)', paddingTop: '1.5rem' }}
            >
              {[
                { num: `${products.length}+`, label: 'لوحة فنية', sub: 'في المعرض' },
                { num: '٥٠+', label: 'فنان', sub: 'مبدع' },
                { num: '١٠٠٠+', label: 'عميل', sub: '' },
              ].map((s, i) => (
                <div
                  key={s.label}
                  style={{
                    padding: '0 8px',
                    borderLeft: i < 2 ? '1px solid rgba(201,168,76,0.1)' : 'none',
                  }}
                >
                  <p
                    style={{ fontFamily: 'serif', fontWeight: 700, color: '#C9A84C', lineHeight: 1 }}
                    className="text-lg lg:text-2xl mb-1.5"
                  >
                    {s.num}
                  </p>
                  <p
                    style={{ color: 'rgba(245,240,224,0.5)', letterSpacing: 0.5 }}
                    className="text-[10px] lg:text-xs"
                  >
                    {s.label}
                    {s.sub && (
                      <>
                        <br />
                        <span style={{ opacity: 0.6 }}>{s.sub}</span>
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div style={{ height: 3, background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)' }} />
        </section>

        {/* ══════════════════════════════════════════════════════
            OFFERS BANNER — بانر العروض المتحرك (بيتحكم فيه من /admin/offers)
        ══════════════════════════════════════════════════════ */}
        <OffersBanner offers={bannerOffers} />

        {/* ── MARQUEE ── */}
        <MarqueeText />

        {/* ══════════════════════════════════════════════════════
            FEATURES BAR
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#FFFFFF', borderBottom: '1px solid #E0D5B0' }}>
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-3">
              {[
                { icon: Truck,  title: 'شحن مجاني',   desc: 'للطلبات فوق ٤٠٠٠ ج.م — توصيل آمن لباب منزلك' },
                { icon: Shield, title: 'ضمان الجودة', desc: 'جميع لوحاتنا أصلية ١٠٠٪، مرفقة بشهادة أصالة' },
                { icon: Star,   title: 'تغليف فاخر',  desc: 'عناية فائقة بتغليف وحماية كل عمل فني' },
              ].map((item, i) => (
                <div key={i} className="md:border-l" style={{
                  padding: '1.5rem 1.5rem',
                  display: 'flex', alignItems: 'center', gap: 16,
                  borderColor: '#E0D5B0',
                  borderBottom: i < 2 ? '1px solid #E0D5B0' : 'none',
                }}>
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%',
                    background: 'rgba(201,168,76,0.08)',
                    border: '1px solid rgba(201,168,76,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, color: '#C9A84C',
                  }}>
                    <item.icon size={19} />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0A1729', marginBottom: 3 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#888', lineHeight: 1.5 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════
            TRACK ORDER CTA
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#F8F4EA', borderBottom: '1px solid #E0D5B0' }}>
          <div className="container mx-auto px-4 py-6">
            <div
              className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl px-6 py-5"
              style={{ background: '#FFFFFF', border: '1px solid #E0D5B0' }}
            >
              <div className="flex items-center gap-3 text-center sm:text-right">
                <div
                  style={{
                    width: 44, height: 44, borderRadius: '50%',
                    background: 'rgba(201,168,76,0.08)',
                    border: '1px solid rgba(201,168,76,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, color: '#C9A84C',
                  }}
                >
                  <Truck size={19} />
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14, color: '#0A1729' }}>عندك طلب قيد التوصيل؟</p>
                  <p style={{ fontSize: 12, color: '#888' }}>تابع حالة طلبك لحظة بلحظة برقم الطلب وإيميلك</p>
                </div>
              </div>
              <Link
                href="/track-order"
                className="flex-shrink-0 px-6 py-2.5 rounded-lg text-sm font-bold transition-colors"
                style={{ background: '#0A1729', color: '#E8C96A' }}
              >
                تتبع طلبك
              </Link>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════
            FEATURED PRODUCTS
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#F8F4EA' }} className="py-12 lg:py-20">
          <div className="container mx-auto px-4">

            <div className="flex flex-col sm:flex-row sm:items-end items-start justify-between gap-3 mb-8 lg:mb-10">
              <div>
                <p style={{ fontSize: 11, letterSpacing: 4, color: '#A07830', marginBottom: 6 }}>FEATURED WORKS</p>
                <h2 style={{ fontFamily: 'serif', fontWeight: 700, color: '#0D1F3C' }} className="text-2xl lg:text-3xl">
                  اللوحات المميزة
                </h2>
                <div style={{ width: 40, height: 3, background: '#C9A84C', marginTop: 10, borderRadius: 2 }} />
              </div>
              <Link href="/shop?featured=true" style={{
                display: 'flex', alignItems: 'center', gap: 6,
                fontSize: 13, color: '#A07830', textDecoration: 'none',
                border: '1px solid rgba(160,120,48,0.3)',
                padding: '8px 16px',
              }}>
                عرض الكل <ArrowLeft size={14} />
              </Link>
            </div>

            {featured5.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">

                {featured5[0] && (
                  <Link href={`/shop/${featured5[0].id}`} className="block sm:col-span-2 lg:col-span-5 lg:row-span-2">
                    <div className="group relative overflow-hidden cursor-pointer h-[320px] lg:h-full lg:min-h-[480px]" style={{
                      border: '1px solid rgba(201,168,76,0.2)',
                    }}>
                      <Image src={featured5[0].image} alt={featured5[0].titleAr} fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 1024px) 100vw, 40vw" />
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(to top, rgba(10,23,41,0.85) 0%, transparent 50%)',
                      }} />
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.25rem' }}>
                        <p style={{ fontSize: 10, letterSpacing: 3, color: '#C9A84C', marginBottom: 6 }}>اللوحة الرئيسية</p>
                        <h3 style={{ fontFamily: 'serif', fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                          {featured5[0].titleAr}
                        </h3>
                        <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{featured5[0].artistAr}</p>
                        <div style={{
                          marginTop: 12, display: 'inline-flex', alignItems: 'center', gap: 6,
                          background: '#C9A84C', color: '#0A1729', padding: '7px 16px',
                          fontSize: 12, fontWeight: 700,
                        }}>
                          {Number(featured5[0].price).toLocaleString('ar-EG')} ج.م <ArrowLeft size={12} />
                        </div>
                      </div>
                    </div>
                  </Link>
                )}

                {featured5.slice(1, 5).map((product) => (
                  <Link key={product.id} href={`/shop/${product.id}`} className="block lg:col-span-3">
                    <div className="group relative overflow-hidden cursor-pointer aspect-[4/3]" style={{
                      border: '1px solid rgba(201,168,76,0.15)',
                    }}>
                      <Image src={product.image} alt={product.titleAr} fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="(max-width: 1024px) 50vw, 25vw" />
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(to top, rgba(10,23,41,0.8) 0%, transparent 60%)',
                        opacity: 0, transition: 'opacity 0.3s',
                      }}
                        className="group-hover:opacity-100"
                      />
                      <div style={{
                        position: 'absolute', bottom: 0, left: 0, right: 0,
                        padding: '12px', opacity: 0, transition: 'opacity 0.3s',
                        transform: 'translateY(8px)',
                      }}
                        className="group-hover:opacity-100 group-hover:translate-y-0"
                      >
                        <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', fontFamily: 'serif' }}>
                          {product.titleAr}
                        </p>
                        <p style={{ fontSize: 11, color: '#C9A84C', marginTop: 2 }}>
                          {Number(product.price).toLocaleString('ar-EG')} ج.م
                        </p>
                      </div>
                      <div style={{
                        position: 'absolute', top: 8, right: 8,
                        background: 'rgba(10,23,41,0.7)', color: '#C9A84C',
                        fontSize: 9, letterSpacing: 1, padding: '3px 8px',
                        border: '1px solid rgba(201,168,76,0.4)',
                      }}>
                        مميز
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#888', padding: '3rem' }}>لا توجد لوحات مميزة حالياً</p>
            )}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════
            ✅ NEW ARRIVALS — وصل حديثاً
        ══════════════════════════════════════════════════════ */}
        {newProducts.length > 0 && (
          <section style={{ background: '#0A1729' }} className="py-12 lg:py-20">
            <div className="container mx-auto px-4">

              {/* العنوان */}
              <div className="flex flex-col sm:flex-row sm:items-end items-start justify-between gap-3 mb-8 lg:mb-10">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <p style={{ fontSize: 11, letterSpacing: 4, color: '#C9A84C' }}>NEW ARRIVALS</p>
                    {/* pulse badge */}
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 5,
                      background: 'rgba(201,168,76,0.12)',
                      border: '1px solid rgba(201,168,76,0.35)',
                      color: '#C9A84C', fontSize: 10, fontWeight: 700,
                      padding: '3px 10px', letterSpacing: 1,
                    }}>
                      <span style={{
                        width: 6, height: 6, borderRadius: '50%',
                        background: '#C9A84C',
                        display: 'inline-block',
                        animation: 'pulse-dot 1.5s ease-in-out infinite',
                      }} />
                      جديد
                    </span>
                  </div>
                  <h2 style={{ fontFamily: 'serif', fontWeight: 700, color: '#F5F0E0' }} className="text-2xl lg:text-3xl">
                    وصل حديثاً
                  </h2>
                  <div style={{ width: 40, height: 3, background: '#C9A84C', marginTop: 10, borderRadius: 2 }} />
                </div>
                <Link
                  href="/shop?sort=new-arrivals"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    fontSize: 13, color: '#C9A84C', textDecoration: 'none',
                    border: '1px solid rgba(201,168,76,0.3)',
                    padding: '8px 16px',
                  }}
                >
                  عرض الكل <ArrowLeft size={14} />
                </Link>
              </div>

              {/* Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {newProducts.slice(0, 8).map((product, idx) => (
                  <Link key={product.id} href={`/shop/${product.id}`}>
                    <div
                      className="group relative overflow-hidden cursor-pointer"
                      style={{
                        border: '1px solid rgba(201,168,76,0.2)',
                        background: 'rgba(255,255,255,0.03)',
                        transition: 'border-color 0.3s',
                      }}
                    >
                      {/* صورة */}
                      <div className="relative aspect-[3/4] overflow-hidden">
                        <Image
                          src={product.image}
                          alt={product.titleAr}
                          fill
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        />
                        {/* overlay عند hover */}
                        <div style={{
                          position: 'absolute', inset: 0,
                          background: 'linear-gradient(to top, rgba(10,23,41,0.88) 0%, transparent 55%)',
                        }} />

                        {/* شارة NEW */}
                        <div style={{
                          position: 'absolute', top: 10, right: 10,
                          display: 'flex', alignItems: 'center', gap: 4,
                          background: '#C9A84C', color: '#0A1729',
                          fontSize: 9, fontWeight: 800, letterSpacing: 1.5,
                          padding: '4px 10px',
                        }}>
                          <Sparkles size={10} />
                          NEW
                        </div>

                        {/* خصم إن وجد */}
                        {product.discount_percentage && (
                          <div style={{
                            position: 'absolute', top: 10, left: 10,
                            background: '#dc2626', color: '#fff',
                            fontSize: 10, fontWeight: 700,
                            padding: '3px 8px',
                          }}>
                            خصم {product.discount_percentage}%
                          </div>
                        )}

                        {/* المعلومات */}
                        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '14px 12px' }}>
                          <h3 style={{
                            fontFamily: 'serif', fontSize: 15, fontWeight: 700,
                            color: '#F5F0E0', marginBottom: 3, lineHeight: 1.3,
                          }}>
                            {product.titleAr}
                          </h3>
                          <p style={{ fontSize: 11, color: 'rgba(201,168,76,0.8)', marginBottom: 8 }}>
                            {product.artistAr}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div>
                              {product.old_price && (
                                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textDecoration: 'line-through', marginLeft: 6 }}>
                                  {Number(product.old_price).toLocaleString('ar-EG')}
                                </span>
                              )}
                              <span style={{ fontSize: 14, fontWeight: 700, color: '#C9A84C' }}>
                                {Number(product.price).toLocaleString('ar-EG')} ج.م
                              </span>
                            </div>
                            <span style={{
                              fontSize: 11, color: 'rgba(245,240,224,0.5)',
                              display: 'flex', alignItems: 'center', gap: 4,
                              opacity: 0, transition: 'opacity 0.3s',
                            }}
                              className="group-hover:opacity-100"
                            >
                              اعرض <ArrowLeft size={11} />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              <style>{`
                @keyframes pulse-dot {
                  0%, 100% { opacity: 1; transform: scale(1); }
                  50% { opacity: 0.5; transform: scale(1.4); }
                }
              `}</style>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════
            CATEGORIES
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#0A1729' }} className="py-12 lg:py-20">
          <div className="container mx-auto px-4">

            <div className="flex flex-col sm:flex-row sm:items-end items-start justify-between gap-3 mb-8 lg:mb-10">
              <div>
                <p style={{ fontSize: 11, letterSpacing: 4, color: '#C9A84C', marginBottom: 6 }}>OUR COLLECTION</p>
                <h2 style={{ fontFamily: 'serif', fontWeight: 700, color: '#F5F0E0' }} className="text-2xl lg:text-3xl">
                  تصفح حسب التصنيف
                </h2>
                <div style={{ width: 40, height: 3, background: '#C9A84C', marginTop: 10, borderRadius: 2 }} />
              </div>
              <Link href="/shop" style={{
                fontSize: 13, color: '#C9A84C', textDecoration: 'none',
                border: '1px solid rgba(201,168,76,0.3)', padding: '8px 16px',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                كل التصنيفات <ArrowLeft size={14} />
              </Link>
            </div>

            {dynamicCategories.length === 0 ? (
              <p style={{ textAlign: 'center', color: 'rgba(245,240,224,0.4)', padding: '3rem' }}>
                لا توجد تصنيفات حالياً
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {dynamicCategories.map((category, index) => {
                  const catProduct = products.find(p => p.category === category.id)
                  const count = products.filter(p => p.category === category.id).length

                  return (
                    <Link key={`${category.id}-${index}`} href={`/shop?category=${encodeURIComponent(category.id)}`}>
                      <div className="group relative aspect-[4/3] overflow-hidden cursor-pointer" style={{
                        border: '1px solid rgba(201,168,76,0.2)',
                      }}>
                        {catProduct ? (
                          <Image
                            src={catProduct.image}
                            alt={category.nameAr}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-110"
                            sizes="(max-width: 1024px) 50vw, 25vw"
                          />
                        ) : (
                          <div style={{
                            position: 'absolute', inset: 0,
                            background: 'linear-gradient(135deg, #0D1F3C, #1a3a5c)',
                          }} />
                        )}

                        <div style={{
                          position: 'absolute', inset: 0,
                          background: 'linear-gradient(to top, rgba(10,23,41,0.92) 0%, rgba(10,23,41,0.4) 60%, rgba(10,23,41,0.1) 100%)',
                          transition: 'background 0.3s',
                        }} />

                        <div className="absolute inset-0 flex flex-col justify-end p-4">
                          <div style={{
                            display: 'inline-block', width: 32, height: 2,
                            background: '#C9A84C', marginBottom: 10,
                            transition: 'width 0.3s',
                          }}
                            className="group-hover:w-full"
                          />
                          <h3 style={{
                            fontFamily: 'serif', fontSize: 17, fontWeight: 700,
                            color: '#F5F0E0', marginBottom: 4,
                          }}>
                            {category.nameAr}
                          </h3>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: 11, color: 'rgba(245,240,224,0.5)' }}>
                              {count} {count === 1 ? 'لوحة' : 'لوحات'}
                            </span>
                            <span style={{
                              fontSize: 11, color: '#C9A84C',
                              display: 'flex', alignItems: 'center', gap: 4,
                              opacity: 0, transition: 'opacity 0.3s',
                            }}
                              className="group-hover:opacity-100"
                            >
                              تصفح الآن <ArrowLeft size={12} />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════
            CTA
        ══════════════════════════════════════════════════════ */}
        <section style={{
          background: '#F8F4EA',
          borderTop: '1px solid #E0D5B0',
        }} className="py-12 lg:py-20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 sm:grid-cols-2" style={{
              background: '#0A1729',
              overflow: 'hidden',
            }}>
              <div className="relative px-6 py-10 lg:px-16 lg:py-16">
                <div className="hidden sm:block" style={{
                  position: 'absolute', top: 0, bottom: 0, left: 0,
                  width: 3, background: 'linear-gradient(to bottom, transparent, #C9A84C, transparent)',
                }} />
                <p style={{ fontSize: 10, letterSpacing: 4, color: '#C9A84C', marginBottom: 16 }}>OPAL GALLERY</p>
                <h2 style={{
                  fontFamily: 'serif',
                  fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3, marginBottom: 16,
                }} className="text-2xl lg:text-4xl">
                  حوّل منزلك<br />إلى معرض فني
                </h2>
                <p style={{ fontSize: 14, color: 'rgba(245,240,224,0.6)', lineHeight: 1.8, marginBottom: 28, maxWidth: 340 }}>
                  اختر من مجموعتنا المتنوعة من اللوحات الفنية الأصيلة التي تناسب ذوقك وديكور منزلك
                </p>
                <Link href="/shop">
                  <button style={{
                    background: '#C9A84C', color: '#0A1729',
                    border: 'none', padding: '13px 32px',
                    fontSize: 14, fontWeight: 700, letterSpacing: 1,
                    cursor: 'pointer', fontFamily: 'inherit',
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                  }}>
                    ابدأ التسوق الآن <ArrowLeft size={16} />
                  </button>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-0.5 min-h-[220px] sm:min-h-0">
                {products.slice(0, 4).map((p) => (
                  <div key={p.id} className="relative aspect-square">
                    <Image src={p.image} alt={p.titleAr} fill className="object-cover" sizes="(max-width: 1024px) 50vw, 25vw" />
                    <div style={{
                      position: 'absolute', inset: 0,
                      background: 'rgba(10,23,41,0.3)',
                    }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}
