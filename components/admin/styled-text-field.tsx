'use client'

import { useRef, useState } from 'react'
import { Bold, Italic, Underline, Eraser } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import {
  SPAN_RE, newSpanId, renderStyledText,
  type SpanMap, type SpanStyle,
} from '@/lib/styled-text'

type Props = {
  value: string
  spans?: SpanMap
  onChange: (value: string, spans: SpanMap) => void
  fonts: { id: string; label: string }[]
  sizes: number[]
  multiline?: boolean
  rows?: number
  placeholder?: string
  className?: string
  // تنسيق الأساس (تنسيق التاب) عشان المعاينة تطلع زي الموقع
  baseStyle?: React.CSSProperties
}

type Marker = { id: string; start: number; end: number; innerStart: number; innerEnd: number }

function findMarkers(text: string): Marker[] {
  const re = new RegExp(SPAN_RE.source, 'g')
  const out: Marker[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const innerStart = m.index + 2 + m[1].length + 1
    out.push({
      id: m[1],
      start: m.index,
      end: m.index + m[0].length,
      innerStart,
      innerEnd: innerStart + m[2].length,
    })
  }
  return out
}

export function StyledTextField({
  value, spans = {}, onChange, fonts, sizes,
  multiline = true, rows = 5, placeholder, className, baseStyle,
}: Props) {
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null)
  const [sel, setSel] = useState({ start: 0, end: 0 })
  const [open, setOpen] = useState(false)
  const [hint, setHint] = useState('')

  const saveSel = () => {
    const el = ref.current
    if (el) setSel({ start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 })
  }

  const markers = findMarkers(value)
  // الكلمة المنسّقة اللي المؤشر / التحديد واقف جواها دلوقتي
  const active = markers.find(m => sel.start >= m.innerStart && sel.end <= m.innerEnd)
  const activeStyle: SpanStyle = (active && spans[active.id]) || {}

  const apply = (patch: Partial<SpanStyle>) => {
    setHint('')
    // 1) تعديل كلمة منسّقة بالفعل
    if (active) {
      onChange(value, { ...spans, [active.id]: { ...spans[active.id], ...patch } })
      return
    }
    // 2) تنسيق كلمة جديدة
    let { start, end } = sel
    if (start === end) { setHint('حدد الكلمة من النص الأول وبعدين اختار التنسيق'); return }
    const chunk = value.slice(start, end)
    // نشيل المسافات من أول وآخر التحديد
    start += chunk.length - chunk.trimStart().length
    end -= chunk.length - chunk.trimEnd().length
    if (start >= end) { setHint('حدد الكلمة من النص الأول وبعدين اختار التنسيق'); return }
    // لو التحديد داخل على تنسيق تاني بشكل جزئي
    if (markers.some(m => start < m.end && end > m.start)) {
      setHint('التحديد متداخل مع كلمة منسّقة. حدد كلمة تانية أو اضغط "مسح التنسيق" الأول')
      return
    }
    const id = newSpanId()
    const selected = value.slice(start, end)
    const next = `${value.slice(0, start)}[[${id}|${selected}]]${value.slice(end)}`
    const innerStart = start + 2 + id.length + 1
    setSel({ start: innerStart, end: innerStart + selected.length })
    onChange(next, { ...spans, [id]: patch })
  }

  // مسح التنسيق من الكلمات اللي في التحديد (أو اللي المؤشر جواها)
  const clear = () => {
    setHint('')
    const hit = markers.filter(m =>
      sel.start === sel.end
        ? sel.start >= m.start && sel.start <= m.end
        : sel.start < m.end && sel.end > m.start,
    )
    if (!hit.length) { setHint('مفيش تنسيق في الجزء المحدد'); return }
    let next = value
    const nextSpans = { ...spans }
    // من الآخر للأول عشان الأماكن ما تتغيرش
    for (const m of [...hit].reverse()) {
      next = next.slice(0, m.start) + next.slice(m.innerStart, m.innerEnd) + next.slice(m.end)
      delete nextSpans[m.id]
    }
    const first = hit[0]
    setSel({ start: first.start, end: first.start })
    onChange(next, nextSpans)
  }

  // تنظيف التنسيقات المهملة بيتم وقت الحفظ (الحقول في نفس التاب بتشارك نفس الخريطة)
  const handleText = (text: string) => onChange(text, spans)

  const hasAnyStyle = markers.length > 0
  const btn = (on?: boolean) =>
    `flex h-6 w-6 items-center justify-center rounded border ${on ? 'border-primary bg-primary/10' : 'bg-background'}`

  const field = multiline ? (
    <Textarea
      ref={ref as any}
      dir="rtl"
      value={value}
      rows={rows}
      placeholder={placeholder}
      className={className}
      style={baseStyle}
      onChange={(e) => handleText(e.target.value)}
      onSelect={saveSel} onKeyUp={saveSel} onMouseUp={saveSel} onBlur={saveSel}
    />
  ) : (
    <Input
      ref={ref as any}
      dir="rtl"
      value={value}
      placeholder={placeholder}
      className={className}
      style={baseStyle}
      onChange={(e) => handleText(e.target.value)}
      onSelect={saveSel} onKeyUp={saveSel} onMouseUp={saveSel} onBlur={saveSel}
    />
  )

  return (
    <div
      className="space-y-1.5"
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}
    >
      {field}

      {(open || hasAnyStyle) && (
        <div className="space-y-1.5 rounded-md border border-dashed border-primary/40 bg-primary/5 p-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">
              {active ? 'تنسيق الكلمة المحددة:' : 'حدد كلمة وبعدين نسّقها:'}
            </span>
            <select
              value={activeStyle.font || ''}
              onChange={(e) => apply({ font: e.target.value || undefined })}
              className="rounded border bg-background px-2 py-1"
              title="نوع الخط"
            >
              {fonts.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
            <select
              value={activeStyle.size || ''}
              onChange={(e) => apply({ size: e.target.value ? Number(e.target.value) : undefined })}
              className="rounded border bg-background px-2 py-1"
              title="حجم الخط"
            >
              <option value="">الحجم الافتراضي</option>
              {sizes.map(n => <option key={n} value={n}>{n}px</option>)}
            </select>
            <input
              type="color"
              value={activeStyle.color || '#000000'}
              onChange={(e) => apply({ color: e.target.value })}
              className="h-6 w-7 cursor-pointer rounded border p-0"
              title="لون الكلمة"
            />
            <button type="button" className={btn(activeStyle.bold)} title="عريض"
              onClick={() => apply({ bold: !activeStyle.bold })}><Bold className="h-3 w-3" /></button>
            <button type="button" className={btn(activeStyle.italic)} title="مائل"
              onClick={() => apply({ italic: !activeStyle.italic })}><Italic className="h-3 w-3" /></button>
            <button type="button" className={btn(activeStyle.underline)} title="تسطير"
              onClick={() => apply({ underline: !activeStyle.underline })}><Underline className="h-3 w-3" /></button>
            <button type="button" onClick={clear}
              className="flex items-center gap-1 rounded border bg-background px-2 py-1 text-muted-foreground hover:text-destructive">
              <Eraser className="h-3 w-3" /> مسح التنسيق
            </button>
          </div>
          {hint && <p className="text-destructive">{hint}</p>}
          {hasAnyStyle && (
            <div className="rounded bg-background p-2">
              <span className="mb-1 block text-[11px] text-muted-foreground">معاينة:</span>
              <div dir="rtl" style={{ whiteSpace: 'pre-wrap', ...baseStyle }}>
                {renderStyledText(value, spans)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
