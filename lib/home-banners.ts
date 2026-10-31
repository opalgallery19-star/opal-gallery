// بانرات الصفحة الرئيسية — النوع المشترك بين صفحة الأدمن والهيرو
import type { CSSProperties } from 'react'

export type BannerTextPosition = 'right' | 'center' | 'left'

/** ستايل عنصر نصي واحد. أي قيمة ناقصة = الشكل الافتراضي. */
export type BannerElementStyle = {
  color?: string // #rrggbb
  size?: number // px على الكمبيوتر
  mobileSize?: number // px على الموبايل — لو فاضي بيتحسب تلقائيًا (≈ 60% من حجم الكمبيوتر)
  weight?: number // 400..900
  font?: string // مفتاح من BANNER_FONTS
}

export type BannerButtonStyle = BannerElementStyle & {
  bg?: string // لون خلفية الزر
  radius?: number // تدوير الحواف px
}

export type BannerOverlayStyle = {
  color?: string // لون الطبقة الغامقة فوق الصورة
  opacity?: number // 0..100 (100 = القوة الافتراضية)
}

/**
 * مكان وعرض صندوق النص (العنوان + السطور + الزر) على الصورة.
 * x / y نسبة مئوية: x=0 لاصق في الشمال و100 لاصق في اليمين و50 في النص بالظبط،
 * y=0 فوق و100 تحت و50 في النص. (الاتجاهات فيزيائية: شمال/يمين الشاشة.)
 */
export type BannerBox = {
  x?: number // 0..100
  y?: number // 0..100
  w?: number // عرض الصندوق كنسبة من عرض البانر 20..100
  align?: BannerTextPosition // محاذاة السطور جوه الصندوق
}

export type BannerLayout = { desktop?: BannerBox; mobile?: BannerBox }

/**
 * ضبط صورة البانر نفسها لكل جهاز: تكبير + النقطة اللي بتبان من الصورة.
 * x / y من 0 (الشمال/فوق) لـ100 (اليمين/تحت)، والافتراضي 50. الصورة بتملا الإطار دايمًا من غير فراغ.
 */
export type BannerImageBox = { zoom?: number; x?: number; y?: number }
export type BannerImageSettings = { desktop?: BannerImageBox; mobile?: BannerImageBox }

/** اتجاه دخول الكلام على الصورة (فيزيائي: من يمين/شمال/فوق/تحت الشاشة) */
export type BannerAnimDirection = 'none' | 'right' | 'left' | 'top' | 'bottom' | 'fade' | 'zoom'

export type BannerAnimation = {
  direction?: BannerAnimDirection
  duration?: number // مللي ثانية — مدة حركة كل عنصر
  delay?: number // مللي ثانية — الانتظار بعد ظهور الصورة قبل ما الكلام يبدأ
  stagger?: number // مللي ثانية — الفاصل بين دخول كل عنصر والتاني
}

export const BANNER_ANIM_DIRECTIONS: { value: BannerAnimDirection; label: string }[] = [
  { value: 'none', label: 'بدون حركة' },
  { value: 'right', label: 'من اليمين' },
  { value: 'left', label: 'من اليسار' },
  { value: 'top', label: 'من فوق' },
  { value: 'bottom', label: 'من تحت' },
  { value: 'fade', label: 'ظهور تدريجي' },
  { value: 'zoom', label: 'تكبير' },
]

/** توقيت التنقل بين البانرات: مدة بقاء الصورة + سرعة التلاشي بين صورة والتانية (مللي ثانية) */
export type BannerSlideTiming = {
  duration?: number // مدة بقاء هذا البانر ظاهر قبل الانتقال للي بعده
  transition?: number // سرعة ظهور هذا البانر (التلاشي من اللي قبله)، 0 = فوري
}
export const SLIDE_DEFAULTS = { duration: 6000, transition: 700 } as const

