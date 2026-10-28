// إعدادات شكل الكروت — النوع المشترك بين صفحة الأدمن (/admin/cards) وكل أنواع الكروت

import type { CSSProperties } from 'react'

export type CardKind = 'home' | 'shop' | 'category'
export type CardFit = 'cover' | 'contain' | 'fill'
export type CardAspect = '4/5' | '1/1' | '4/3' | '3/4' | '16/9'
export type CardDevice = 'desktop' | 'tablet' | 'mobile'
export const CARD_DEVICES: CardDevice[] = ['desktop', 'tablet', 'mobile']

export const CARD_ASPECTS: { value: CardAspect; label: string }[] = [
  { value: '4/5', label: 'طولي 4:5' },
  { value: '3/4', label: 'طولي 3:4' },
  { value: '1/1', label: 'مربع' },
  { value: '4/3', label: 'عرضي 4:3' },
  { value: '16/9', label: 'عريض 16:9' },
]

export const CARD_FITS: { value: CardFit; label: string; hint: string }[] = [
  { value: 'cover', label: 'ملء الإطار', hint: 'الصورة تملا الإطار وممكن تتقص من الأطراف' },
  { value: 'contain', label: 'احتواء', hint: 'الصورة كلها تظهر من غير قص' },
  { value: 'fill', label: 'تمديد', hint: 'الصورة تتمدد على الإطار (ممكن تتشوّه)' },
]

/** أي قيمة ناقصة = بتورّث من إعدادات الكل ثم من الافتراضي */
export type CardSettings = {
  zoom?: number // 100..300 (%) — أقل من 100 مش مسموح عشان ما يظهرش فراغ ورا الصورة
  x?: number // -50..50 (% من عرض الإطار)
  y?: number // -50..50
  fit?: CardFit
  aspect?: CardAspect
  height?: number // px — لو متحدد بيغلب النسبة
  blend?: boolean // دمج الخلفية البيضاء للصورة مع الكارت (multiply)
  imgBg?: string // لون خلف الصورة (بيبان مع «احتواء»)
  cardBg?: string
  titleColor?: string
  priceColor?: string
  radius?: number // px
  hoverZoom?: boolean
  image?: string // صورة مخصّصة للكارت (للأقسام بس) — رابط http(s) أو مسار داخلي
  cardWidth?: number // بيتحسب من «حجم الكروت الموحد» (CardSizeSettings) — مش بيتخزن جوه كل كارت
  /** تخصيص التابلت / الموبايل لوحدهم (الديسكتوب = الحقول اللي فوق). أي قيمة ناقصة بتورّث من الديسكتوب. */
  tablet?: CardDeviceSettings
  mobile?: CardDeviceSettings
}

/** الحقول اللي بتتغيّر من جهاز للتاني (الصورة + إطارها + عرض الكارت) */
export const DEVICE_KEYS = ['zoom', 'x', 'y', 'fit', 'aspect', 'height', 'blend'] as const
export type CardDeviceSettings = Pick<CardSettings, (typeof DEVICE_KEYS)[number]>

export type ProductCardOverrides = Partial<Record<'home' | 'shop', CardSettings>>

export type ResolvedCardSettings = Required<Pick<CardSettings, 'zoom' | 'x' | 'y' | 'fit' | 'aspect' | 'blend' | 'hoverZoom'>> &
  Pick<CardSettings, 'height' | 'imgBg' | 'cardBg' | 'titleColor' | 'priceColor' | 'radius' | 'image' | 'cardWidth'>

/** صف تخصيص قسم واحد في جدول card_settings بيبقى id = 'category:<id القسم>' */
export const CATEGORY_ROW_PREFIX = 'category:'
export const categoryRowId = (categoryId: string) => `${CATEGORY_ROW_PREFIX}${categoryId}`

// نفس الشكل الحالي للكروت قبل ما الأدمن يغيّر حاجة
export const CARD_DEFAULTS: Record<CardKind, ResolvedCardSettings> = {
  home: { zoom: 100, x: 0, y: 0, fit: 'cover', aspect: '4/3', blend: false, hoverZoom: true },
  shop: { zoom: 100, x: 0, y: 0, fit: 'cover', aspect: '4/5', blend: false, hoverZoom: true },
  category: { zoom: 100, x: 0, y: 0, fit: 'cover', aspect: '4/3', blend: false, hoverZoom: true },
}

