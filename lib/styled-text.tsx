import type { CSSProperties, ReactNode } from 'react'

// ================================================================
// تنسيق كل كلمة لوحدها داخل نص التاب
// ----------------------------------------------------------------
// النص بيتخزن بعلامات حوالين الكلمات المنسّقة:  "لوحة [[a1b2|رائعة]] جدا"
// والتنسيق نفسه بيتخزن في tab.spans:  { a1b2: { color: '#c00', size: 22 } }
// كده لو عدّلت النص التنسيق مش بيتلخبط (مش مربوط بمكان الحرف).
// ================================================================

export type SpanStyle = {
  font?: string
  size?: number
  color?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
}
export type SpanMap = Record<string, SpanStyle>

export const SPAN_RE = /\[\[([a-z0-9]+)\|([\s\S]*?)\]\]/g

export const newSpanId = () => Math.random().toString(36).slice(2, 8)

export function spanToCss(s?: SpanStyle): CSSProperties {
  if (!s) return {}
  return {
    ...(s.font ? { fontFamily: s.font } : {}),
    ...(s.size ? { fontSize: `${s.size}px` } : {}),
    ...(s.color ? { color: s.color } : {}),
    ...(s.bold !== undefined ? { fontWeight: s.bold ? 700 : 400 } : {}),
    ...(s.italic ? { fontStyle: 'italic' } : {}),
    ...(s.underline ? { textDecoration: 'underline' } : {}),
  }
}

// يشيل العلامات ويرجّع النص العادي (للبحث / الفلترة / الـ SEO)
export function stripSpans(text: string): string {
  return (text || '').replace(SPAN_RE, '$2')
}

// يحوّل النص + التنسيقات لعناصر React
export function renderStyledText(text: string, spans?: SpanMap | null): ReactNode[] {
  const src = text || ''
  const out: ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  const re = new RegExp(SPAN_RE.source, 'g')
  while ((m = re.exec(src))) {
    if (m.index > last) out.push(src.slice(last, m.index))
    const [, id, inner] = m
    out.push(
      <span key={`${id}-${m.index}`} style={spanToCss(spans?.[id])}>
        {inner}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < src.length) out.push(src.slice(last))
  return out
}
