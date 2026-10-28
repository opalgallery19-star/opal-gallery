'use client'

import useSWR from 'swr'
import { supabase } from '@/lib/supabase'
import {
  CATEGORY_ROW_PREFIX,
  CARD_SIZE_ROW_ID,
  buildCardStyle,
  normalizeCardSettings,
  normalizeSizeSettings,
  type CardSizeSettings,
  resolveCardSettings,
  type CardKind,
  type CardSettings,
  type ResolvedCardSettings,
} from '@/lib/card-settings'

type AllSettings = {
  kinds: Partial<Record<CardKind, CardSettings>>
  /** تخصيص كل قسم لوحده (صفوف id = 'category:<القسم>') */
  categories: Record<string, CardSettings>
  /** حجم الكروت الموحد لكل جهاز (صف id = 'size') */
  size: CardSizeSettings
}

const EMPTY: AllSettings = { kinds: {}, categories: {}, size: {} }

async function fetchAll(): Promise<AllSettings> {
  try {
    const { data, error } = await supabase.from('card_settings').select('id, settings')
    if (error || !data) return EMPTY // الجدول لسه ما اتعملش → الشكل الافتراضي
    const out: AllSettings = { kinds: {}, categories: {}, size: {} }
    for (const row of data as { id: string; settings: unknown }[]) {
      if (row.id === CARD_SIZE_ROW_ID) {
        out.size = normalizeSizeSettings(row.settings)
      } else if (row.id.startsWith(CATEGORY_ROW_PREFIX)) {
        out.categories[row.id.slice(CATEGORY_ROW_PREFIX.length)] = normalizeCardSettings(row.settings)
      } else if (row.id === 'home' || row.id === 'shop' || row.id === 'category') {
        out.kinds[row.id] = normalizeCardSettings(row.settings)
      }
    }
    return out
  } catch {
    return EMPTY
  }
}

function useAllCardSettings(): AllSettings {
  const { data } = useSWR('card_settings', fetchAll, { revalidateOnFocus: false, dedupingInterval: 60_000 })
  return data ?? EMPTY
}

/** إعدادات الكل لنوع كارت (من الداتابيز، متخزنة في الذاكرة طول الجلسة) */
export function useGlobalCardSettings(kind: CardKind): CardSettings | undefined {
  return useAllCardSettings().kinds[kind]
}

/** حجم الكروت الموحد (عرض + ارتفاع) لكل جهاز */
export function useCardSize(): CardSizeSettings {
  return useAllCardSettings().size
}

/** تخصيص قسم بعينه (لو الأدمن عدّله من /admin/cards ← كل قسم لوحده) */
export function useCategoryOverride(categoryId: string): CardSettings | undefined {
  return useAllCardSettings().categories[categoryId]
}

/**
 * الإعدادات النهائية للكارت: الافتراضي ← إعدادات الكل ← تخصيص اللوحة/القسم.
 * `forced` بيتستخدم في معاينة الأدمن (إعدادات جاهزة من غير ما نقرا من الداتابيز).
 */
export function useCardSettings(
  kind: CardKind,
  productOverride?: CardSettings | null,
  forced?: ResolvedCardSettings,
): ResolvedCardSettings {
  const global = useGlobalCardSettings(kind)
  return forced ?? resolveCardSettings(kind, global, productOverride)
}

/** زي useCardSettings بس بيرجّع كمان متغيرات CSS الخاصة بكل جهاز (ديسكتوب/تابلت/موبايل) */
export function useCardStyle(kind: CardKind, productOverride?: CardSettings | null, forced?: ResolvedCardSettings) {
  const global = useGlobalCardSettings(kind)
  const size = useCardSize()
  return buildCardStyle(kind, forced, size, global, productOverride)
}
