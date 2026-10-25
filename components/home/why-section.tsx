import { Palette, Award, ShieldCheck, Truck, type LucideIcon } from 'lucide-react'
import { OptionalImage } from '@/components/home/themed-image'
import { RoomScene } from '@/components/home/room-scene'

type WhySectionProps = {
  siteName: string
  /** صورة لوحة للمشهد الاحتياطي (لو صور الغرف مش موجودة) */
  fallbackImage?: string | null
  fallbackAlt?: string
}

// النصوص الفرعية مأخوذة من كلام المتجر الحالي (ضمان الأصالة، التوصيل، طرق الدفع المتاحة) بدون وعود جديدة
const features: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: Palette, title: 'تصاميم فريدة', desc: 'بأيدٍ فنية مبدعة' },
  { icon: Award, title: 'لوحات أصلية', desc: 'أصلية ١٠٠٪ مع شهادة أصالة' },
  { icon: ShieldCheck, title: 'دفع آمن', desc: 'بطاقة أو محفظة أو عند الاستلام' },
  { icon: Truck, title: 'شحن آمن', desc: 'توصيل آمن لباب منزلك' },
]

export function WhySection({ siteName, fallbackImage, fallbackAlt = '' }: WhySectionProps) {
  return (
    <section aria-labelledby="why-title" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="grid overflow-hidden rounded-2xl bg-surface-muted lg:grid-cols-[1.05fr_1fr]">
        {/* الصورة — على اليمين في RTL كما في التصميم */}
        <div className="relative min-h-64 sm:min-h-80 lg:min-h-[26rem]">
          <RoomScene
            image={fallbackImage}
            alt={fallbackAlt}
            className="absolute inset-0"
            sizes="(max-width: 1024px) 100vw, 45vw"
          />
          <OptionalImage
            src="/home/why-light.jpg"
            alt=""
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover dark:hidden"
          />
          <OptionalImage
            src="/home/why-dark.jpg"
            alt=""
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="hidden object-cover dark:block"
          />
        </div>

        <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10">
          <div>
            <p className="mb-2 text-sm text-muted-foreground">لوحات فنية تضيف لمسة فريدة لمساحتك</p>
            <h2 id="why-title" className="text-2xl font-extrabold text-foreground sm:text-3xl">
              لماذا تختار {siteName}؟
            </h2>
          </div>
          <p className="max-w-lg leading-8 text-muted-foreground">
            نقدم لك لوحات فنية مرسومة بعناية، بجودة عالية وتفاصيل استثنائية لتجعل من كل زاوية في منزلك قصة تُروى.
          </p>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 dark:lg:gap-0">
            {features.map(({ icon: Icon, title, desc }) => (
              <li
                key={title}
                className="flex flex-col items-center gap-2 rounded-xl bg-card/70 px-2 py-4 text-center dark:bg-transparent dark:lg:rounded-none dark:lg:border-s dark:lg:border-border dark:lg:first:border-s-0"
              >
                <Icon className="h-7 w-7 text-highlight" strokeWidth={1.5} aria-hidden />
                <span className="text-sm font-bold text-foreground">{title}</span>
                <span className="text-xs leading-5 text-muted-foreground">{desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
