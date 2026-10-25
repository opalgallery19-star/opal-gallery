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
      <div className="min-h-screen flex flex-col bg-background text-foreground">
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
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />

      <main className="flex-1">
        {/* ── HERO ── */}
        <section className="relative overflow-hidden border-b border-border bg-card py-14">
          <div className="pointer-events-none absolute inset-0 opacity-60" style={{
            backgroundImage: 'radial-gradient(circle, hsl(var(--highlight) / 0.14) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }} />
          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center">
            <span className="mb-4 block text-[11px] font-medium tracking-[5px] text-highlight">
              YOUR SAVED PIECES
            </span>
            <h1 className="mb-3 flex items-center justify-center gap-3 text-3xl font-extrabold text-foreground sm:text-4xl">
              <Heart className="h-7 w-7 fill-highlight text-highlight" />
              المفضلة
            </h1>
            <p className="text-[15px] text-muted-foreground">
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
                <Heart className="mb-4 h-16 w-16 text-border" />
                <h2 className="mb-2 text-[22px] font-bold text-foreground">
                  مفضلتك فارغة
                </h2>
                <p className="mb-6 max-w-[380px] text-muted-foreground">
                  اضغط على أيقونة القلب ❤️ على أي لوحة يعجبك تصميمها عشان تحفظها هنا وترجعلها وقت ما تحب.
                </p>
                <Link href="/shop">
                  <button className="inline-flex cursor-pointer items-center gap-2 bg-brand px-8 py-3 text-sm font-bold tracking-wide text-brand-foreground transition hover:brightness-95">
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
