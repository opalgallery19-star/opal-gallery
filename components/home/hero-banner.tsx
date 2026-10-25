'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { safeBannerLink, type HomeBanner } from '@/lib/home-banners'

const AUTOPLAY_MS = 6000

/**
 * صورة البانر بتتبدل بين نسخة الكمبيوتر والموبايل (art direction) عن طريق <picture>،
 * فالمتصفح بيحمّل صورة واحدة بس. لو مفيش صورة موبايل بنستخدم صورة الكمبيوتر.
 */
function BannerPicture({ banner, priority }: { banner: HomeBanner; priority: boolean }) {
  const common = { alt: '', fill: true, sizes: '100vw', priority } as const
  const desktop = getImageProps({ ...common, src: banner.image_desktop }).props
  const mobile = banner.image_mobile
    ? getImageProps({ ...common, src: banner.image_mobile }).props
    : null

  return (
    <picture>
      {mobile && (
        <source media="(max-width: 767px)" srcSet={mobile.srcSet ?? mobile.src} />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...desktop} alt="" className="object-cover" />
    </picture>
  )
}

const positionClasses: Record<HomeBanner['text_position'], { row: string; col: string; text: string; overlay: string }> = {
  // في RTL: justify-start = يمين الشاشة
  right: {
    row: 'justify-start',
    col: 'items-start',
    text: 'text-right',
    overlay: 'md:bg-gradient-to-l md:from-banner/85 md:via-banner/45 md:to-transparent',
  },
  center: {
    row: 'justify-center',
    col: 'items-center',
    text: 'text-center',
    overlay: 'md:bg-banner/55',
  },
  left: {
    row: 'justify-end',
    col: 'items-end',
    text: 'text-right',
    overlay: 'md:bg-gradient-to-r md:from-banner/85 md:via-banner/45 md:to-transparent',
  },
}

const ctaClass =
  'mt-6 inline-flex h-12 items-center gap-3 rounded-full bg-banner-button px-8 text-base font-bold text-banner-button-foreground shadow-md transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-banner'

const navBtn =
  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-banner-foreground/40 bg-banner/40 text-banner-foreground backdrop-blur transition hover:bg-banner/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function HeroBanner({ banners }: { banners: HomeBanner[] }) {
  const count = banners.length
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const current = Math.min(active, Math.max(count - 1, 0))
  const go = (i: number) => count > 0 && setActive(((i % count) + count) % count)

  // تشغيل تلقائي — بيقف عند الـ hover / الـ focus ولو المستخدم مفعّل تقليل الحركة
  useEffect(() => {
    if (count <= 1 || paused || reducedMotion) return
    const t = setTimeout(() => setActive((current + 1) % count), AUTOPLAY_MS)
    return () => clearTimeout(t)
  }, [count, current, paused, reducedMotion])

  if (count === 0) return null

  return (
    <section
      aria-roledescription="carousel"
      aria-label="البانر الرئيسي"
      className="relative isolate overflow-hidden border-b border-border bg-banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-[22rem] sm:h-[26rem] md:h-[clamp(22rem,34vw,32rem)]">
        {banners.map((b, i) => {
          const pos = positionClasses[b.text_position] ?? positionClasses.right
          const link = safeBannerLink(b.button_link)
          const isExternal = !!link && !link.startsWith('/')
          const Title = i === 0 ? 'h1' : 'h2'
          const isActive = i === current

          return (
            <div
              key={b.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} من ${count}`}
              aria-hidden={!isActive}
              className={cn(
                'absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none',
                isActive ? 'z-10 opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              <BannerPicture banner={b} priority={i === 0} />

              {/* تدرج يضمن تباين النص فوق أي صورة (WCAG AA) */}
              <div
                aria-hidden
                className={cn(
                  'absolute inset-0 bg-gradient-to-b from-banner/80 via-banner/55 to-banner/30',
                  pos.overlay,
                )}
              />

              <div className={cn('relative mx-auto flex h-full w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8', pos.row)}>
                <div className={cn('flex max-w-xl flex-col text-banner-foreground', pos.col, pos.text)}>
                  {b.eyebrow && <p className="mb-3 text-sm font-medium text-banner-foreground/90 sm:text-base">{b.eyebrow}</p>}
                  {b.title && (
                    <Title className="text-balance text-3xl font-extrabold leading-[1.25] sm:text-4xl lg:text-5xl">
                      {b.title}
                    </Title>
                  )}
                  {b.subtitle && (
                    <p className="mt-4 line-clamp-3 max-w-md text-base leading-8 text-banner-foreground/90 sm:line-clamp-none sm:text-lg">{b.subtitle}</p>
                  )}
                  {b.button_text && link &&
                    (isExternal ? (
                      <a href={link} target="_blank" rel="noopener noreferrer" tabIndex={isActive ? 0 : -1} className={ctaClass}>
                        {b.button_text}
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                      </a>
                    ) : (
                      <Link href={link} tabIndex={isActive ? 0 : -1} className={ctaClass}>
                        {b.button_text}
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          )
        })}

        {count > 1 && (
          <>
            <div className="absolute inset-x-0 bottom-3 z-20 flex items-center justify-center gap-2">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`عرض البانر ${i + 1}`}
                  aria-current={i === current}
                  className="group inline-flex h-6 items-center focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      'block h-2 rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-banner',
                      i === current ? 'w-6 bg-banner-foreground' : 'w-2 bg-banner-foreground/50 group-hover:bg-banner-foreground/80',
                    )}
                  />
                </button>
              ))}
            </div>

            <div className="absolute bottom-4 left-4 z-20 hidden items-center gap-2 md:flex lg:left-8">
              <button type="button" onClick={() => go(current - 1)} aria-label="البانر السابق" className={navBtn}>
                <ChevronRight className="h-5 w-5" />
              </button>
              <button type="button" onClick={() => go(current + 1)} aria-label="البانر التالي" className={navBtn}>
                <ChevronLeft className="h-5 w-5" />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
