// إعدادات شكل الكروت — النوع المشترك بين صفحة الأدمن (/admin/cards) وكل أنواع الكروت

import type { CSSProperties } from 'react'

export type CardKind = 'home' | 'shop' | 'category'
export type CardFit = 'cover' | 'contain' | 'fill'
export type CardAspect = '4/5' | '1/1' | '4/3' | '3/4' | '16/9'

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
  zoom?: number // 50..300 (%)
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
}

export type ProductCardOverrides = Partial<Record<'home' | 'shop', CardSettings>>

export type ResolvedCardSettings = Required<Pick<CardSettings, 'zoom' | 'x' | 'y' | 'fit' | 'aspect' | 'blend' | 'hoverZoom'>> &
  Pick<CardSettings, 'height' | 'imgBg' | 'cardBg' | 'titleColor' | 'priceColor' | 'radius'>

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

/** بينضّف JSON جاي من الداتابيز: أرقام داخل حدودها، ألوان hex، وقيم معروفة بس */
export function normalizeCardSettings(raw: unknown): CardSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out: CardSettings = {}
  const zoom = num(r.zoom, 50, 300)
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
  for (const k of ['imgBg', 'cardBg', 'titleColor', 'priceColor'] as const) {
    const c = hex(r[k])
    if (c) out[k] = c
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

/** الافتراضي ← إعدادات الكل ← تخصيص اللوحة (الأخير بيغلب) */
export function resolveCardSettings(kind: CardKind, ...layers: (CardSettings | null | undefined)[]): ResolvedCardSettings {
  const merged: Record<string, unknown> = { ...CARD_DEFAULTS[kind] }
  for (const layer of layers) {
    if (!layer) continue
    for (const [k, v] of Object.entries(normalizeCardSettings(layer))) merged[k] = v
  }
  return merged as ResolvedCardSettings
}

/** ستايل إطار الصورة (النسبة أو الارتفاع الثابت + لون الخلفية) */
export function frameCss(s: ResolvedCardSettings): CSSProperties {
  return {
    ...(s.height ? { height: s.height } : { aspectRatio: s.aspect.replace('/', ' / ') }),
    ...(s.imgBg ? { backgroundColor: s.imgBg } : {}),
  }
}

/** ستايل الصورة نفسها (طريقة العرض + التكبير + الإزاحة + الدمج) */
export function imageCss(s: ResolvedCardSettings): CSSProperties {
  const moved = s.zoom !== 100 || s.x !== 0 || s.y !== 0
  return {
    objectFit: s.fit,
    ...(moved ? { transform: `translate(${s.x}%, ${s.y}%) scale(${s.zoom / 100})` } : {}),
    ...(s.blend ? { mixBlendMode: 'multiply' as const } : {}),
  }
}
