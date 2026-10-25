// بانرات الصفحة الرئيسية — النوع المشترك بين صفحة الأدمن والهيرو

export type BannerTextPosition = 'right' | 'center' | 'left'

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
}

// الرابط لازم يكون مسار داخلي (/shop) أو http(s) — أي حاجة تانية (javascript: مثلاً) بتتتجاهل
export function safeBannerLink(link: string | null | undefined): string | null {
  const v = (link ?? '').trim()
  if (!v) return null
  if (v.startsWith('/') && !v.startsWith('//')) return v
  if (/^https?:\/\//i.test(v)) return v
  return null
}
