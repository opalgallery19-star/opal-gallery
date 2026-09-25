import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'

// ================================================================
// Layout مشترك لصفحات "الثقة" القانونية (سياسة الخصوصية، الشروط
// والأحكام، سياسة الاسترجاع). بيوحّد شكل الهيرو والعناوين بدل ما
// كل صفحة تكرر نفس الـ style الخاص بموقع Opal Gallery.
// ================================================================
export function LegalPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  children,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  lastUpdated?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">
        {/* ── HERO ── */}
        <section className="relative py-20 overflow-hidden" style={{ background: '#0A1729' }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(201,168,76,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
            background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)',
          }} />
          <div className="relative z-10 container mx-auto px-4 text-center">
            <span style={{
              fontSize: 11, letterSpacing: 5, color: '#C9A84C',
              display: 'block', marginBottom: 16, fontWeight: 500,
            }}>
              {eyebrow}
            </span>
            <h1 style={{
              fontFamily: 'serif', fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
              fontWeight: 700, color: '#FFFFFF', marginBottom: 12,
            }}>
              {title}
            </h1>
            {subtitle && (
              <p style={{ fontSize: 15, color: 'rgba(245,240,224,0.75)', maxWidth: 560, margin: '0 auto' }}>
                {subtitle}
              </p>
            )}
            {lastUpdated && (
              <p style={{ fontSize: 12, color: 'rgba(245,240,224,0.5)', marginTop: 16 }}>
                آخر تحديث: {lastUpdated}
              </p>
            )}
          </div>
        </section>

        {/* ── المحتوى ── */}
        <section className="py-14">
          <div
            className="container mx-auto px-4 max-w-3xl"
            style={{ color: '#3a3a3a', lineHeight: 2, fontSize: 15.5 }}
          >
            {children}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

// عنوان فرعي داخل صفحة قانونية (h2 موحّد الشكل)
export function LegalSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="mb-9">
      <h2 style={{
        fontFamily: 'serif', fontSize: 20, fontWeight: 700,
        color: '#0D1F3C', marginBottom: 12,
        paddingBottom: 10, borderBottom: '1px solid #E0D5B0',
      }}>
        {title}
      </h2>
      <div>{children}</div>
    </div>
  )
}