const HEX = /^#[0-9a-fA-F]{6}$/
const num = (v: unknown, min: number, max: number): number | undefined => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : undefined
}
const hex = (v: unknown) => (typeof v === 'string' && HEX.test(v) ? v : undefined)
// الصورة لازم تكون رابط http(s) أو مسار داخلي — أي حاجة تانية (javascript: مثلاً) بتتتجاهل
const imageUrl = (v: unknown) => {
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  if (!t || t.length > 1000) return undefined
  if (/^https?:\/\//i.test(t) || (t.startsWith('/') && !t.startsWith('//'))) return t
  return undefined
}

function normalizeFields(raw: unknown): CardSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: CardSettings = {}
  const zoom = num(r.zoom, 100, 300)
  const x = num(r.x, -50, 50)
  const y = num(r.y, -50, 50)
  const height = num(r.height, 80, 900)
  const radius = num(r.radius, 0, 40)
  if (zoom !== undefined) out.zoom = zoom
  if (x !== undefined) out.x = x
  if (y !== undefined) out.y = y
  if (height !== undefined) out.height = height
  if (radius !== undefined) out.radius = radius
  if (r.fit === 'cover' || r.fit === 'contain' || r.fit === 'fill') out.fit = r.fit
  if (CARD_ASPECTS.some((a) => a.value === r.aspect)) out.aspect = r.aspect as CardAspect
  if (typeof r.blend === 'boolean') out.blend = r.blend
  if (typeof r.hoverZoom === 'boolean') out.hoverZoom = r.hoverZoom
  const image = imageUrl(r.image)
  if (image) out.image = image
  for (const k of ['imgBg', 'cardBg', 'titleColor', 'priceColor'] as const) {
    const c = hex(r[k])
    if (c) out[k] = c
  }
  return out
}

/** بينضّف JSON جاي من الداتابيز: أرقام داخل حدودها، ألوان hex، وقيم معروفة بس (وتخصيص التابلت/الموبايل) */
export function normalizeCardSettings(raw: unknown): CardSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = normalizeFields(r)
  for (const dev of ['tablet', 'mobile'] as const) {
    const f = normalizeFields(r[dev]) as Record<string, unknown>
    const picked: Record<string, unknown> = {}
    for (const k of DEVICE_KEYS) if (f[k] !== undefined) picked[k] = f[k]
    if (Object.keys(picked).length > 0) out[dev] = picked as CardDeviceSettings
  }
  return out
}

export function normalizeOverrides(raw: unknown): ProductCardOverrides {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: ProductCardOverrides = {}
  for (const k of ['home', 'shop'] as const) {
    const s = normalizeCardSettings(r[k])
    if (Object.keys(s).length > 0) out[k] = s
  }
  return out
}

/**
 * حجم الكروت الموحد: لكل جهاز (ديسكتوب / تابلت / موبايل) عرض الكارت وارتفاع إطار الصورة.
 * بيتطبّق على كل الكروت (الرئيسية والمتجر والأقسام وأي لوحة/قسم مخصّص) على نفس الجهاز،
 * وبيتخزن في صف card_settings بـ id = 'size'.
 */
export type CardSizeBox = { cardWidth?: number; height?: number }
export type CardSizeSettings = Partial<Record<CardDevice, CardSizeBox>>
export const CARD_SIZE_ROW_ID = 'size'

export function normalizeSizeSettings(raw: unknown): CardSizeSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: CardSizeSettings = {}
  for (const dev of CARD_DEVICES) {
    const b = (r[dev] && typeof r[dev] === 'object' ? r[dev] : {}) as Record<string, unknown>
    const box: CardSizeBox = {}
    const w = num(b.cardWidth, 50, 100)
    const h = num(b.height, 80, 600)
    if (w !== undefined) box.cardWidth = w
    if (h !== undefined) box.height = h
    if (Object.keys(box).length > 0) out[dev] = box
  }
  return out
}

