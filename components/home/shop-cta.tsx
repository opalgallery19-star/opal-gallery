import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'

/**
 * شريط "تسوق الآن" لافت للنظر في الصفحة الرئيسية — بيودّي لصفحة المتجر.
 * زرار كبير بنبض متوهج + لمعة بتعدّي عليه + سهم بيتحرك، وكلهم بيقفلوا
 * تلقائيًا لو المستخدم مفعّل "تقليل الحركة" في جهازه.
 */
export function ShopCta({ count = 0 }: { count?: number }) {
  return (
    <section aria-labelledby="shop-cta-title" className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="relative isolate overflow-hidden rounded-2xl border border-border bg-card px-6 py-10 text-center sm:py-12">
        {/* وهج خلفي هادي */}
        <div
          aria-hidden
          className="absolute left-1/2 top-1/2 -z-10 h-56 w-[28rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/15 blur-3xl"
        />

        <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-highlight">
          <Sparkles className="h-4 w-4" aria-hidden />
          {count > 0 ? `${count} لوحة فنية بانتظارك` : 'لوحات فنية بانتظارك'}
        </p>

        <h2 id="shop-cta-title" className="text-2xl font-extrabold text-foreground sm:text-3xl">
          اعثر على اللوحة اللي تشبه مساحتك
        </h2>
        <p className="mx-auto mt-3 max-w-md leading-8 text-muted-foreground">
          تصفّح المجموعة كاملة، وفلتر بالقسم واللون والسعر، واطلب لوحتك لحد باب بيتك.
        </p>

        <Link
          href="/shop"
          className="shop-cta group relative mt-7 inline-flex h-14 items-center gap-3 overflow-hidden rounded-full bg-brand px-10 text-lg font-extrabold text-brand-foreground transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {/* لمعة بتعدّي على الزرار */}
          <span
            aria-hidden
            className="shop-cta-sweep pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-white/35 blur-sm"
          />
          <span className="relative">تسوق الآن</span>
          <ArrowLeft className="shop-cta-arrow relative h-5 w-5" aria-hidden />
        </Link>
      </div>
    </section>
  )
}
