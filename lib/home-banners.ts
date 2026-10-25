// بانرات الصفحة الرئيسية — النوع المشترك بين صفحة الأدمن والهيرو
import type { CSSProperties } from 'react'

export type BannerTextPosition = 'right' | 'center' | 'left'

/** ستايل عنصر نصي واحد. أي قيمة ناقصة = الشكل الافتراضي. */
export type BannerElementStyle = {
  color?: string // #rrggbb
  size?: number // px على الكمبيوتر (الموبايل بيصغّر تلقائيًا)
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

export type BannerStyles = {
  eyebrow?: BannerElementStyle
  title?: BannerElementStyle
  subtitle?: BannerElementStyle
  button?: BannerButtonStyle
  overlay?: BannerOverlayStyle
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
  return {
    ...(cleanHex(r.color) && { color: cleanHex(r.color) }),
    ...(cleanNum(r.size, 10, 140) !== undefined && { size: cleanNum(r.size, 10, 140) }),
    ...(weight !== undefined && { weight }),
    ...(font && { font }),
  }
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
  }
}

/**
 * بيحوّل ستايل العنصر لـ inline style.
 * الحجم بيتصغّر تلقائيًا على الموبايل (حوالي 60%) ويكبر تدريجيًا لحد الحجم اللي اخترته.
 * `cqw` = نسبة من عرض البانر نفسه (البانر معرّف كـ container)، فالمعاينة في الأدمن
 * بتطلع بنفس شكل الموقع.
 */
export function elementCss(s: BannerElementStyle | undefined): CSSProperties {
  if (!s) return {}
  const css: CSSProperties = {}
  if (s.color) css.color = s.color
  if (s.weight) css.fontWeight = s.weight
  if (s.font) {
    const f = BANNER_FONTS.find((x) => x.value === s.font)
    if (f) css.fontFamily = `${f.css}, var(--font-tajawal), sans-serif`
  }
  if (s.size) {
    const desktop = s.size
    const mobile = Math.max(12, Math.round(desktop * 0.6))
    css.fontSize =
      mobile >= desktop
        ? `${desktop}px`
        : `clamp(${mobile}px, calc(${mobile}px + ${desktop - mobile} * (100cqw - 400px) / 624), ${desktop}px)`
  }
  return css
}

export function buttonCss(s: BannerButtonStyle | undefined): CSSProperties {
  if (!s) return {}
  const css = elementCss(s)
  if (s.bg) css.backgroundColor = s.bg
  if (s.radius !== undefined) css.borderRadius = s.radius
  return css
}
