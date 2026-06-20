'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Truck, Shield, Star, ArrowLeft } from 'lucide-react'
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
  const [dynamicCategories, setDynamicCategories] = useState<{ id: string; nameAr: string }[]>([])
  const [isMounted, setIsMounted] = useState(false)
  const [activeSlide, setActiveSlide] = useState(0)
  const sliderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) { setIsMounted(true); return }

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

  if (!isMounted) return null

  const featured5 = featuredProducts.slice(0, 5)

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">

        {/* ══════════════════════════════════════════════════════
            HERO — تصميم أرقى: لوجو واحد + خلفية مزخرفة + تايبوغرافي محسّن
        ══════════════════════════════════════════════════════ */}
        <section className="relative overflow-hidden" style={{ background: '#0A1729' }}>

          {/* زخارف خلفية ناعمة */}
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

            {/* ── اللوجو الدائري وحده ── */}
            <div className="relative w-24 h-24 lg:w-36 lg:h-36 mb-6 lg:mb-8">
              <div
                className="absolute -inset-3 rounded-full"
                style={{ border: '1px solid rgba(201,168,76,0.25)' }}
              />
              <Image src="/logo.png" alt="Opal Gallery" fill className="object-contain" priority />
            </div>

            {/* ── الفئة + خط ذهبي ── */}
            <div className="flex items-center gap-3 mb-5">
              <div style={{ width: 28, height: 1, background: 'rgba(201,168,76,0.5)' }} />
              <span style={{ letterSpacing: 4, color: '#C9A84C' }} className="text-[11px] lg:text-sm font-medium">
                FINE ART GALLERY
              </span>
              <div style={{ width: 28, height: 1, background: 'rgba(201,168,76,0.5)' }} />
            </div>

            {/* ── العنوان الرئيسي ── */}
            <h1
              style={{ fontFamily: 'serif', fontWeight: 700, color: '#F5F0E0', letterSpacing: 1 }}
              className="text-3xl lg:text-5xl mb-5 lg:mb-6"
            >
              لوحات فنية تروي حكايتك
            </h1>

            {/* ── الوصف ── */}
            <p
              style={{ color: 'rgba(245,240,224,0.55)', lineHeight: 1.9 }}
              className="text-sm lg:text-base max-w-xl mb-9 lg:mb-10"
            >
              اكتشف مجموعتنا الفريدة من اللوحات الفنية الراقية — كل لوحة تحمل قصة
              وتضيف لمسة جمال لمنزلك
            </p>

            {/* ── الأزرار ── */}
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

            {/* ── الإحصائيات ── */}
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

          {/* خط ذهبي سفلي */}
          <div style={{ height: 3, background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)' }} />
        </section>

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
            FEATURED PRODUCTS — Grid عصري
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#F8F4EA' }} className="py-12 lg:py-20">
          <div className="container mx-auto px-4">

            {/* العنوان */}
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

            {/* Grid مختلف الأحجام */}
            {featured5.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">

                {/* اللوحة الرئيسية الكبيرة */}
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

                {/* اللوحات الصغيرة (4 قطع) */}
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
                      {/* badge */}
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
            CATEGORIES — تصميم بطاقات أفقية أنيقة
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
                  // أول منتج في هذا التصنيف كـ background
                  const catProduct = products.find(p => p.category === category.id)
                  const count = products.filter(p => p.category === category.id).length

                  return (
                    <Link key={`${category.id}-${index}`} href={`/shop?category=${encodeURIComponent(category.id)}`}>
                      <div className="group relative aspect-[4/3] overflow-hidden cursor-pointer" style={{
                        border: '1px solid rgba(201,168,76,0.2)',
                      }}>
                        {/* خلفية: صورة منتج من التصنيف أو لون داكن */}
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

                        {/* overlay */}
                        <div style={{
                          position: 'absolute', inset: 0,
                          background: 'linear-gradient(to top, rgba(10,23,41,0.92) 0%, rgba(10,23,41,0.4) 60%, rgba(10,23,41,0.1) 100%)',
                          transition: 'background 0.3s',
                        }} />

                        {/* المحتوى */}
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
            CTA — قسم نهائي أنيق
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
              {/* نص */}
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

              {/* شبكة صور صغيرة */}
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
