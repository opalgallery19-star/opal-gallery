'use client'

import { createContext, useContext } from 'react'
import type { SiteSettings } from '@/lib/site-settings'
import { DEFAULT_SITE_SETTINGS } from '@/lib/site-settings'

const SiteSettingsContext = createContext<SiteSettings>(DEFAULT_SITE_SETTINGS)

export function SiteSettingsProvider({
  settings,
  children,
}: {
  settings: SiteSettings
  children: React.ReactNode
}) {
  return (
    <SiteSettingsContext.Provider value={settings}>{children}</SiteSettingsContext.Provider>
  )
}

// أي مكون (هيدر، فوتر، إلخ) يقدر ينده الـ hook ده يجيب اسم الموقع،
// اللوجو، بيانات التواصل، وحسابات السوشيال ميديا الحالية
export function useSiteSettings(): SiteSettings {
  return useContext(SiteSettingsContext)
}