/** إعدادات جاهزة: بضغطة واحدة بتظبط اتجاه الكلام وسرعته وتوقيت الصور كلها مع بعض */
export type BannerPreset = {
  id: string
  label: string
  hint: string
  animation: Required<BannerAnimation>
  slide: Required<BannerSlideTiming>
}
export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'calm',
    label: 'هادئ وفخم',
    hint: 'تلاشي بطيء — مناسب للوحات الفخمة',
    animation: { direction: 'fade', duration: 1400, delay: 600, stagger: 300 },
    slide: { duration: 8000, transition: 1400 },
  },
  {
    id: 'cinema',
    label: 'سينمائي',
    hint: 'الكلام ينزلق من اليمين بعد ما الصورة تظهر',
    animation: { direction: 'right', duration: 1100, delay: 600, stagger: 220 },
    slide: { duration: 7000, transition: 1200 },
  },
  {
    id: 'lively',
    label: 'سريع وحيوي',
    hint: 'حركة سريعة من تحت وانتقال لحظي',
    animation: { direction: 'bottom', duration: 500, delay: 100, stagger: 80 },
    slide: { duration: 4000, transition: 400 },
  },
  {
    id: 'zoom',
    label: 'تكبير بارز',
    hint: 'الكلام يتكبّر في مكانه بعد الصورة',
    animation: { direction: 'zoom', duration: 800, delay: 400, stagger: 150 },
    slide: { duration: 6000, transition: 800 },
  },
]

export const ANIM_DEFAULTS = { direction: 'none', duration: 900, delay: 300, stagger: 160 } as const

export type BannerStyles = {
  eyebrow?: BannerElementStyle
  title?: BannerElementStyle
  subtitle?: BannerElementStyle
  button?: BannerButtonStyle
  overlay?: BannerOverlayStyle
  layout?: BannerLayout
  image?: BannerImageSettings
  animation?: BannerAnimation
  slide?: BannerSlideTiming
}

export type HomeBanner = {
  id: string
  sort_order: number
  is_active: boolean
  image_desktop: string
  image_mobile: string | null
  eyebrow: string | null
  title: string
  subtitle: string | null
  button_text: string | null
  button_link: string | null
  text_position: BannerTextPosition
  styles?: BannerStyles | null
}

