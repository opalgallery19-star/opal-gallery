'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useAuthStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Palette, Upload, X, Phone, User, FileText, ImageIcon } from 'lucide-react'
import { toast } from 'sonner'

export default function CustomOrderPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [isMounted, setIsMounted] = useState(false)

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [description, setDescription] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // ✅ لازم يكون مسجل دخول عشان يطلب لوحة خاصة
  useEffect(() => {
    if (isMounted && !isAuthenticated) {
      router.push('/signin?redirect=/custom-order')
    }
  }, [isMounted, isAuthenticated, router])

  if (!isMounted || !isAuthenticated) return null

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('لازم ترفع صورة صالحة')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('حجم الصورة أكبر من المسموح (10MB)')
      return
    }

    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const removeImage = () => {
    setImageFile(null)
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!customerName.trim() || !customerPhone.trim() || !description.trim()) {
      toast.error('من فضلك اكمل كل الحقول المطلوبة')
      return
    }
    if (!imageFile) {
      toast.error('من فضلك ارفع صورة مرجعية أو إلهام للوحة')
      return
    }
    if (!user) return

    setIsSubmitting(true)

    try {
      // 1) رفع الصورة في Supabase Storage
      const fileExt = imageFile.name.split('.').pop()
      const filePath = `${user.id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('custom-orders')
        .upload(filePath, imageFile)

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('custom-orders')
        .getPublicUrl(filePath)

      // 2) تسجيل الطلب في الجدول
      const { error: insertError } = await supabase
        .from('custom_orders')
        .insert({
          user_id: user.id,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          description: description.trim(),
          reference_image_url: publicUrlData.publicUrl,
          status: 'pending',
        })

      if (insertError) throw insertError

      toast.success('تم إرسال طلبك بنجاح، هيتم التواصل معاك قريبًا 🎨')
      setCustomerName('')
      setCustomerPhone('')
      setDescription('')
      removeImage()
    } catch (error: any) {
      console.error('Failed to submit custom order:', error)
      toast.error('حصل خطأ أثناء إرسال الطلب: ' + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div dir="rtl" className="min-h-screen py-10 px-4" style={{ background: '#F7F4EC' }}>
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
            style={{ background: 'rgba(201,168,76,0.12)', border: '1.5px solid rgba(201,168,76,0.4)' }}
          >
            <Palette className="h-7 w-7" style={{ color: '#C9A84C' }} />
          </div>
          <h1 className="text-3xl font-bold font-serif" style={{ color: '#0D1F3C' }}>
            اطلب لوحتك الخاصة
          </h1>
          <p className="text-muted-foreground mt-2">
            عايز لوحة بتصميم خاص مختلف عن اللي في المتجر؟ ابعتلنا التفاصيل وصورة إلهام، وفنانينا هيتواصلوا معاك.
          </p>
        </div>

        <Card className="border-primary/10 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">تفاصيل الطلب</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <User className="h-4 w-4" /> الاسم بالكامل
                  </Label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="اسمك بالكامل"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Phone className="h-4 w-4" /> رقم التليفون
                  </Label>
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    dir="ltr"
                    className="text-left"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <FileText className="h-4 w-4" /> وصف اللوحة المطلوبة
                </Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اكتب تفاصيل اللوحة اللي عايزها: المقاس، الألوان، الفكرة، هتحطها فين..."
                  rows={5}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" /> صورة مرجعية / إلهام
                </Label>

                {imagePreview ? (
                  <div className="relative w-full h-56 rounded-lg overflow-hidden border">
                    <Image src={imagePreview} alt="معاينة الصورة" fill className="object-cover" />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute top-2 left-2 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-40 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                  >
                    <Upload className="h-6 w-6" />
                    <span className="text-sm">اضغط لرفع صورة</span>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full gap-2 h-12 text-base"
                style={{ background: '#C9A84C', color: '#1A1209', border: 'none' }}
              >
                <Palette className="h-4 w-4" />
                {isSubmitting ? 'جاري إرسال الطلب...' : 'إرسال الطلب'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