/** الحجم الموحد هو آخر كلمة: العرض دايمًا منه، والارتفاع لو متحدد بيغلب أي ارتفاع/نسبة */
export function applySize(s: ResolvedCardSettings, box?: CardSizeBox | null): ResolvedCardSettings {
  const out: ResolvedCardSettings = { ...s }
  delete out.cardWidth
  if (box?.cardWidth !== undefined) out.cardWidth = box.cardWidth
  if (box?.height !== undefined) out.height = box.height
  return out
}

/**
 * بيطبّق طبقة إعدادات فوق قيم جاهزة. لو الطبقة حدّدت «ارتفاع» بيغلب النسبة، ولو حدّدت «نسبة» من غير ارتفاع
 * بتلغي الارتفاع الموروث (عشان الأدمن يقدر يرجع للنسبة في جهاز معيّن).
 */
export function mergeSettings(base: ResolvedCardSettings, layer: CardSettings | CardDeviceSettings | null | undefined): ResolvedCardSettings {
  const merged: Record<string, unknown> = { ...base }
  if (!layer) return merged as ResolvedCardSettings
  const fields = layer as Record<string, unknown>
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || k === 'tablet' || k === 'mobile') continue
    merged[k] = v
  }
  if (fields.height === undefined && fields.aspect !== undefined) delete merged.height
  return merged as ResolvedCardSettings
}

/** الحقول الأساسية (الديسكتوب) من غير تخصيص التابلت/الموبايل */
export function baseFieldsOf(layer: CardSettings | null | undefined): CardSettings {
  if (!layer) return {}
  const { tablet: _t, mobile: _m, ...rest } = layer
  return rest
}

/**
 * الإعدادات النهائية لجهاز معيّن. كل طبقة (إعدادات الكل ← القسم/اللوحة) بتتطبّق كأساسها ثم تخصيصها للجهاز،
 * والأخيرة هي الأقوى: الافتراضي ← الكل ← الكل[جهاز] ← اللوحة ← اللوحة[جهاز]
 */
export function resolveForDevice(
  kind: CardKind,
  device: CardDevice,
  size: CardSizeSettings | null | undefined,
  ...layers: (CardSettings | null | undefined)[]
): ResolvedCardSettings {
  let out: ResolvedCardSettings = { ...CARD_DEFAULTS[kind] }
  for (const raw of layers) {
    if (!raw) continue
    const layer = normalizeCardSettings(raw)
    out = mergeSettings(out, baseFieldsOf(layer))
    if (device !== 'desktop') out = mergeSettings(out, layer[device])
  }
  return applySize(out, size?.[device])
}

export function resolveAllDevices(
  kind: CardKind,
  size: CardSizeSettings | null | undefined,
  ...layers: (CardSettings | null | undefined)[]
): Record<CardDevice, ResolvedCardSettings> {
  return {
    desktop: resolveForDevice(kind, 'desktop', size, ...layers),
    tablet: resolveForDevice(kind, 'tablet', size, ...layers),
    mobile: resolveForDevice(kind, 'mobile', size, ...layers),
  }
}

/** الافتراضي ← إعدادات الكل ← تخصيص اللوحة (الأخير بيغلب) — نسخة الديسكتوب */
export function resolveCardSettings(kind: CardKind, ...layers: (CardSettings | null | undefined)[]): ResolvedCardSettings {
  return resolveForDevice(kind, 'desktop', undefined, ...layers)
}

/** ستايل إطار الصورة (النسبة أو الارتفاع الثابت + لون الخلفية) */
export function frameCss(s: ResolvedCardSettings): CSSProperties {
  return {
    ...(s.height ? { height: s.height } : { aspectRatio: s.aspect.replace('/', ' / ') }),
  }
}

/**
 * الألوان اللي الأدمن اختارها للكارت بتتحط كـ CSS variables، وبتتطبّق في الوضع الفاتح بس
 * (الكلاسات .cc-* في globals.css). في الدارك مود الكارت بيفضل بألوان الثيم الداكن
 * مهما كان اللون المختار، فمفيش خلفية فاتحة ولا نص غامق يبوّظ الشكل.
 */
export function cardColorVars(s: ResolvedCardSettings): CSSProperties {
  const vars: Record<string, string> = {}
  if (s.cardBg) vars['--cc-bg'] = s.cardBg
  if (s.titleColor) vars['--cc-title'] = s.titleColor
  if (s.priceColor) vars['--cc-price'] = s.priceColor
  if (s.imgBg) vars['--cc-img-bg'] = s.imgBg
  return vars as CSSProperties
}

