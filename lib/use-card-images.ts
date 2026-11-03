'use client'

// ================================================================
// صور الكارت المتعددة (كاروسيل)
// بنجيب كل صور المنتج "بدون إطار" من جدول product_images ونعرضها في الكارت.
// الطلبات بتتجمّع في طلب واحد (batch) عشان صفحة فيها 20 كارت
// ما تعملش 20 طلب للداتابيز.
// ================================================================

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

const cache = new Map<string, string[]>()          // productId -> روابط الصور (بدون إطار)
const waiters = new Map<string, Array<(urls: string[]) => void>>()
let queue = new Set<string>()
let timer: ReturnType<typeof setTimeout> | null = null

async function flush() {
  const ids = Array.from(queue)
  queue = new Set()
  timer = null
  if (ids.length === 0) return

  let rows: any[] = []
  try {
    const { data } = await supabase
      .from('product_images')
      .select('product_id, url, frame_id, order')
      .in('product_id', ids)
      .order('order', { ascending: true })
    rows = data || []
  } catch {
    rows = []
  }

  const byProduct = new Map<string, string[]>()
  for (const r of rows) {
    // الصور "بدون إطار" بس هي اللي بتظهر في الكارت
    if (r.frame_id && r.frame_id !== 'none') continue
    const list = byProduct.get(r.product_id) || []
    if (r.url && !list.includes(r.url)) list.push(r.url)
    byProduct.set(r.product_id, list)
  }

  for (const id of ids) {
    const urls = byProduct.get(id) || []
    cache.set(id, urls)
    waiters.get(id)?.forEach(cb => cb(urls))
    waiters.delete(id)
  }
}

function request(id: string, cb: (urls: string[]) => void) {
  const hit = cache.get(id)
  if (hit) { cb(hit); return }
  const list = waiters.get(id) || []
  list.push(cb)
  waiters.set(id, list)
  queue.add(id)
  if (!timer) timer = setTimeout(flush, 30)
}

/**
 * بيرجّع قايمة صور الكارت: الصورة الرئيسية الأول، وبعدها باقي الصور اللي "بدون إطار".
 * لو مفيش غير صورة واحدة بيرجّعها لوحدها (من غير أسهم).
 */
export function useCardImages(productId: string, mainImage: string): string[] {
  const [extra, setExtra] = useState<string[]>(() => cache.get(productId) || [])

  useEffect(() => {
    let alive = true
    request(productId, urls => { if (alive) setExtra(urls) })
    return () => { alive = false }
  }, [productId])

  const all = [mainImage, ...extra].filter(Boolean)
  return Array.from(new Set(all))
}
