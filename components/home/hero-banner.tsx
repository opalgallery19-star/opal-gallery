'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  BANNER_DEFAULTS,
  buttonCss,
  elementCss,
  normalizeBannerStyles,
  safeBannerLink,
  type HomeBanner,
} from '@/lib/home-banners'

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

const positionClasses: Record<HomeBanner['text_position'], { row: string; col: string; text: string }> = {
  // في RTL: justify-start = يمين الشاشة
  right: { row: 'justify-start', col: 'items-start', text: 'text-right' },
  center: { row: 'justify-center', col: 'items-center', text: 'text-center' },
  left: { row: 'justify-end', col: 'items-end', text: 'text-right' },
}

/**
 * الطبقة الغامقة فوق الصورة (عشان النص يتقري). لونها ثابت ومش مربوط بالثيم،
 * فلون اللوحة بيفضل زي ما هو في اللايت والدارك مود. الأدمن يقدر يغيّر لونها وقوتها.
 */
function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
}

function overlayBackgrounds(color: string, position: HomeBanner['text_position']) {
  const c = hexToRgb(color)
  const a = (x: number) => `rgba(${c}, ${x})`
  const mobile = `linear-gradient(to bottom, ${a(0.8)}, ${a(0.55)}, ${a(0.3)})`
  const desktop =
    position === 'center'
      ? `linear-gradient(${a(0.55)}, ${a(0.55)})`
      : `linear-gradient(${position === 'right' ? 'to left' : 'to right'}, ${a(0.85)}, ${a(0.45)}, ${a(0)})`
  return { mobile, desktop }
}

const ctaClass =
  'mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-banner-button px-8 py-2 text-base font-bold text-banner-button-foreground shadow-md transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-banner-overlay'

const navBtn =
  'inline-flex h-10 w-10 items-center justify-center rounded-full border border-banner-foreground/40 bg-banner-overlay/40 text-banner-foreground backdrop-blur transition hover:bg-banner-overlay/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/**
 * محتوى شريحة واحدة: الصورة + الطبقة الغامقة + النصوص والزر.
 * بتتستخدم في الموقع وفي معاينة الأدمن، فاللي بتشوفه في الأدمن هو اللي بيظهر للزوار.
 * (الأب لازم يكون relative وفيه container-type عشان وحدات cqw تشتغل.)
 */
export function BannerSlide({
  banner: b,
  priority = false,
  isActive = true,
  heading: Title = 'h2',
}: {
  banner: HomeBanner
  priority?: boolean
  isActive?: boolean
  heading?: 'h1' | 'h2'
}) {
  const pos = positionClasses[b.text_position] ?? positionClasses.right
  const link = safeBannerLink(b.button_link)
  const isExternal = !!link && !link.startsWith('/')
  const st = normalizeBannerStyles(b.styles)
  const overlay = overlayBackgrounds(st.overlay?.color ?? BANNER_DEFAULTS.overlay.color, b.text_position)
  const overlayOpacity = (st.overlay?.opacity ?? BANNER_DEFAULTS.overlay.opacity) / 100

  return (
    <>
      <BannerPicture banner={b} priority={priority} />

      {/* طبقة تضمن تباين النص فوق أي صورة (WCAG AA) — لونها ثابت في الوضعين */}
      <div aria-hidden className="absolute inset-0 md:hidden" style={{ background: overlay.mobile, opacity: overlayOpacity }} />
      <div aria-hidden className="absolute inset-0 hidden md:block" style={{ background: overlay.desktop, opacity: overlayOpacity }} />

      <div className={cn('relative mx-auto flex h-full w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8', pos.row)}>
        <div className={cn('flex max-w-xl flex-col text-banner-foreground', pos.col, pos.text)}>
          {b.eyebrow && (
            <p
              className="mb-3 text-sm font-medium text-banner-foreground/90 sm:text-base"
              style={elementCss(st.eyebrow)}
            >
              {b.eyebrow}
            </p>
          )}
          {b.title && (
            <Title
              className="text-balance text-3xl font-extrabold leading-[1.25] sm:text-4xl lg:text-5xl"
              style={elementCss(st.title)}
            >
              {b.title}
            </Title>
          )}
          {b.subtitle && (
            <p
              className="mt-4 line-clamp-3 max-w-md text-base leading-[1.8] text-banner-foreground/90 sm:line-clamp-none sm:text-lg"
              style={elementCss(st.subtitle)}
            >
              {b.subtitle}
            </p>
          )}
          {b.button_text &&
            link &&
            (isExternal ? (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={isActive ? 0 : -1}
                className={ctaClass}
                style={buttonCss(st.button)}
              >
                {b.button_text}
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </a>
            ) : (
              <Link href={link} tabIndex={isActive ? 0 : -1} className={ctaClass} style={buttonCss(st.button)}>
                {b.button_text}
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
            ))}
        </div>
      </div>
    </>
  )
}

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
    // البانر جوه نفس عرض محتوى الصفحة (max-w-7xl) وبارتفاع مايزيدش عن الشاشة،
    // فمش بيطلع أكبر من الصفحة على أي مقاس
    <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
    <section
      aria-roledescription="carousel"
      aria-label="البانر الرئيسي"
      className="relative isolate overflow-hidden rounded-2xl border border-border bg-banner-overlay [container-type:inline-size]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-[min(22rem,calc(100svh-8rem))] sm:h-[min(24rem,calc(100svh-8rem))] md:h-[min(clamp(20rem,32vw,28rem),calc(100svh-8rem))]">
        {banners.map((b, i) => {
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
              <BannerSlide banner={b} priority={i === 0} isActive={isActive} heading={i === 0 ? 'h1' : 'h2'} />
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
                      'block h-2 rounded-full transition-all group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-banner-overlay',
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
    </div>
  )
}
