'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ProductCard } from '@/components/shop/product-card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/lib/store'
import { useWishlistItems } from '@/lib/wishlist'
import { Heart, ArrowLeft } from 'lucide-react'

// ================================================================
// صفحة /wishlist — نسخة كاملة من المفضلة، بديل عن قائمة الهيدر
// الصغيرة (dropdown) اللي كانت الوسيلة الوحيدة لتصفح المفضلة.
// نفس مصدر البيانات (useWishlistItems) وبنفس مكوّن ProductCard
// المستخدم في صفحة المتجر، فالعميل يقدر يضيف للسلة أو يشيل من
// المفضلة بنفس التفاعل اللي اتعود عليه.
// ================================================================
export default function WishlistPage() {
  const router = useRouter()
  const { isAuthenticated, isHydrated } = useAuthStore()
  const { items, loading } = useWishlistItems()

  useEffect(() => {
    if (!isHydrated) return // لسه بنتحقق من حالة الدخول، متاخدش قرار لسه
    if (!isAuthenticated) {
      router.push('/signin')
    }
  }, [isHydrated, isAuthenticated, router])

  if (!isHydrated || !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
        <Header />
        <main className="flex-1 py-10">
          <div className="container mx-auto px-4 max-w-6xl">
            <Skeleton className="h-10 w-48 mb-8" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-96 w-full" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">
        {/* ── HERO ── */}
        <section className="relative py-16 overflow-hidden" style={{ background: '#0A1729' }}>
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
              YOUR SAVED PIECES
            </span>
            <h1 style={{
              fontFamily: 'serif', fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
              fontWeight: 700, color: '#FFFFFF', marginBottom: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
            }}>
              <Heart style={{ width: 28, height: 28, color: '#C9A84C' }} fill="#C9A84C" />
              المفضلة
            </h1>
            <p style={{ fontSize: 15, color: 'rgba(245,240,224,0.75)' }}>
              {loading
                ? 'جاري تحميل مفضلتك...'
                : `لديك ${items.length} منتج${items.length !== 1 ? 'ات' : ''} محفوظ${items.length !== 1 ? 'ة' : ''}`}
            </p>
          </div>
        </section>

        {/* ── المحتوى ── */}
        <section className="py-12">
          <div className="container mx-auto px-4 max-w-6xl">
            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-96 w-full" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <Heart className="h-16 w-16 mb-4" style={{ color: '#E0D5B0' }} />
                <h2 style={{ fontFamily: 'serif', fontSize: 22, fontWeight: 700, color: '#0D1F3C', marginBottom: 8 }}>
                  مفضلتك فارغة
                </h2>
                <p style={{ color: '#888', marginBottom: 24, maxWidth: 380 }}>
                  اضغط على أيقونة القلب ❤️ على أي لوحة يعجبك تصميمها عشان تحفظها هنا وترجعلها وقت ما تحب.
                </p>
                <Link href="/shop">
                  <button style={{
                    background: '#C9A84C', color: '#1A1209',
                    border: 'none', padding: '12px 32px',
                    fontSize: 14, fontWeight: 700, letterSpacing: 0.5,
                    cursor: 'pointer', display: 'inline-flex',
                    alignItems: 'center', gap: 8,
                  }}>
                    تصفح المتجر
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map((item) => (
                  <ProductCard key={item.wishlistId} product={item} />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
