'use client'

import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'

// ================================================================
// عداد تنازلي لانتهاء العرض — بيعتمد على products.offer_ends_at
// (وقت حقيقي واحد لكل العملاء، بيتحدد من لوحة التحكم).
// بيختفي لوحده لما الوقت يخلص، ومابيظهرش لو مفيش وقت محدد.
// ================================================================

type Remaining = { days: number; hours: number; minutes: number; seconds: number }

function getRemaining(endsAt: string): Remaining | null {
  const diff = new Date(endsAt).getTime() - Date.now()
  if (!Number.isFinite(diff) || diff <= 0) return null
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function OfferCountdown({
  endsAt,
  variant = 'full',
}: {
  endsAt?: string | null
  variant?: 'full' | 'compact'
}) {
  // نبدأ بـ null عشان السيرفر والمتصفح يطلعوا نفس الـ HTML (بدون hydration mismatch)
  const [remaining, setRemaining] = useState<Remaining | null>(null)

  useEffect(() => {
    if (!endsAt) { setRemaining(null); return }
    setRemaining(getRemaining(endsAt))
    const t = setInterval(() => {
      const r = getRemaining(endsAt)
      setRemaining(r)
      if (!r) clearInterval(t)
    }, 1000)
    return () => clearInterval(t)
  }, [endsAt])

  if (!endsAt || !remaining) return null

  if (variant === 'compact') {
    const text = remaining.days > 0
      ? `${remaining.days}ي ${pad(remaining.hours)}:${pad(remaining.minutes)}:${pad(remaining.seconds)}`
      : `${pad(remaining.hours)}:${pad(remaining.minutes)}:${pad(remaining.seconds)}`
    return (
      <div
        className="flex items-center justify-center gap-1.5 rounded-md bg-destructive/10 px-2 py-1 text-destructive"
        style={{ fontSize: 11, fontWeight: 700 }}
        title="الوقت المتبقي على انتهاء العرض"
      >
        <Clock className="h-3 w-3" />
        <span>ينتهي العرض بعد</span>
        <span dir="ltr" style={{ fontVariantNumeric: 'tabular-nums' }}>{text}</span>
      </div>
    )
  }

  const units: [string, number][] = [
    ...(remaining.days > 0 ? ([['يوم', remaining.days]] as [string, number][]) : []),
    ['ساعة', remaining.hours],
    ['دقيقة', remaining.minutes],
    ['ثانية', remaining.seconds],
  ]

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-destructive">
        <Clock className="h-4 w-4" />
        العرض ينتهي بعد:
      </div>
      <div className="flex items-center gap-2" dir="ltr">
        {units.map(([label, value]) => (
          <div
            key={label}
            className="flex min-w-[56px] flex-col items-center justify-center rounded-lg border border-destructive/25 bg-background px-2 py-2"
          >
            <span className="text-xl font-extrabold leading-none text-destructive" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {pad(value)}
            </span>
            <span className="mt-1 text-[10px] text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