// الرابط لازم يكون مسار داخلي (/shop) أو http(s) — أي حاجة تانية (javascript: مثلاً) بتتتجاهل
export function safeBannerLink(link: string | null | undefined): string | null {
  const v = (link ?? '').trim()
  if (!v) return null
  if (v.startsWith('/') && !v.startsWith('//')) return v
  if (/^https?:\/\//i.test(v)) return v
  return null
}

// ── الخطوط ──────────────────────────────────────────────────────────
// المتغيرات (--font-xxx) بتتعرّف في app/layout.tsx عن طريق next/font
export const BANNER_FONTS: { value: string; label: string; css: string }[] = [
  { value: 'tajawal', label: 'تجوال (الافتراضي)', css: 'var(--font-tajawal)' },
  { value: 'cairo', label: 'القاهرة', css: 'var(--font-cairo)' },
  { value: 'almarai', label: 'المرعي', css: 'var(--font-almarai)' },
  { value: 'amiri', label: 'أميري (نسخ كلاسيكي)', css: 'var(--font-amiri)' },
  { value: 'elmessiri', label: 'المسيري', css: 'var(--font-elmessiri)' },
  { value: 'reemkufi', label: 'ريم كوفي', css: 'var(--font-reemkufi)' },
  { value: 'lalezar', label: 'لاليزار (عريض)', css: 'var(--font-lalezar)' },
  { value: 'arefruqaa', label: 'عارف رقعة (رقعة)', css: 'var(--font-arefruqaa)' },
]

export const BANNER_WEIGHTS: { value: number; label: string }[] = [
  { value: 400, label: 'عادي' },
  { value: 500, label: 'متوسط' },
  { value: 700, label: 'عريض' },
  { value: 800, label: 'عريض جدًا' },
  { value: 900, label: 'أسمك' },
]

/** الأحجام الافتراضية (px على الكمبيوتر) — نفس الشكل القديم للبانر */
export const BANNER_DEFAULTS = {
  eyebrow: { size: 16, weight: 500 },
  title: { size: 48, weight: 800 },
  subtitle: { size: 18, weight: 400 },
  button: { size: 16, weight: 700, radius: 999 },
  overlay: { color: '#142420', opacity: 100 },
} as const

export type BannerDevice = 'desktop' | 'mobile'

/** المكان الافتراضي لكل جهاز لو الأدمن ما حرّكش النص (بيتحسب من يمين/منتصف/يسار القديمة) */
const POSITION_X: Record<BannerTextPosition, number> = { right: 100, center: 50, left: 0 }

export function defaultBox(position: BannerTextPosition, device: BannerDevice): Required<BannerBox> {
  const p = POSITION_X[position] !== undefined ? position : 'right'
  return { x: POSITION_X[p], y: 50, w: device === 'mobile' ? 100 : 46, align: p }
}

/**
 * الصندوق النهائي لجهاز معين: الإعدادات المحفوظة فوق الافتراضي.
 * الموبايل بياخد x / y / المحاذاة من الكمبيوتر لحد ما تتظبط له لوحده (العرض مش بيتورّث).
 */
export function resolveBox(
  layout: BannerLayout | undefined,
  position: BannerTextPosition,
  device: BannerDevice,
): Required<BannerBox> {
  const base = defaultBox(position, device)
  if (device === 'desktop') return { ...base, ...pickDefined(layout?.desktop, ['x', 'y', 'w', 'align']) }
  return {
    ...base,
    ...pickDefined(layout?.desktop, ['x', 'y', 'align']),
    ...pickDefined(layout?.mobile, ['x', 'y', 'w', 'align']),
  }
}

function pickDefined<T extends object>(o: T | undefined, keys: (keyof T)[]): Partial<T> {
  const out: Partial<T> = {}
  if (o) for (const k of keys) if (o[k] !== undefined) out[k] = o[k]
  return out
}

const HEX = /^#[0-9a-fA-F]{6}$/
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function cleanHex(v: unknown): string | undefined {
  return typeof v === 'string' && HEX.test(v) ? v : undefined
}

function cleanNum(v: unknown, min: number, max: number): number | undefined {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? clamp(Math.round(n), min, max) : undefined
}

function cleanElement(raw: unknown): BannerElementStyle {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const font = typeof r.font === 'string' && BANNER_FONTS.some((f) => f.value === r.font) ? r.font : undefined
  const weight = cleanNum(r.weight, 300, 900)
  const mobileSize = cleanNum(r.mobileSize, 8, 140)
  return {
    ...(cleanHex(r.color) && { color: cleanHex(r.color) }),
    ...(cleanNum(r.size, 10, 140) !== undefined && { size: cleanNum(r.size, 10, 140) }),
    ...(mobileSize !== undefined && { mobileSize }),
    ...(weight !== undefined && { weight }),
    ...(font && { font }),
  }
}

function cleanBox(raw: unknown): BannerBox {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const x = cleanNum(r.x, 0, 100)
  const y = cleanNum(r.y, 0, 100)
  const w = cleanNum(r.w, 20, 100)
  const align = r.align === 'right' || r.align === 'center' || r.align === 'left' ? r.align : undefined
  return {
    ...(x !== undefined && { x }),
    ...(y !== undefined && { y }),
    ...(w !== undefined && { w }),
    ...(align && { align }),
  }
}

function cleanImageBox(raw: unknown): BannerImageBox {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const zoom = cleanNum(r.zoom, 100, 300)
  const x = cleanNum(r.x, 0, 100)
  const y = cleanNum(r.y, 0, 100)
  return { ...(zoom !== undefined && { zoom }), ...(x !== undefined && { x }), ...(y !== undefined && { y }) }
}

function cleanImage(raw: unknown): BannerImageSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const desktop = cleanImageBox(r.desktop)
  const mobile = cleanImageBox(r.mobile)
  return {
    ...(Object.keys(desktop).length > 0 && { desktop }),
    ...(Object.keys(mobile).length > 0 && { mobile }),
  }
}

export function resolveImage(img: BannerImageSettings | undefined, device: BannerDevice): Required<BannerImageBox> {
  return { zoom: 100, x: 50, y: 50, ...(img?.[device] ?? {}) }
}

function cleanLayout(raw: unknown): BannerLayout {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const desktop = cleanBox(r.desktop)
  const mobile = cleanBox(r.mobile)
  return {
    ...(Object.keys(desktop).length > 0 && { desktop }),
    ...(Object.keys(mobile).length > 0 && { mobile }),
  }
}

function cleanAnimation(raw: unknown): BannerAnimation {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const direction = BANNER_ANIM_DIRECTIONS.some((d) => d.value === r.direction) ? (r.direction as BannerAnimDirection) : undefined
  const duration = cleanNum(r.duration, 200, 3000)
  const delay = cleanNum(r.delay, 0, 3000)
  const stagger = cleanNum(r.stagger, 0, 1000)
  return {
    ...(direction && { direction }),
    ...(duration !== undefined && { duration }),
    ...(delay !== undefined && { delay }),
    ...(stagger !== undefined && { stagger }),
  }
}

