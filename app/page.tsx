'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Truck, Shield, Star, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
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
  const currentProduct = featured5[activeSlide]

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">

        {/* ══════════════════════════════════════════════════════
            HERO — تقسيم: يسار نص + يمين صورة كبيرة كـ featured
        ══════════════════════════════════════════════════════ */}
        <section style={{ background: '#0A1729', minHeight: '92vh', display: 'flex', flexDirection: 'column' }}>

          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', minHeight: '92vh' }}>

            {/* ── يمين: صورة اللوحة المميزة (تتبدل) ── */}
            <div style={{ position: 'relative', overflow: 'hidden' }}>
              {featured5.length > 0 && currentProduct ? (
                <>
                  <Image
                    key={currentProduct.id}
                    src={currentProduct.image}
                    alt={currentProduct.titleAr}
                    fill
                    className="object-cover"
                    style={{ transition: 'opacity 0.8s ease' }}
                    sizes="50vw"
                    priority
                  />
                  {/* gradient overlay */}
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(to left, rgba(10,23,41,0) 0%, rgba(10,23,41,0.35) 100%)',
                  }} />
                  {/* اسم اللوحة */}
                  <div style={{
                    position: 'absolute', bottom: 32, right: 24,
                    background: 'rgba(10,23,41,0.75)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(225, 184, 71, 0.4)',
                    padding: '12px 20px', borderRadius: 8,
                  }}>
                    <p style={{ fontSize: 20, color: '#C9A84C', letterSpacing: 2, marginBottom: 4 }}>
                      اللوحة المميزة
                    </p>
                    <p style={{ fontSize: 15, fontWeight: 700, color: '#F5F0E0', fontFamily: 'serif' }}>
                      {currentProduct.titleAr}
                    </p>
                    <p style={{ fontSize: 15, color: 'rgba(245,240,224,0.6)', marginTop: 2 }}>
                      {currentProduct.artistAr}
                    </p>
                  </div>

                  {/* Dots */}
                  <div style={{
                    position: 'absolute', bottom: 32, left: '50%',
                    transform: 'translateX(-50%)',
                    display: 'flex', gap: 6,
                  }}>
                    {featured5.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setActiveSlide(i)}
                        style={{
                          width: i === activeSlide ? 24 : 6,
                          height: 6, borderRadius: 3,
                          background: i === activeSlide ? '#C9A84C' : 'rgba(255,255,255,0.3)',
                          border: 'none', cursor: 'pointer',
                          transition: 'all 0.3s',
                          padding: 0,
                        }}
                      />
                    ))}
                  </div>

                  {/* أزرار التنقل */}
                  <button
                    onClick={() => setActiveSlide(p => (p - 1 + featured5.length) % featured5.length)}
                    style={{
                      position: 'absolute', top: '50%', left: 16,
                      transform: 'translateY(-50%)',
                      background: 'rgba(10,23,41,0.6)', border: '1px solid rgba(201,168,76,0.3)',
                      color: '#C9A84C', width: 50, height: 50, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronLeft size={50} />
                  </button>
                  <button
                    onClick={() => setActiveSlide(p => (p + 1) % featured5.length)}
                    style={{
                      position: 'absolute', top: '50%', right: 16,
                      transform: 'translateY(-50%)',
                      background: 'rgba(10,23,41,0.6)', border: '1px solid rgba(201,168,76,0.3)',
                      color: '#C9A84C', width: 50, height: 50, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <ChevronRight size={50} />
                  </button>
                </>
              ) : (
                <div style={{
                  inset: 0, position: 'absolute',
                  background: 'linear-gradient(135deg, #0A1729, #1a2e4a)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Image src="/logo.png" alt="Opal Gallery" width={200} height={200} style={{ opacity: 0.3 }} />
                </div>
              )}
            </div>

            {/* ── يسار: اللوجو الكبير + النص ── */}
            <div style={{
              display: 'flex', flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '3rem 3.5rem',
              position: 'relative',
            }}>

              {/* فاصل ذهبي عمودي يمين */}
              <div style={{
                position: 'absolute', right: 0, top: 0, bottom: 0,
                width: 1,
                background: 'linear-gradient(to bottom, transparent, rgba(201,168,76,0.3), transparent)',
              }} />

              {/* ── الجزء العلوي: اللوجو صغير + اسم المعرض ── */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: '1rem' }}>
                <div style={{ position: 'absolute', left: 80 , top: 300, flexShrink: 0 }}>
                   
                  <Image src="/logo.png" alt="Opal" width={222} height={152}
                    style={{  display: 'block' }} />
                </div>
                <div>
                  <div style={{ fontFamily: 'serif', fontSize: 120, fontWeight: 700, color: '#F5F0E0', letterSpacing: 4, lineHeight: 1 }}>OPAL</div>
                  <div style={{ fontSize: 30, letterSpacing: 5, color: '#C9A84C', marginTop: 3 }}>G A L L E R Y</div>
                </div>
              </div>

              {/* ── الجزء الأوسط: النص الرئيسي ── */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '2rem 0' }}>

                {/* خط ذهبي قصير + تصنيف */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <div style={{ width: 32, height: 1, background: '#C9A84C' }} />
                  <span style={{ fontSize: 23, letterSpacing: 4, color: '#C9A84C' }}>
                    FINE ART GALLERY
                  </span>
                </div>

                {/* العنوان الكبير */}
                <h1 style={{
                  fontFamily: 'serif',
                  fontSize: 'clamp(2.8rem, 4vw, 4.5rem)',
                  fontWeight: 700, color: '#FFFFFF',
                  lineHeight: 1.15, marginBottom: 8,
                  letterSpacing: -1,
                }}>
                  
                  <br />
                  <span style={{
                    color: 'transparent',
                    WebkitTextStroke: '1.5px #C9A84C',
                  }}>
                    
                  </span>
                  <br />
                  <span style={{ color: '#C9A84C', fontSize: '0.75em' }}></span>
                </h1>

                

                {/* الوصف */}
                <p style={{
                  color: 'rgba(245,240,224,0.55)',
                  fontSize: 14, lineHeight: 1.85,
                  maxWidth: 240, marginBottom: 32,
                }}>
                  اكتشف مجموعتنا الفريدة من اللوحات الفنية الراقية —
                  كل لوحة تحمل قصة وتضيف لمسة جمال لمنزلك
                </p>

                {/* الأزرار */}
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <Link href="/shop">
                    <button style={{
                      background: '#C9A84C', color: '#0A1729',
                      border: 'none', padding: '13px 32px',
                      fontSize: 10, fontWeight: 700, letterSpacing: 1,
                      cursor: 'pointer', fontFamily: 'inherit',
                      display: 'flex', alignItems: 'center', gap: 8,
                      transition: 'opacity 0.2s',
                    }}>
                      تصفح المجموعة <ArrowLeft size={15} />
                    </button>
                  </Link>
                  <Link href="/about">
                    <button style={{
                      background: 'transparent', color: 'rgba(245,240,224,0.7)',
                      border: '1px solid rgba(245,240,224,0.2)', padding: '13px 24px',
                      fontSize: 10, cursor: 'pointer', fontFamily: 'inherit',
                    }}>
                      تعرّف علينا
                    </button>
                  </Link>
                </div>
              </div>

              {/* ── الجزء السفلي: الإحصائيات ── */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 0, borderTop: '1px solid rgba(201,168,76,0.1)',
                paddingTop: '1.5rem', paddingBottom: '1rem',
              }}>
                {[
                  { num: `${products.length}+`, label: 'لوحة فنية', sub: 'في المعرض' },
                  { num: '٥٠+', label: 'فنان', sub: 'مبدع' },
                  { num: '١٠٠٠+', label: 'عميل', sub: '' },
                ].map((s, i) => (
                  <div key={s.label} style={{
                    textAlign: 'center', padding: '0 8px',
                    borderLeft: i > 0 ? '1px solid rgba(201, 174, 98, 0.1)' : 'none',
                    borderRight: i < 2 ? '1px solid rgba(161, 127, 33, 0.1)' : 'none',
                  }}>
                    <p style={{
                      fontFamily: 'serif', fontSize: 19, fontWeight: 700,
                      color: '#8f752d', lineHeight: 1, marginBottom: 4,
                    }}>{s.num}</p>
                    <p style={{ fontSize: 11, color: 'rgba(245,240,224,0.5)', letterSpacing: 0.5 }}>
                      {s.label}
                      <br />
                      <span style={{ fontSize: 11, opacity: 0.6 }}>{s.sub}</span>
                    </p>
                  </div>
                ))}
              </div>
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
                <div key={i} style={{
                  padding: '2rem 2.5rem',
                  display: 'flex', alignItems: 'center', gap: 16,
                  borderLeft: i < 2 ? '1px solid #E0D5B0' : 'none',
                }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%',
                    background: 'rgba(201,168,76,0.08)',
                    border: '1px solid rgba(201,168,76,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, color: '#C9A84C',
                  }}>
                    <item.icon size={20} />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#0A1729', marginBottom: 3 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 13, color: '#888', lineHeight: 1.5 }}>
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
        <section style={{ background: '#F8F4EA' }} className="py-20">
          <div className="container mx-auto px-4">

            {/* العنوان */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
              <div>
                <p style={{ fontSize: 11, letterSpacing: 4, color: '#A07830', marginBottom: 6 }}>FEATURED WORKS</p>
                <h2 style={{ fontFamily: 'serif', fontSize: '1.8rem', fontWeight: 700, color: '#0D1F3C' }}>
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gridTemplateRows: 'auto', gap: 8 }}>

                {/* اللوحة الرئيسية الكبيرة */}
                {featured5[0] && (
                  <Link href={`/shop/${featured5[0].id}`} style={{ gridColumn: 'span 5', gridRow: 'span 2', display: 'block' }}>
                    <div className="group" style={{
                      position: 'relative', height: '100%', minHeight: 480,
                      overflow: 'hidden', cursor: 'pointer',
                      border: '1px solid rgba(201,168,76,0.2)',
                    }}>
                      <Image src={featured5[0].image} alt={featured5[0].titleAr} fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="40vw" />
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(to top, rgba(10,23,41,0.85) 0%, transparent 50%)',
                      }} />
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.5rem' }}>
                        <p style={{ fontSize: 10, letterSpacing: 3, color: '#C9A84C', marginBottom: 6 }}>اللوحة الرئيسية</p>
                        <h3 style={{ fontFamily: 'serif', fontSize: 22, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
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
                {featured5.slice(1, 5).map((product, i) => (
                  <Link key={product.id} href={`/shop/${product.id}`}
                    style={{ gridColumn: 'span 3.5', display: 'block' }}
                    className="[grid-column:span_3]"
                  >
                    <div className="group" style={{
                      position: 'relative', aspectRatio: '4/3',
                      overflow: 'hidden', cursor: 'pointer',
                      border: '1px solid rgba(201,168,76,0.15)',
                    }}>
                      <Image src={product.image} alt={product.titleAr} fill
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                        sizes="25vw" />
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
        <section style={{ background: '#0A1729' }} className="py-20">
          <div className="container mx-auto px-4">

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
              <div>
                <p style={{ fontSize: 11, letterSpacing: 4, color: '#C9A84C', marginBottom: 6 }}>OUR COLLECTION</p>
                <h2 style={{ fontFamily: 'serif', fontSize: '1.8rem', fontWeight: 700, color: '#F5F0E0' }}>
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
                      <div className="group" style={{
                        position: 'relative', aspectRatio: '4/3',
                        overflow: 'hidden', cursor: 'pointer',
                        border: '1px solid rgba(201,168,76,0.2)',
                      }}>
                        {/* خلفية: صورة منتج من التصنيف أو لون داكن */}
                        {catProduct ? (
                          <Image
                            src={catProduct.image}
                            alt={category.nameAr}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-110"
                            sizes="25vw"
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
                        <div style={{
                          position: 'absolute', inset: 0,
                          display: 'flex', flexDirection: 'column',
                          justifyContent: 'flex-end', padding: '1.25rem',
                        }}>
                          <div style={{
                            display: 'inline-block', width: 32, height: 2,
                            background: '#C9A84C', marginBottom: 10,
                            transition: 'width 0.3s',
                          }}
                            className="group-hover:w-full"
                          />
                          <h3 style={{
                            fontFamily: 'serif', fontSize: 18, fontWeight: 700,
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
        }} className="py-20">
          <div className="container mx-auto px-4">
            <div style={{
              background: '#0A1729',
              display: 'grid', gridTemplateColumns: '1fr 1fr',
              overflow: 'hidden',
            }}>
              {/* يسار: نص */}
              <div style={{ padding: '4rem', position: 'relative' }}>
                <div style={{
                  position: 'absolute', top: 0, bottom: 0, left: 0,
                  width: 3, background: 'linear-gradient(to bottom, transparent, #C9A84C, transparent)',
                }} />
                <p style={{ fontSize: 10, letterSpacing: 4, color: '#C9A84C', marginBottom: 16 }}>OPAL GALLERY</p>
                <h2 style={{
                  fontFamily: 'serif', fontSize: 'clamp(1.6rem, 2.5vw, 2.4rem)',
                  fontWeight: 700, color: '#FFFFFF', lineHeight: 1.3, marginBottom: 16,
                }}>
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

              {/* يمين: شبكة صور صغيرة */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                {products.slice(0, 4).map((p, i) => (
                  <div key={p.id} style={{ position: 'relative', aspectRatio: '1' }}>
                    <Image src={p.image} alt={p.titleAr} fill className="object-cover" sizes="25vw" />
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