'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  ANIM_DEFAULTS,
  BANNER_DEFAULTS,
  SLIDE_DEFAULTS,
  buttonCss,
  elementCss,
  normalizeBannerStyles,
  resolveBox,
  resolveImage,
  safeBannerLink,
  type BannerBox,
  type BannerImageBox,
  type BannerDevice,
  type HomeBanner,
} from '@/lib/home-banners'

/** توقيت بانر واحد: مدة بقائه وسرعة ظهوره (من إعدادات الأدمن، وإلا الافتراضي) */
function slideTiming(b: HomeBanner | undefined) {
  return { ...SLIDE_DEFAULTS, ...(b ? normalizeBannerStyles(b.styles).slide ?? {} : {}) }
}

/**
 * صورة البانر بتتبدل بين نسخة الكمبيوتر والموبايل (art direction) عن طريق <picture>،
 * فالمتصفح بيحمّل صورة واحدة بس. لو مفيش صورة موبايل بنستخدم صورة الكمبيوتر.
 */
function BannerPicture({ banner, priority, device, imgVars }: { banner: HomeBanner; priority: boolean; device?: BannerDevice; imgVars: CSSProperties }) {
  const common = { alt: '', fill: true, sizes: '100vw', priority } as const
  // في معاينة الأدمن (device محدد) بنعرض صورة الجهاز المطلوب مباشرة بدل media query
  const wantMobile = device === 'mobile' && !!banner.image_mobile
  const desktop = getImageProps({ ...common, src: wantMobile ? banner.image_mobile! : banner.image_desktop }).props
  const mobile =
    !device && banner.image_mobile ? getImageProps({ ...common, src: banner.image_mobile }).props : null

  return (
    <picture>
      {mobile && (
        <source media="(max-width: 767px)" srcSet={mobile.srcSet ?? mobile.src} />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...desktop} alt="" className="banner-img object-cover" style={{ ...desktop.style, ...imgVars }} />
    </picture>
  )
}

const ALIGN_ITEMS = { right: 'flex-start', center: 'center', left: 'flex-end' } as const // في RTL: flex-start = يمين

/** اتجاه الطبقة الغامقة على الكمبيوتر حسب مكان النص الفعلي (مش بس يمين/منتصف/يسار) */
function overlaySide(x: number): HomeBanner['text_position'] {
  return x >= 67 ? 'right' : x <= 33 ? 'left' : 'center'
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
 *
 * في الأدمن:
 *  - `device` بيجبر الشريحة تتعرض بشكل الكمبيوتر أو الموبايل (بدل ما تتحدد بعرض شاشة الأدمن).
 *  - `onBoxChange` بيخلي صندوق النص يتسحب بالماوس/الصباع (أو بالأسهم) ويرجّع x و y الجداد.
 */
export function BannerSlide({
  banner: b,
  priority = false,
  isActive = true,
  animate,
  heading: Title = 'h2',
  device,
  onBoxChange,
  editTarget = 'text',
  onImageChange,
}: {
  banner: HomeBanner
  priority?: boolean
  isActive?: boolean
  /** تشغيل حركة دخول الكلام (الافتراضي = الشريحة الظاهرة حاليًا). معاينة الأدمن بتتحكم فيها. */
  animate?: boolean
  heading?: 'h1' | 'h2'
  device?: BannerDevice
  onBoxChange?: (patch: Pick<BannerBox, 'x' | 'y'>) => void
  /** إيه اللي بيتسحب في المعاينة: النص ولا الصورة نفسها */
  editTarget?: 'text' | 'image'
  onImageChange?: (patch: BannerImageBox) => void
}) {
  const link = safeBannerLink(b.button_link)
  const isExternal = !!link && !link.startsWith('/')
  const st = normalizeBannerStyles(b.styles)

  // ── حركة دخول الكلام: بتشتغل كل مرة الشريحة بتبقى هي الظاهرة (الكلاس بيتضاف فبتتعاد من الأول) ──
  const anim = { ...ANIM_DEFAULTS, ...(st.animation ?? {}) }
  const animOn = (animate ?? isActive) && anim.direction !== 'none'
  let n = 0
  const iEyebrow = b.eyebrow ? n++ : -1
  const iTitle = b.title ? n++ : -1
  const iSubtitle = b.subtitle ? n++ : -1
  const iButton = b.button_text && link ? n++ : -1
  const animFor = (i: number): { cls: string; style: CSSProperties } =>
    animOn && i >= 0
      ? {
          cls: `banner-anim banner-anim-${anim.direction}`,
          style: { animationDuration: `${anim.duration}ms`, animationDelay: `${anim.delay + i * anim.stagger}ms` },
        }
      : { cls: '', style: {} }
  const aEyebrow = animFor(iEyebrow)
  const aTitle = animFor(iTitle)
  const aSubtitle = animFor(iSubtitle)
  const aButton = animFor(iButton)
  const boxM = resolveBox(st.layout, b.text_position, device ?? 'mobile')
  const boxD = resolveBox(st.layout, b.text_position, device ?? 'desktop')
  const overlay = overlayBackgrounds(
    st.overlay?.color ?? BANNER_DEFAULTS.overlay.color,
    overlaySide(boxD.x),
  )
  const overlayOpacity = (st.overlay?.opacity ?? BANNER_DEFAULTS.overlay.opacity) / 100

  const imM = resolveImage(st.image, device ?? 'mobile')
  const imD = resolveImage(st.image, device ?? 'desktop')
  const imVars = (m: typeof imM, d: typeof imD) =>
    ({
      '--ix-m': `${m.x}%`, '--iy-m': `${m.y}%`, '--iz-m': m.zoom / 100,
      '--ix-d': `${d.x}%`, '--iy-d': `${d.y}%`, '--iz-d': d.zoom / 100,
    }) as CSSProperties
  const imgVars = device === 'mobile' ? imVars(imM, imM) : device === 'desktop' ? imVars(imD, imD) : imVars(imM, imD)

  const vars = (m: typeof boxM, d: typeof boxD) =>
    ({
      '--bx-m': `${m.x}%`, '--by-m': `${m.y}%`, '--bw-m': `${m.w}%`,
      '--ai-m': ALIGN_ITEMS[m.align], '--ta-m': m.align,
      '--bx-d': `${d.x}%`, '--by-d': `${d.y}%`, '--bw-d': `${d.w}%`,
      '--ai-d': ALIGN_ITEMS[d.align], '--ta-d': d.align,
    }) as CSSProperties
  // لو الجهاز محدد، الاتنين بياخدوا نفس قيم الجهاز ده (فمفيش media query)
  const boxVars = device === 'mobile' ? vars(boxM, boxM) : device === 'desktop' ? vars(boxD, boxD) : vars(boxM, boxD)

  // ── سحب النص (الأدمن بس) ──
  const wrapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ px: number; py: number; x: number; y: number; dw: number; dh: number } | null>(null)
  const current = device === 'mobile' ? boxM : boxD
  const editable = !!onBoxChange && !!device && editTarget === 'text'
  const imgEditable = !!onImageChange && !!device && editTarget === 'image'
  const curImg = device === 'mobile' ? imM : imD
  const imgDrag = useRef<{ px: number; py: number; x: number; y: number; rx: number; ry: number } | null>(null)

  const onImgDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const im = e.currentTarget.parentElement?.querySelector('img')
    e.currentTarget.setPointerCapture(e.pointerId)
    const nw = im?.naturalWidth || rect.width
    const nh = im?.naturalHeight || rect.height
    const cover = Math.max(rect.width / nw, rect.height / nh)
    const z = curImg.zoom / 100
    // المدى الحقيقي: حجم الصورة بعد الملء والتكبير − حجم الإطار
    imgDrag.current = {
      px: e.clientX,
      py: e.clientY,
      x: curImg.x,
      y: curImg.y,
      rx: Math.max(nw * cover * z - rect.width, rect.width * 0.1),
      ry: Math.max(nh * cover * z - rect.height, rect.height * 0.1),
    }
  }
  const onImgMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = imgDrag.current
    if (!d || !onImageChange) return
    // الصورة بتمشي مع الصباع، فالنقطة المعروضة بتتحرك عكسها
    onImageChange({ x: clamp(d.x - ((e.clientX - d.px) / d.rx) * 100), y: clamp(d.y - ((e.clientY - d.py) / d.ry) * 100) })
  }
  const onImgUp = () => {
    imgDrag.current = null
  }
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current?.getBoundingClientRect()
    if (!editable || !wrap) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = e.currentTarget.getBoundingClientRect()
    // المدى اللي الصندوق يتحرك فيه = المساحة الفاضية حواليه (بحد أدنى عشان الحركة ماتبقاش متهوّرة)
    drag.current = {
      px: e.clientX,
      py: e.clientY,
      x: current.x,
      y: current.y,
      dw: Math.max(wrap.width - box.width, wrap.width * 0.2),
      dh: Math.max(wrap.height - box.height, wrap.height * 0.2),
    }
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || !onBoxChange) return
    onBoxChange({ x: clamp(d.x + ((e.clientX - d.px) / d.dw) * 100), y: clamp(d.y + ((e.clientY - d.py) / d.dh) * 100) })
  }
  const onUp = () => {
    drag.current = null
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (!onBoxChange) return
    const step = e.shiftKey ? 5 : 1
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const v = d[e.key]
    if (!v) return
    e.preventDefault()
    onBoxChange({ x: clamp(current.x + v[0]), y: clamp(current.y + v[1]) })
  }

  const clampSub = device === 'mobile' ? 'line-clamp-3' : device === 'desktop' ? '' : 'line-clamp-3 sm:line-clamp-none'
  const inset = device === 'mobile' ? 'inset-4' : device === 'desktop' ? 'inset-8' : 'inset-4 sm:inset-6 lg:inset-8'

  return (
    <>
      <BannerPicture banner={b} priority={priority} device={device} imgVars={imgVars} />

      {/* طبقة تضمن تباين النص فوق أي صورة (WCAG AA) — لونها ثابت في الوضعين */}
      {device !== 'desktop' && (
        <div aria-hidden className={cn('absolute inset-0', !device && 'md:hidden')} style={{ background: overlay.mobile, opacity: overlayOpacity }} />
      )}
      {device !== 'mobile' && (
        <div aria-hidden className={cn('absolute inset-0', !device && 'hidden md:block')} style={{ background: overlay.desktop, opacity: overlayOpacity }} />
      )}

      {imgEditable && (
        <div
          role="application"
          aria-label="اسحب الصورة لتحريكها"
          className="absolute inset-0 z-20 cursor-grab touch-none select-none outline-dashed outline-2 -outline-offset-4 outline-white/80 active:cursor-grabbing"
          onPointerDown={onImgDown}
          onPointerMove={onImgMove}
          onPointerUp={onImgUp}
          onPointerCancel={onImgUp}
        />
      )}

      <div ref={wrapRef} className={cn('absolute', inset, imgEditable && 'pointer-events-none')} onClickCapture={editable ? (e) => e.preventDefault() : undefined}>
        <div
          className={cn(
            'banner-box text-banner-foreground',
            editable &&
              'cursor-move touch-none select-none rounded-md outline-dashed outline-2 outline-offset-4 outline-white/80 focus-visible:outline-solid focus-visible:outline-primary',
          )}
          style={boxVars}
          {...(editable
            ? {
                role: 'application',
                tabIndex: 0,
                'aria-label': 'صندوق النص: اسحبه لتحريكه، أو استخدم الأسهم',
                onPointerDown: onDown,
                onPointerMove: onMove,
                onPointerUp: onUp,
                onPointerCancel: onUp,
                onKeyDown: onKey,
              }
            : {})}
        >
          {b.eyebrow && (
            <p
              className={cn('mb-3 text-sm font-medium text-banner-foreground/90 sm:text-base', aEyebrow.cls)}
              style={{ ...elementCss(st.eyebrow, device, 'eyebrow'), ...aEyebrow.style }}
            >
              {b.eyebrow}
            </p>
          )}
          {b.title && (
            <Title
              className={cn('text-balance text-3xl font-extrabold leading-[1.25] sm:text-4xl lg:text-5xl', aTitle.cls)}
              style={{ ...elementCss(st.title, device, 'title'), ...aTitle.style }}
            >
              {b.title}
            </Title>
          )}
          {b.subtitle && (
            <p
              className={cn('mt-4 text-base leading-[1.8] text-banner-foreground/90 sm:text-lg', clampSub, aSubtitle.cls)}
              style={{ ...elementCss(st.subtitle, device, 'subtitle'), ...aSubtitle.style }}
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
                tabIndex={isActive && !editable ? 0 : -1}
                className={cn(ctaClass, aButton.cls)}
                style={{ ...buttonCss(st.button, device), ...aButton.style }}
              >
                {b.button_text}
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </a>
            ) : (
              <Link href={link} tabIndex={isActive && !editable ? 0 : -1} className={cn(ctaClass, aButton.cls)} style={{ ...buttonCss(st.button, device), ...aButton.style }}>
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
    // كل بانر ليه مدة بقاء خاصة بيه (من /admin/banners ← الحركة والتوقيت)
    const t = setTimeout(() => setActive((current + 1) % count), slideTiming(banners[current]).duration)
    return () => clearTimeout(t)
  }, [banners, count, current, paused, reducedMotion])

  if (count === 0) return null

  // سرعة التلاشي بتتحدد من البانر اللي داخل (الظاهر دلوقتي) وبتتطبق على الدخول والخروج
  const fadeMs = slideTiming(banners[current]).transition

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
                'absolute inset-0 transition-opacity motion-reduce:transition-none',
                isActive ? 'z-10 opacity-100' : 'pointer-events-none opacity-0',
              )}
              style={{ transitionDuration: `${fadeMs}ms` }}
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
