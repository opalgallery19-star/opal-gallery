'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Pencil, Truck, Plus, Check, X } from 'lucide-react'
import { toast } from 'sonner'

type ShippingRate = {
  id: string
  governorate: string
  price: number
  is_active: boolean
}

export default function AdminShippingPage() {
  const [rates, setRates] = useState<ShippingRate[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPrice, setEditPrice] = useState('')

  // إضافة محافظة جديدة
  const [newGov, setNewGov] = useState('')
  const [newPrice, setNewPrice] = useState('')

  const fetchRates = async () => {
    const { data, error } = await supabase
      .from('shipping_rates')
      .select('*')
      .order('governorate')
    if (error) { toast.error('فشل تحميل أسعار الشحن'); return }
    setRates(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchRates() }, [])

  const handleEditSave = async (id: string) => {
    const price = parseFloat(editPrice)
    if (isNaN(price) || price < 0) { toast.error('سعر غير صحيح'); return }
    const { error } = await supabase
      .from('shipping_rates')
      .update({ price })
      .eq('id', id)
    if (error) { toast.error('فشل التحديث'); return }
    toast.success('تم تحديث السعر')
    setEditingId(null)
    fetchRates()
  }

  const handleToggleActive = async (rate: ShippingRate) => {
    const { error } = await supabase
      .from('shipping_rates')
      .update({ is_active: !rate.is_active })
      .eq('id', rate.id)
    if (error) { toast.error('فشل تغيير الحالة'); return }
    fetchRates()
  }

  const handleAddNew = async () => {
    if (!newGov.trim()) { toast.error('اسم المحافظة مطلوب'); return }
    const price = parseFloat(newPrice)
    if (isNaN(price) || price < 0) { toast.error('سعر غير صحيح'); return }
    const { error } = await supabase
      .from('shipping_rates')
      .insert([{ governorate: newGov.trim(), price, is_active: true }])
    if (error) {
      if (error.code === '23505') toast.error('هذه المحافظة موجودة بالفعل')
      else toast.error('فشل الإضافة: ' + error.message)
      return
    }
    toast.success('تمت إضافة المحافظة بنجاح!')
    setNewGov('')
    setNewPrice('')
    fetchRates()
  }

  const totalActive = rates.filter(r => r.is_active).length
  const avgPrice = rates.length > 0
    ? Math.round(rates.reduce((s, r) => s + r.price, 0) / rates.length)
    : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">إدارة أسعار الشحن</h1>
        <p className="text-muted-foreground">تحديد سعر الشحن لكل محافظة — بيتحسب تلقائياً في الشيكاوت</p>
      </div>

      {/* إحصائيات سريعة */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-primary/10 text-center">
          <CardContent className="pt-4 pb-4">
            <p className="text-2xl font-bold text-primary">{rates.length}</p>
            <p className="text-xs text-muted-foreground">إجمالي المحافظات</p>
          </CardContent>
        </Card>
        <Card className="border-primary/10 text-center">
          <CardContent className="pt-4 pb-4">
            <p className="text-2xl font-bold text-green-600">{totalActive}</p>
            <p className="text-xs text-muted-foreground">محافظات مفعّلة</p>
          </CardContent>
        </Card>
        <Card className="border-primary/10 text-center">
          <CardContent className="pt-4 pb-4">
            <p className="text-2xl font-bold">{avgPrice} ج.م</p>
            <p className="text-xs text-muted-foreground">متوسط سعر الشحن</p>
          </CardContent>
        </Card>
      </div>

      {/* جدول المحافظات */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" /> أسعار الشحن بالمحافظة
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري التحميل...</p>
          ) : (
            <div className="rounded-lg border overflow-x-auto">
              <table style={{ width: '100%', minWidth: 480, borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                    <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 13, color: '#374151', fontWeight: 600 }}>المحافظة</th>
                    <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 13, color: '#374151', fontWeight: 600 }}>سعر الشحن</th>
                    <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 13, color: '#374151', fontWeight: 600 }}>مفعّل</th>
                    <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 13, color: '#374151', fontWeight: 600 }}>تعديل</th>
                  </tr>
                </thead>
                <tbody>
                  {rates.map((rate, idx) => (
                    <tr
                      key={rate.id}
                      style={{
                        borderBottom: '1px solid #f3f4f6',
                        background: idx % 2 === 0 ? '#fff' : '#fafafa',
                        opacity: rate.is_active ? 1 : 0.5,
                      }}
                    >
                      <td style={{ padding: '10px 16px' }}>
                        <span style={{ fontSize: 14, fontWeight: 600 }}>{rate.governorate}</span>
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        {editingId === rate.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') handleEditSave(rate.id) }}
                              style={{ width: 100 }}
                              dir="ltr"
                              className="text-left h-8 text-sm"
                              autoFocus
                            />
                            <span style={{ fontSize: 12, color: '#6b7280' }}>ج.م</span>
                            <button
                              onClick={() => handleEditSave(rate.id)}
                              style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer' }}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: 5, padding: '3px 8px', cursor: 'pointer' }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            style={{
                              fontSize: 13, fontWeight: 700,
                              color: rate.price === 0 ? '#16a34a' : '#C9A84C',
                              borderColor: rate.price === 0 ? '#16a34a' : '#C9A84C',
                            }}
                          >
                            {rate.price === 0 ? 'مجاني' : `${rate.price.toLocaleString('ar-EG')} ج.م`}
                          </Badge>
                        )}
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <Switch
                          checked={rate.is_active}
                          onCheckedChange={() => handleToggleActive(rate)}
                        />
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingId(rate.id)
                            setEditPrice(rate.price.toString())
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* إضافة محافظة جديدة */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-primary" /> إضافة محافظة / منطقة جديدة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end sm:flex-wrap">
            <div className="w-full sm:flex-1 sm:min-w-[160px]">
              <Label style={{ fontSize: 12 }}>اسم المحافظة / المنطقة</Label>
              <Input
                value={newGov}
                onChange={(e) => setNewGov(e.target.value)}
                placeholder="مثال: دمياط الجديدة"
                className="mt-1"
              />
            </div>
            <div className="w-full sm:w-[140px]">
              <Label style={{ fontSize: 12 }}>سعر الشحن (ج.م)</Label>
              <Input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddNew() }}
                placeholder="80"
                dir="ltr"
                className="mt-1 text-left"
              />
            </div>
            <Button onClick={handleAddNew} disabled={!newGov.trim() || !newPrice} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 ml-1" /> إضافة
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
