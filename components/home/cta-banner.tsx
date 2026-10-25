import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { OptionalImage } from '@/components/home/themed-image'
import { cn } from '@/lib/utils'

const buttonClass =
  'inline-flex h-11 items-center gap-3 rounded-md bg-banner-button px-7 text-sm font-bold text-banner-button-foreground shadow transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-banner'

/** خلفية النسيج: صورة public/home/banner-texture.jpg ولو مش موجودة بيظهر نسيج CSS */
function Texture({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('home-oil absolute overflow-hidden', className)}>
      <OptionalImage src="/home/banner-texture.jpg" alt="" fill loading="lazy" sizes="100vw" className="object-cover" />
    </div>
  )
}

export function CtaBanner() {
  return (
    <section aria-labelledby="cta-title">
      {/* الوضع الداكن: بطاقة جوه عرض الصفحة (مش بعرض الشاشة كلها)، نص في المنتصف */}
      <div className="mx-auto hidden w-full max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8 dark:block">
      <div className="relative isolate overflow-hidden rounded-2xl border border-border text-banner-foreground">
        <Texture className="inset-0 -z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-banner/70" />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-14 text-center sm:py-16">
          <h2 id="cta-title" className="text-2xl font-extrabold sm:text-3xl">حول جدرانك إلى معرض فني</h2>
          <p className="leading-8 text-banner-foreground/85">
            اختر من مجموعتنا الواسعة من اللوحات الفنية، وامنح مساحتك لمسة من الإبداع والجمال.
          </p>
          <Link href="/shop" className={buttonClass}>
            تصفح جميع اللوحات
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      </div>

      {/* الوضع الفاتح: بطاقة داكنة مستديرة، النسيج على جانب والنص على الجانب الآخر */}
      <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-4 sm:px-6 lg:px-8 dark:hidden">
        <div className="relative isolate overflow-hidden rounded-2xl bg-banner text-banner-foreground">
          <Texture className="inset-y-0 left-0 -z-10 w-full lg:w-1/2" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-banner/70 via-banner/85 to-banner lg:from-transparent lg:via-banner/15" />
          <div className="grid lg:grid-cols-2">
            <div className="flex flex-col items-start gap-4 p-8 sm:p-10 lg:py-12">
              <h2 className="text-2xl font-extrabold sm:text-3xl">حول جدرانك إلى معرض فني</h2>
              <p className="max-w-md leading-8 text-banner-foreground/90">
                اختر من مجموعتنا الواسعة من اللوحات الفنية، وامنح مساحتك لمسة من الإبداع والجمال.
              </p>
              <Link href="/shop" className={buttonClass}>
                تصفح جميع اللوحات
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="hidden lg:block" aria-hidden />
          </div>
        </div>
      </div>
    </section>
  )
}
