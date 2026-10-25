'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { OptionalImage } from '@/components/home/themed-image'
import { cn } from '@/lib/utils'

type HeroProduct = { id: string; titleAr: string; image: string }

type HeroProps = {
  slides: HeroProduct[]
  activeSlide: number
  onSlideChange: (index: number) => void
}

/**
 * الهيرو: نص + زر "تسوق الآن" + لوحة معلّقة في غرفة.
 * - خلفية الغرفة = public/home/hero-dark.jpg / hero-light.jpg (بتتبدل بكلاسات dark:)
 *   ولو الملفات مش موجودة بيظهر حائط CSS بوهج مصباح.
 * - اللوحة في الإطار = المنتج المميز الحالي (مربوطة بـ activeSlide).
 */
export function Hero({ slides, activeSlide, onSlideChange }: HeroProps) {
  const count = slides.length
  const go = (i: number) => count > 0 && onSlideChange(((i % count) + count) % count)

  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      {/* ── الخلفية ── */}
      <div aria-hidden className="home-wall absolute inset-0 -z-20" />
      <OptionalImage
        src="/home/hero-light.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover dark:hidden"
      />
      <OptionalImage
        src="/home/hero-dark.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 hidden object-cover dark:block"
      />
      {/* تدرج يضمن تباين النص (WCAG AA) فوق أي صورة */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-t from-hero-overlay/90 via-hero-overlay/55 to-hero-overlay/20 lg:bg-gradient-to-r lg:from-hero-overlay/95 lg:via-hero-overlay/60 lg:to-transparent"
      />

      <div className="mx-auto grid min-h-[min(70svh,38rem)] w-full max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-16">
        {/* النص — أول على الموبايل، وعلى اليسار في الديسكتوب كما في التصميم */}
        <div className="motion-safe:animate-fade-in-up lg:order-2">
          <p className="mb-3 block text-sm font-medium text-highlight dark:hidden">لوحات فنية تحكي قصصًا</p>
          <h1 className="text-4xl font-extrabold leading-[1.25] text-foreground sm:text-5xl lg:text-6xl">
            فن يضيف حياة إلى مساحتك
          </h1>
          <p className="mt-5 max-w-md text-base leading-8 text-foreground/80 sm:text-lg">
            اكتشف مجموعة مختارة من اللوحات الفنية المرسومة بألوان زيتية، بتفاصيل تعكس الجمال والإبداع.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-flex h-12 items-center gap-3 rounded-md bg-brand px-8 text-base font-bold text-brand-foreground shadow-md transition hover:bg-brand/90 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            تسوق الآن
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>

          {/* أسهم + نقاط السلايدر */}
          {count > 1 && (
            <div className="mt-10 flex items-center gap-3" role="group" aria-label="التحكم في عرض اللوحات المميزة">
              <button
                type="button"
                onClick={() => go(activeSlide - 1)}
                aria-label="اللوحة السابقة"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`عرض اللوحة ${i + 1}: ${s.titleAr}`}
                    aria-current={i === activeSlide}
                    className="group inline-flex h-6 items-center focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        'block h-2 rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background',
                        i === activeSlide ? 'w-6 bg-highlight' : 'w-2 bg-foreground/35 group-hover:bg-foreground/60',
                      )}
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(activeSlide + 1)}
                aria-label="اللوحة التالية"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        {/* اللوحة المعلّقة */}
        <div className="relative flex justify-center pt-6 lg:order-1 lg:justify-end">
          {/* وهج المصباح فوق اللوحة */}
          <div aria-hidden className="absolute -top-5 left-1/2 h-1.5 w-2/5 -translate-x-1/2 rounded-full bg-lamp shadow-[0_0_44px_16px] shadow-lamp/50" />

          {count > 0 ? (
            <div className="painting-frame relative aspect-[4/5] w-[min(72vw,19rem)] bg-card sm:w-[22rem] lg:w-[min(30vw,25rem)]">
              {slides.map((s, i) => (
                <Link
                  key={s.id}
                  href={`/shop/${s.id}`}
                  aria-label={`عرض تفاصيل اللوحة: ${s.titleAr}`}
                  aria-hidden={i !== activeSlide}
                  tabIndex={i === activeSlide ? 0 : -1}
                  className={cn(
                    'absolute inset-0 block transition-opacity duration-700 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    i === activeSlide ? 'opacity-100' : 'pointer-events-none opacity-0',
                  )}
                >
                  <Image
                    src={s.image}
                    alt={s.titleAr}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 640px) 72vw, (max-width: 1024px) 352px, 400px"
                    className="object-cover"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <div aria-hidden className="painting-frame relative aspect-[4/5] w-[min(72vw,19rem)] bg-muted sm:w-[22rem] lg:w-[min(30vw,25rem)]" />
          )}
        </div>
      </div>
    </section>
  )
}
