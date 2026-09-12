'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/lib/store'
import { DEVELOPER_EMAIL } from '@/lib/dev-config'

// صفحة "مطور" منفصلة تماماً عن /admin: مش بتظهر لأي حد حتى لو كان أدمن،
// ومحمية بإيميل واحد ثابت بس (DEVELOPER_EMAIL). أي حد تاني بيشوف صفحة
// "غير موجودة" عادية زي أي رابط خطأ في الموقع، من غير ما نلمّح إنها
// صفحة محمية أصلاً.
export default function DevLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isHydrated } = useAuthStore()
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!isHydrated) return
    setChecked(true)
  }, [isHydrated])

  const isDeveloper = isAuthenticated && user?.email === DEVELOPER_EMAIL

  if (!checked) {
    return <div className="min-h-screen bg-background" />
  }

  if (!isDeveloper) {
    return <NotFound />
  }

  return <div className="min-h-screen bg-background">{children}</div>
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground px-4">
      <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
      <p className="text-lg text-muted-foreground">هذه الصفحة غير موجودة</p>
      <a href="/" className="text-primary hover:underline text-sm">
        العودة للصفحة الرئيسية
      </a>
    </div>
  )
}