/** أقل تكبير مسموح (الصورة لازم تملا الإطار دايمًا) */
export const MIN_CARD_ZOOM = 100

/**
 * ستايل الصورة نفسها.
 * في «ملء الإطار» و«تمديد» الصورة دايمًا بتملا الإطار من غير أي فراغ: التحريك بيتم بـ object-position
 * (بيكشف الجزء الحقيقي من الصورة اللي كان مقصوص) والتكبير بـ scale حوالين نفس النقطة، فمهما حرّكت
 * أو كبّرت الحواف مش بتبان. القيم x / y المحفوظة (-50..50) بتتحوّل لنقطة 0..100%.
 * «احتواء» بيفضل زي ما هو (الفراغ فيه مقصود ولونه من «لون خلف الصورة»).
 */
export function imageCss(s: ResolvedCardSettings): CSSProperties {
  const blend = s.blend ? { mixBlendMode: 'multiply' as const } : {}
  if (s.fit === 'contain') {
    const moved = s.zoom !== 100 || s.x !== 0 || s.y !== 0
    return {
      objectFit: s.fit,
      ...(moved ? { transform: `translate(${s.x}%, ${s.y}%) scale(${s.zoom / 100})` } : {}),
      ...blend,
    }
  }
  const px = Math.min(100, Math.max(0, 50 - s.x))
  const py = Math.min(100, Math.max(0, 50 - s.y))
  const zoom = Math.max(MIN_CARD_ZOOM, s.zoom)
  return {
    objectFit: s.fit,
    ...(px !== 50 || py !== 50 ? { objectPosition: `${px}% ${py}%` } : {}),
    ...(zoom !== 100 ? { transform: `scale(${zoom / 100})`, transformOrigin: `${px}% ${py}%` } : {}),
    ...blend,
  }
}

/**
 * متغيرات CSS لكل جهاز (d = ديسكتوب، t = تابلت ≤1023px، m = موبايل ≤639px).
 * الكلاسات .cc-frame / .cc-img / .cc-card-w في globals.css بتختار المتغيرات المناسبة بـ media query،
 * فالشكل بيتظبط على كل جهاز من غير JavaScript ومن غير وميض وقت التحميل.
 */
export function responsiveCardVars(by: Record<CardDevice, ResolvedCardSettings>): CSSProperties {
  const keys: Record<CardDevice, string> = { desktop: 'd', tablet: 't', mobile: 'm' }
  const v: Record<string, string> = {}
  for (const dev of CARD_DEVICES) {
    const s = by[dev]
    const k = keys[dev]
    const img = imageCss(s)
    v[`--cc-${k}-h`] = s.height ? `${s.height}px` : 'auto'
    v[`--cc-${k}-ar`] = s.height ? 'auto' : s.aspect.replace('/', ' / ')
    v[`--cc-${k}-fit`] = String(img.objectFit ?? 'cover')
    v[`--cc-${k}-pos`] = String(img.objectPosition ?? '50% 50%')
    v[`--cc-${k}-tf`] = String(img.transform ?? 'none')
    v[`--cc-${k}-origin`] = String(img.transformOrigin ?? '50% 50%')
    v[`--cc-${k}-blend`] = String(img.mixBlendMode ?? 'normal')
    v[`--cc-${k}-w`] = `${s.cardWidth ?? 100}%`
  }
  return v as CSSProperties
}

/**
 * ستايل الكارت كله: `cs` = إعدادات الديسكتوب (ألوان، تدوير، hover) و`vars` = المتغيرات اللي بتتحط على الكارت.
 * `forced` = معاينة الأدمن (إعدادات جهاز واحد جاهزة بتتطبّق على كل المقاسات).
 */
export function buildCardStyle(
  kind: CardKind,
  forced: ResolvedCardSettings | undefined,
  size: CardSizeSettings | null | undefined,
  ...layers: (CardSettings | null | undefined)[]
): { cs: ResolvedCardSettings; vars: CSSProperties } {
  const by = forced ? { desktop: forced, tablet: forced, mobile: forced } : resolveAllDevices(kind, size, ...layers)
  return { cs: by.desktop, vars: { ...cardColorVars(by.desktop), ...responsiveCardVars(by) } }
}
