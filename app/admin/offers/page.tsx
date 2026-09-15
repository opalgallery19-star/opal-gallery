'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, Percent, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'

type OfferProduct = {
  id: string
  title_ar: string
  image: string
  price: number
  old_price: number | null
  discount_percentage: number | null
  is_offer: boolean
  show_in_banner: boolean
  banner_order: number | null
  offer_ends_at: string | null
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<OfferProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<string | null>(null)

  const fetchOffers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('products')
      .select('id, title_ar, image, price, old_price, discount_percentage, is_offer, show_in_banner, banner_order, offer_ends_at')
      .eq('is_offer', true)
      .order('created_at', { ascending: false })

    if (error) {
      toast.error('فشل تحميل العروض: ' + error.message)
      setLoading(false)
      return
    }
    setOffers(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchOffers()
  }, [])

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const toggleBanner = async (offer: OfferProduct, checked: boolean) => {
    setSavingId(offer.id)
    const { error } = await supabase
      .from('products')
      .update({ show_in_banner: checked })
      .eq('id', offer.id)

    if (error) {
      toast.error('فشل الحفظ: ' + error.message)
      setSavingId(null)
      return
    }
    setOffers(prev => prev.map(o => o.id === offer.id ? { ...o, show_in_banner: checked } : o))
    toast.success(checked ? 'تمت إضافته للبانر الرئيسي' : 'تمت إزالته من البانر الرئيسي')
    setSavingId(null)
  }

  const updateOrder = async (offer: OfferProduct, value: string) => {
    const order = value === '' ? null : parseInt(value)
    setOffers(prev => prev.map(o => o.id === offer.id ? { ...o, banner_order: order } : o))
  }

  const saveOrder = async (offer: OfferProduct) => {
    setSavingId(offer.id)
    const { error } = await supabase
      .from('products')
      .update({ banner_order: offer.banner_order })
      .eq('id', offer.id)
    if (error) toast.error('فشل حفظ الترتيب: ' + error.message)
    setSavingId(null)
  }

  const bannerCount = offers.filter(o => o.show_in_banner).length

  // ✅ تحويل الـ timestamp من الداتابيز لصيغة يقبلها input[type=datetime-local]
  const toDatetimeLocalValue = (iso: string | null) => {
    if (!iso) return ''
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const updateEndsAt = async (offer: OfferProduct, value: string) => {
    const iso = value ? new Date(value).toISOString() : null
    setOffers(prev => prev.map(o => o.id === offer.id ? { ...o, offer_ends_at: iso } : o))

    setSavingId(offer.id)
    const { error } = await supabase
      .from('products')
      .update({ offer_ends_at: iso })
      .eq('id', offer.id)

    if (error) toast.error('فشل حفظ وقت انتهاء العرض: ' + error.message)
    else toast.success(iso ? 'تم تحديد وقت انتهاء العرض' : 'تم إلغاء العداد التنازلي لهذا العرض')
    setSavingId(null)
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Percent className="h-6 w-6 text-primary" />
          عروض وبانر الصفحة الرئيسية
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          هنا بتظهر كل المنتجات اللي اتحددت إنها &quot;عرض&quot; من صفحة إدارة المنتجات. اختار أي عرض عاوزه يظهر
          في البانر المتحرك بالصفحة الرئيسية، وحدد ترتيب ظهوره (الرقم الأصغر يظهر أول).
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">البانر الحالي</CardTitle>
          <CardDescription>
            {bannerCount > 0
              ? `فيه ${bannerCount} عرض ظاهر دلوقتي في البانر المتحرك بالصفحة الرئيسية.`
              : 'مفيش أي عرض متفعّل للبانر حالياً — البانر مش هيظهر في الصفحة الرئيسية.'}
          </CardDescription>
        </CardHeader>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" /> جاري التحميل...
        </div>
      ) : offers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground space-y-3">
            <p>لا توجد أي منتجات متعلّمة كـ &quot;عرض&quot; حالياً.</p>
            <p className="text-sm">
              روح لـ{' '}
              <Link href="/admin/products" className="text-primary underline">
                إدارة المنتجات
              </Link>{' '}
              وفعّل خيار &quot;المنتج ده جزء من عرض&quot; عند إضافة أو تعديل أي منتج.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {offers.map(offer => (
            <Card key={offer.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative w-16 h-16 rounded overflow-hidden flex-shrink-0 border">
                  <Image src={offer.image} alt={offer.title_ar} fill className="object-cover" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{offer.title_ar}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {offer.old_price && (
                      <span className="text-xs text-muted-foreground line-through">{formatPrice(offer.old_price)}</span>
                    )}
                    <span className="text-sm font-semibold">{formatPrice(offer.price)}</span>
                    {offer.discount_percentage != null && (
                      <Badge style={{ background: '#dc2626', color: '#fff' }}>خصم {offer.discount_percentage}%</Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground whitespace-nowrap">الترتيب</label>
                  <Input
                    type="number"
                    className="w-20"
                    value={offer.banner_order ?? ''}
                    onChange={(e) => updateOrder(offer, e.target.value)}
                    onBlur={() => saveOrder(offer)}
                    placeholder="—"
                    disabled={!offer.show_in_banner}
                    dir="ltr"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={offer.show_in_banner}
                    disabled={savingId === offer.id}
                    onCheckedChange={(checked) => toggleBanner(offer, checked)}
                  />
                  <span className="text-sm whitespace-nowrap">ظهور في البانر</span>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground whitespace-nowrap">ينتهي في</label>
                  <Input
                    type="datetime-local"
                    className="w-[190px]"
                    value={toDatetimeLocalValue(offer.offer_ends_at)}
                    onChange={(e) => updateEndsAt(offer, e.target.value)}
                    disabled={savingId === offer.id}
                    dir="ltr"
                  />
                </div>

                <Link href={`/shop/${offer.id}`} target="_blank">
                  <Button variant="outline" size="icon">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
