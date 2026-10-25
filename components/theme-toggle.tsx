'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

type ThemeToggleProps = {
  className?: string
  /** يعرض النص بجانب الأيقونة (للقائمة الجانبية على الموبايل) */
  withLabel?: boolean
}

export function ThemeToggle({ className, withLabel = false }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  // قبل الـ mount نحجز نفس المساحة بدون أيقونة، عشان ميحصلش فلاش ولا تحرك في الـ layout
  if (!mounted) {
    return <span aria-hidden className={cn('inline-block h-10 w-10', withLabel && 'h-11 w-full', className)} />
  }

  const isDark = resolvedTheme === 'dark'
  const label = isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center gap-3 rounded-md text-foreground/85 transition-colors hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        withLabel ? 'h-11 w-full justify-start px-4 text-sm font-medium' : 'h-10 w-10',
        className,
      )}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      {withLabel && <span>{isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}</span>}
    </button>
  )
}
