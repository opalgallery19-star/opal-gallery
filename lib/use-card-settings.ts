'use client'

import useSWR from 'swr'
import { supabase } from '@/lib/supabase'
import {
  normalizeCardSettings,
  resolveCardSettings,
  type CardKind,
  type CardSettings,
  type ResolvedCardSettings,
} from '@/lib/card-settings'

type AllSettings = Partial<Record<CardKind, CardSettings>>

async function fetchAll(): Promise<AllSettings> {
  try {
    const { data, error } = await supabase.from('card_settings').select('id, settings')
    if (error || !data) return {} // الجدول لسه ما اتعملش → الشكل الافتراضي
    const out: AllSettings = {}
    for (const row of data as { id: CardKind; settings: unknown }[]) out[row.id] = normalizeCardSettings(row.settings)
    return out
  } catch {
    return {}
  }
}

/** إعدادات الكل لنوع كارت (من الداتابيز، متخزنة في الذاكرة طول الجلسة) */
export function useGlobalCardSettings(kind: CardKind): CardSettings | undefined {
  const { data } = useSWR('card_settings', fetchAll, { revalidateOnFocus: false, dedupingInterval: 60_000 })
  return data?.[kind]
}

/**
 * الإعدادات النهائية للكارت: الافتراضي ← إعدادات الكل ← تخصيص اللوحة.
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
