'use client'

import { useEffect, useRef, useState } from 'react'
import Image, { type ImageProps } from 'next/image'

/**
 * صورة اختيارية: لو الملف مش موجود في /public (404) بتختفي بدل ما تظهر أيقونة مكسورة،
 * فيظهر الـ fallback اللي تحتها (CSS). التبديل بين dark/light بيتم بكلاسات CSS من الأب.
 */
export function OptionalImage(props: ImageProps) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLImageElement>(null)

  // لو الصورة فشلت قبل ما React يربط onError (hydration)
  useEffect(() => {
    const img = ref.current
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [])

  if (failed) return null
  return <Image ref={ref} {...props} onError={() => setFailed(true)} />
}