function cleanSlide(raw: unknown): BannerSlideTiming {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const duration = cleanNum(r.duration, 1500, 30000)
  const transition = cleanNum(r.transition, 0, 3000)
  return { ...(duration !== undefined && { duration }), ...(transition !== undefined && { transition }) }
}

/** بينضّف أي JSON جاي من الداتابيز قبل ما نستخدمه كـ CSS (ألوان hex وأرقام ومفاتيح خطوط معروفة بس) */
export function normalizeBannerStyles(raw: unknown): BannerStyles {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const btnRaw = (r.button && typeof r.button === 'object' ? r.button : {}) as Record<string, unknown>
  const ovRaw = (r.overlay && typeof r.overlay === 'object' ? r.overlay : {}) as Record<string, unknown>
  const radius = cleanNum(btnRaw.radius, 0, 999)
  const opacity = cleanNum(ovRaw.opacity, 0, 100)
  return {
    eyebrow: cleanElement(r.eyebrow),
    title: cleanElement(r.title),
    subtitle: cleanElement(r.subtitle),
    button: {
      ...cleanElement(btnRaw),
      ...(cleanHex(btnRaw.bg) && { bg: cleanHex(btnRaw.bg) }),
      ...(radius !== undefined && { radius }),
    },
    overlay: {
      ...(cleanHex(ovRaw.color) && { color: cleanHex(ovRaw.color) }),
      ...(opacity !== undefined && { opacity }),
    },
    layout: cleanLayout(r.layout),
    image: cleanImage(r.image),
    animation: cleanAnimation(r.animation),
    slide: cleanSlide(r.slide),
  }
}

/**
 * بيحوّل ستايل العنصر لـ inline style.
 * الحجم بيتصغّر تلقائيًا على الموبايل (حوالي 60%) ويكبر تدريجيًا لحد الحجم اللي اخترته.
 * `cqw` = نسبة من عرض البانر نفسه (البانر معرّف كـ container)، فالمعاينة في الأدمن
 * بتطلع بنفس شكل الموقع.
 */
export type BannerElementKey = 'eyebrow' | 'title' | 'subtitle' | 'button'

/** أحجام الموبايل الافتراضية القديمة (px) — بتتستخدم في المعاينة المحاكية بس */
export const MOBILE_DEFAULT_SIZE: Record<BannerElementKey, number> = { eyebrow: 14, title: 30, subtitle: 16, button: 16 }

/**
 * `device` بيتمرر في معاينة الأدمن بس (عشان نحاكي الكمبيوتر أو الموبايل بحجمه الحقيقي
 * بغض النظر عن عرض شاشة الأدمن). في الموقع نفسه بيتساب فاضي والحجم بيتدرّج مع عرض البانر.
 */
export function elementCss(
  s: BannerElementStyle | undefined,
  device?: BannerDevice,
  key?: BannerElementKey,
): CSSProperties {
  const css: CSSProperties = {}
  if (s?.color) css.color = s.color
  if (s?.weight) css.fontWeight = s.weight
  if (s?.font) {
    const f = BANNER_FONTS.find((x) => x.value === s.font)
    if (f) css.fontFamily = `${f.css}, var(--font-tajawal), sans-serif`
  }

  const dDef = key ? BANNER_DEFAULTS[key].size : undefined
  const desktop = s?.size ?? (s?.mobileSize || device ? dDef : undefined)
  const autoMobile = s?.size ? Math.max(12, Math.round(s.size * 0.6)) : key ? MOBILE_DEFAULT_SIZE[key] : undefined
  const mobile = s?.mobileSize ?? (s?.size || device ? autoMobile : undefined)

  if (device === 'desktop') {
    if (desktop) css.fontSize = `${desktop}px`
  } else if (device === 'mobile') {
    if (mobile) css.fontSize = `${mobile}px`
  } else if (desktop && mobile) {
    css.fontSize =
      mobile >= desktop
        ? `${mobile}px`
        : `clamp(${mobile}px, calc(${mobile}px + ${desktop - mobile} * (100cqw - 400px) / 624), ${desktop}px)`
  }
  return css
}

export function buttonCss(s: BannerButtonStyle | undefined, device?: BannerDevice): CSSProperties {
  const css = elementCss(s, device, 'button')
  if (s?.bg) css.backgroundColor = s.bg
  if (s?.radius !== undefined) css.borderRadius = s.radius
  return css
}
