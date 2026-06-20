import Image from 'next/image'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Card, CardContent } from '@/components/ui/card'
import { Palette, Award, Heart, Users, ArrowLeft } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">

        {/* ── HERO ── */}
        <section className="relative py-28 overflow-hidden" style={{ background: '#0A1729' }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(201,168,76,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
            background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)'
          }} />

          <div className="relative z-10 container mx-auto px-4 text-center">
            <span style={{
              fontSize: 11, letterSpacing: 5, color: '#C9A84C',
              display: 'block', marginBottom: 16, fontWeight: 500
            }}>
              OPAL GALLERY
            </span>
            <h1 style={{
              fontFamily: 'serif', fontSize: 'clamp(2rem, 4vw, 3rem)',
              fontWeight: 700, color: '#FFFFFF', marginBottom: 16
            }}>
              من نحن
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 20 }}>
              <div style={{ height: 1, width: 50, background: '#C9A84C' }} />
              <div style={{ width: 7, height: 7, background: '#C9A84C', transform: 'rotate(45deg)' }} />
              <div style={{ height: 1, width: 50, background: '#C9A84C' }} />
            </div>
            <p style={{ fontSize: 17, color: 'rgba(245,240,224,0.75)', maxWidth: 560, margin: '0 auto' }}>
              Opal Gallery — وجهتك الأولى للوحات الفنية الراقية في مصر
            </p>
          </div>
        </section>

        {/* ── STORY ── */}
        <section className="py-20" style={{ background: '#FFFFFF' }}>
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <span style={{ fontSize: 11, letterSpacing: 4, color: '#A07830', display: 'block', marginBottom: 8 }}>
                  OUR STORY
                </span>
                <h2 style={{
                  fontFamily: 'serif', fontSize: '1.9rem', fontWeight: 700,
                  color: '#0D1F3C', marginBottom: 24
                }}>
                  قصتنا
                </h2>
                <div className="space-y-4" style={{ color: '#555', lineHeight: 1.9, fontSize: 16 }}>
                  <p>
                    بدأت رحلة Opal Gallery من شغف عميق بالفن والجمال. آمنا بأن كل منزل يستحق لمسة فنية تحكي قصة وتضفي روحاً على المكان.
                  </p>
                  <p>
                    نعمل مع نخبة من الفنانين الموهوبين من مختلف أنحاء الوطن العربي، لنقدم لكم مجموعة فريدة من اللوحات التي تجمع بين الأصالة والمعاصرة.
                  </p>
                  <p>
                    كل لوحة في مجموعتنا تمر برحلة دقيقة من الاختيار والفحص لضمان أعلى معايير الجودة والأصالة، لأننا نؤمن بأن الفن الحقيقي يستحق العناية الفائقة.
                  </p>
                </div>
              </div>

              <div className="relative" style={{ aspectRatio: '4/3' }}>
                <div style={{
                  position: 'absolute', inset: 0,
                  border: '2px solid #C9A84C', borderRadius: 8,
                  overflow: 'hidden'
                }}>
                  <Image
                    src="aboutphoto.png"
                    alt="Opal Gallery"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(135deg, rgba(10,23,41,0.25), transparent)'
                  }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── VALUES ── */}
        <section className="py-20" style={{ background: '#F8F4EA', borderTop: '1px solid #E0D5B0' }}>
          <div className="container mx-auto px-4">
            <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
              <span style={{ fontSize: 11, letterSpacing: 5, color: '#A07830', display: 'block', marginBottom: 8 }}>
                WHAT WE STAND FOR
              </span>
              <h2 style={{ fontFamily: 'serif', fontSize: '1.8rem', fontWeight: 700, color: '#0D1F3C' }}>
                قيمنا
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 12 }}>
                <div style={{ height: 1, width: 60, background: '#C9A84C' }} />
                <div style={{ width: 8, height: 8, background: '#C9A84C', transform: 'rotate(45deg)' }} />
                <div style={{ height: 1, width: 60, background: '#C9A84C' }} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: Palette, title: 'الأصالة', desc: 'جميع لوحاتنا أصلية ومعتمدة من الفنانين مباشرة' },
                { icon: Award,   title: 'الجودة',  desc: 'معايير صارمة في اختيار وفحص كل قطعة فنية' },
                { icon: Heart,   title: 'الشغف',   desc: 'حب الفن هو ما يدفعنا لتقديم الأفضل دائماً' },
                { icon: Users,   title: 'العملاء', desc: 'رضا عملائنا هو غايتنا وأولويتنا القصوى' },
              ].map((item, i) => (
                <Card key={i} className="text-center" style={{ border: '1px solid #E0D5B0', background: '#FFFFFF' }}>
                  <CardContent className="pt-8 pb-6">
                    <div style={{
                      width: 60, height: 60, borderRadius: '50%',
                      border: '1px solid rgba(201,168,76,0.5)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      margin: '0 auto 16px'
                    }}>
                      <item.icon style={{ width: 26, height: 26, color: '#C9A84C' }} />
                    </div>
                    <h3 style={{ fontWeight: 700, fontSize: 16, color: '#0D1F3C', marginBottom: 8 }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: 13, color: '#888', lineHeight: 1.6 }}>
                      {item.desc}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="relative py-20 overflow-hidden" style={{ background: '#0A1729' }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(201,168,76,0.1) 1px, transparent 1px)',
            backgroundSize: '28px 28px'
          }} />
          <div className="relative z-10 container mx-auto px-4 text-center">
            <p style={{ fontSize: 11, letterSpacing: 5, color: '#C9A84C', marginBottom: 12 }}>
              JOIN US
            </p>
            <h2 style={{
              fontFamily: 'serif', fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
              fontWeight: 700, color: '#FFFFFF', marginBottom: 16
            }}>
              ابدأ رحلتك الفنية معنا
            </h2>
            <p style={{
              color: 'rgba(245,240,224,0.75)', maxWidth: 560,
              margin: '0 auto 32px', fontSize: 15, lineHeight: 1.8
            }}>
              اكتشف مجموعتنا المتنوعة من اللوحات الفنية الراقية واختر ما يناسب ذوقك ومساحتك
            </p>
            <Link href="/shop">
              <button style={{
                background: '#C9A84C', color: '#1A1209',
                border: 'none', padding: '14px 40px',
                fontSize: 16, fontWeight: 700, letterSpacing: 1,
                cursor: 'pointer', display: 'inline-flex',
                alignItems: 'center', gap: 8
              }}>
                تصفح المتجر
                <ArrowLeft className="h-5 w-5" />
              </button>
            </Link>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  )
}