// lib/site-settings.ts
//
// مصدر واحد لكل "إعدادات الموقع" القابلة للتغيير من صفحة /dev:
// الألوان، العنوان، الشعار، بيانات التواصل والحسابات الاجتماعية.
//
// الإعدادات متخزنة في صف واحد بجدول public.site_settings (id = 1)
// وأي حد يقدر يقرأها (RLS: select for all)، لكن التعديل مقفول
// بالإيميل بتاع المطور بس (شوف lib/dev-config.ts والـ migration).

import { supabase } from '@/lib/supabase'

export type SiteColors = {
  background: string
  foreground: string
  card: string
  'card-foreground': string
  primary: string
  'primary-foreground': string
  secondary: string
  'secondary-foreground': string
  muted: string
  'muted-foreground': string
  accent: string
  'accent-foreground': string
  border: string
  sidebar: string
  'sidebar-foreground': string
  gold: string
  'gold-light': string
  'gold-dark': string
  cream: string
  'cream-dark': string
  charcoal: string
  'charcoal-light': string
}

export type SiteContact = {
  email: string
  phone: string
  whatsapp: string
  address: string
}

export type SiteSocial = {
  facebook: string
  instagram: string
  twitter: string
  tiktok: string
}

export type SiteSettings = {
  siteName: string
  siteTitle: string
  siteDescription: string
  logoUrl: string
  footerText: string
  colors: SiteColors
  contact: SiteContact
  social: SiteSocial
}

// نفس القيم الحالية المكتوبة في الكود، بتستخدم fallback لو حصل أي خطأ
// في قراءة الجدول (مثلاً أول تشغيل قبل عمل الـ migration)
export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'Opal Gallery',
  siteTitle: 'opal gallery | لوحات فنية راقية',
  siteDescription:
    'اكتشف مجموعتنا الفريدة من اللوحات الفنية الراقية. لوحات مرسومة بحب، تروي قصصاً على الجدران.',
  logoUrl: '/logo.png',
  footerText:
    'لوحات مرسومة بحب، تروي قصصاً على الجدران. نقدم لكم أرقى اللوحات الفنية من أمهر الفنانين.',
  colors: {
    background: '40 35% 91%',
    foreground: '160 12% 9%',
    card: '40 40% 95%',
    'card-foreground': '160 12% 9%',
    primary: '163 31% 18%',
    'primary-foreground': '40 40% 96%',
    secondary: '40 26% 85%',
    'secondary-foreground': '160 12% 9%',
    muted: '40 26% 85%',
    'muted-foreground': '160 6% 36%',
    accent: '163 31% 18%',
    'accent-foreground': '40 40% 96%',
    border: '38 20% 79%',
    sidebar: '160 12% 12%',
    'sidebar-foreground': '43 29% 96%',
    gold: '43 74% 49%',
    'gold-light': '45 80% 60%',
    'gold-dark': '40 70% 40%',
    cream: '40 35% 91%',
    'cream-dark': '40 26% 85%',
    charcoal: '160 12% 12%',
    'charcoal-light': '160 8% 24%',
  },
  contact: {
    email: 'opalgallery19@gmail.com',
    phone: '01501409242',
    whatsapp: '01501409242',
    address: 'مصر',
  },
  social: {
    facebook: 'https://www.facebook.com/share/1DrYf7XseL/',
    instagram: 'https://www.instagram.com/YOUR_PAGE_LINK',
    twitter: 'https://twitter.com/YOUR_PAGE_LINK',
    tiktok: '',
  },
}

function deepMerge<T>(base: T, override: Partial<T> | null | undefined): T {
  if (!override) return base
  const result: any = Array.isArray(base) ? [...(base as any)] : { ...(base as any) }
  for (const key of Object.keys(override as any)) {
    const overrideVal = (override as any)[key]
    const baseVal = (base as any)[key]
    if (
      overrideVal &&
      typeof overrideVal === 'object' &&
      !Array.isArray(overrideVal) &&
      baseVal &&
      typeof baseVal === 'object'
    ) {
      result[key] = deepMerge(baseVal, overrideVal)
    } else if (overrideVal !== undefined && overrideVal !== null && overrideVal !== '') {
      result[key] = overrideVal
    }
  }
  return result
}

// بيرجع إعدادات الموقع كاملة، وبيكمّل أي حقل ناقص من القيم الافتراضية
// حتى لو صف الداتابيز فيه بعض الحقول بس (عشان أي تحديث مستقبلي للأنواع
// ميكسرش الموقع لو المطور مضافش الحقل الجديد لسه)
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .select('data')
      .eq('id', 1)
      .single()

    if (error || !data) return DEFAULT_SITE_SETTINGS
    return deepMerge(DEFAULT_SITE_SETTINGS, data.data as Partial<SiteSettings>)
  } catch {
    return DEFAULT_SITE_SETTINGS
  }
}

// بتحدّث الإعدادات (partial) — بترجع {error} لو المستخدم الحالي مش
// صاحب إيميل المطور، RLS في الداتابيز هيرفض التحديث من الأساس
export async function updateSiteSettings(
  partial: Partial<SiteSettings>
): Promise<{ error: string | null }> {
  const current = await getSiteSettings()
  const merged = deepMerge(current, partial)

  const { error } = await supabase
    .from('site_settings')
    .update({ data: merged, updated_at: new Date().toISOString() })
    .eq('id', 1)

  return { error: error ? error.message : null }
}

// ============================================================
// تحويل ألوان: HEX (اللي بيستخدمه <input type="color">) <-> صيغة
// "H S% L%" اللي متخزنة بيها متغيرات الألوان في globals.css
// ============================================================

export function hexToHslString(hex: string): string {
  const cleaned = hex.replace('#', '')
  const r = parseInt(cleaned.substring(0, 2), 16) / 255
  const g = parseInt(cleaned.substring(2, 4), 16) / 255
  const b = parseInt(cleaned.substring(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

export function hslStringToHex(hslStr: string): string {
  const match = hslStr.trim().match(/^(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/)
  if (!match) return '#000000'

  const h = parseFloat(match[1]) / 360
  const s = parseFloat(match[2]) / 100
  const l = parseFloat(match[3]) / 100

  let r: number, g: number, b: number

  if (s === 0) {
    r = g = b = l
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }

  const toHex = (x: number) => {
    const hex = Math.round(x * 255).toString(16)
    return hex.length === 1 ? '0' + hex : hex
  }

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

// بتحول object الألوان كله لسطر واحد من CSS custom properties
// يتحط كـ inline style على <html> عشان يغلب القيم الافتراضية في globals.css
export function colorsToCssVarString(colors: SiteColors): string {
  return Object.entries(colors)
    .map(([key, value]) => `--${key}: ${value};`)
    .join(' ')
}
