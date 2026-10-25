import Link from 'next/link'
import { Truck } from 'lucide-react'

export function TrackOrderStrip() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-border bg-card px-6 py-5 sm:flex-row">
        <div className="flex items-center gap-3 text-center sm:text-right">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-highlight">
            <Truck className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-bold text-card-foreground">عندك طلب قيد التوصيل؟</p>
            <p className="text-xs text-muted-foreground">تابع حالة طلبك لحظة بلحظة برقم الطلب وإيميلك</p>
          </div>
        </div>
        <Link
          href="/track-order"
          className="flex-shrink-0 rounded-lg bg-brand px-6 py-2.5 text-sm font-bold text-brand-foreground transition-colors hover:bg-brand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          تتبع طلبك
        </Link>
      </div>
    </section>
  )
}
