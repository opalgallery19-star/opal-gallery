import Image from 'next/image'
import { cn } from '@/lib/utils'

type RoomSceneProps = {
  /** صورة اللوحة اللي هتتعلق في الإطار */
  image?: string | null
  alt: string
  /** عرض اللوحة داخل المشهد */
  paintingClassName?: string
  className?: string
  sizes?: string
  priority?: boolean
}

/**
 * مشهد غرفة بالـ CSS فقط: حائط بتدرج حسب الثيم + وهج مصباح + لوحة في إطار.
 * بيستخدم كـ fallback لما صور الغرف (public/home/*.jpg) مش موجودة.
 */
export function RoomScene({ image, alt, paintingClassName, className, sizes, priority }: RoomSceneProps) {
  return (
    <div className={cn('home-wall relative isolate overflow-hidden', className)}>
      {/* مصباح الإضاءة فوق اللوحة */}
      <div
        aria-hidden
        className="absolute left-1/2 top-[6%] h-1.5 w-1/3 -translate-x-1/2 rounded-full bg-lamp shadow-[0_0_40px_14px] shadow-lamp/50"
      />
      {/* رف */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[8%] bg-frame/80" />

      {image && (
        <div className="absolute inset-0 flex items-center justify-center p-[8%] pb-[12%]">
          <div className={cn('painting-frame relative aspect-[4/5] h-full max-h-full bg-card', paintingClassName)}>
            <Image
              src={image}
              alt={alt}
              fill
              priority={priority}
              sizes={sizes ?? '(max-width: 1024px) 80vw, 40vw'}
              className="object-cover"
            />
          </div>
        </div>
      )}
    </div>
  )
}
