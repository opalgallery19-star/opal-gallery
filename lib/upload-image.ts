// رفع صورة من صفحات الأدمن إلى bucket المنتجات (نفس اللي بتستخدمه البانرات)
import { supabase } from '@/lib/supabase'

const IMAGES_BUCKET = 'products'
const MAX_IMAGE_SIZE_MB = 8

// تصغير الصورة قبل الرفع (أقصى عرض) + تحويلها JPEG — لو فشل نرفع الأصل
async function resizeToJpeg(file: File, maxWidth: number): Promise<Blob> {
  try {
    const url = URL.createObjectURL(file)
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('decode'))
      i.src = url
    })
    URL.revokeObjectURL(url)
    const ratio = Math.min(1, maxWidth / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * ratio)
    canvas.height = Math.round(img.naturalHeight * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file
  }
}

export async function uploadAdminImage(file: File, folder: string, maxWidth = 1200): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('الملف ده مش صورة')
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) throw new Error(`حجم الصورة أكبر من ${MAX_IMAGE_SIZE_MB} ميجا`)
  const blob = await resizeToJpeg(file, maxWidth)
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage
    .from(IMAGES_BUCKET)
    .upload(path, blob, { cacheControl: '3600', upsert: false, contentType: 'image/jpeg' })
  if (error) throw new Error(error.message)
  return supabase.storage.from(IMAGES_BUCKET).getPublicUrl(path).data.publicUrl
}
