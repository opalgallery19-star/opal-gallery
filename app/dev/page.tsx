'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import {
  getSiteSettings,
  updateSiteSettings,
  hexToHslString,
  hslStringToHex,
  type SiteSettings,
  type SiteColors,
} from '@/lib/site-settings'

const COLOR_GROUPS: { title: string; fields: { key: keyof SiteColors; label: string }[] }[] = [
  {
    title: 'الألوان الأساسية للموقع',
    fields: [
      { key: 'background', label: 'خلفية الموقع' },
      { key: 'foreground', label: 'لون النصوص' },
      { key: 'primary', label: 'اللون الأساسي (الأزرار والروابط)' },
      { key: 'primary-foreground', label: 'لون النص فوق الأساسي' },
      { key: 'secondary', label: 'اللون الثانوي' },
      { key: 'secondary-foreground', label: 'لون النص فوق الثانوي' },
      { key: 'accent', label: 'لون التمييز (Accent)' },
      { key: 'accent-foreground', label: 'لون النص فوق التمييز' },
      { key: 'muted', label: 'لون خافت (خلفيات ثانوية)' },
      { key: 'muted-foreground', label: 'لون نص خافت' },
      { key: 'card', label: 'خلفية الكروت' },
      { key: 'card-foreground', label: 'لون نص الكروت' },
      { key: 'border', label: 'لون الحدود' },
    ],
  },
  {
    title: 'لوحة الألوان الأصلية (ذهبي / كريمي / فحمي)',
    fields: [
      { key: 'gold', label: 'ذهبي' },
      { key: 'gold-light', label: 'ذهبي فاتح' },
      { key: 'gold-dark', label: 'ذهبي غامق' },
      { key: 'cream', label: 'كريمي' },
      { key: 'cream-dark', label: 'كريمي غامق' },
      { key: 'charcoal', label: 'فحمي' },
      { key: 'charcoal-light', label: 'فحمي فاتح' },
    ],
  },
  {
    title: 'الشريط الجانبي (لوحة تحكم الأدمن)',
    fields: [
      { key: 'sidebar', label: 'خلفية الشريط الجانبي' },
      { key: 'sidebar-foreground', label: 'لون نص الشريط الجانبي' },
    ],
  },
]

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hslValue: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{value}</p>
      </div>
      <input
        type="color"
        value={hslStringToHex(value)}
        onChange={(e) => onChange(hexToHslString(e.target.value))}
        className="h-9 w-14 rounded cursor-pointer border"
      />
    </div>
  )
}

export default function DevSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [saving, setSaving] = useState(false)

  // ✅ إرسال إشعار يدوي (عرض عام، خصم، إلخ) لكل المشتركين
  const [notifTitle, setNotifTitle] = useState('')
  const [notifBody, setNotifBody] = useState('')
  const [notifUrl, setNotifUrl] = useState('/')
  const [sendingNotif, setSendingNotif] = useState(false)

  useEffect(() => {
    getSiteSettings().then(setSettings)
  }, [])

  const handleSendNotification = async () => {
    if (!notifTitle || !notifBody) {
      toast.error('اكتب عنوان ونص للإشعار')
      return
    }
    setSendingNotif(true)
    try {
      const { data: sessionData } = await supabase.auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) {
        toast.error('لازم تسجل الدخول عشان تبعت إشعار')
        setSendingNotif(false)
        return
      }
      const res = await fetch('/api/push/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ title: notifTitle, body: notifBody, url: notifUrl || '/' }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error('فشل الإرسال: ' + (json.error || ''))
      } else {
        toast.success(`تم الإرسال لـ ${json.sent} من أصل ${json.total ?? json.sent} مشترك`)
        setNotifTitle('')
        setNotifBody('')
        setNotifUrl('/')
      }
    } catch (err: any) {
      toast.error('حصل خطأ غير متوقع: ' + err?.message)
    } finally {
      setSendingNotif(false)
    }
  }

  const handleSave = async () => {
    if (!settings) return
    setSaving(true)
    const { error } = await updateSiteSettings(settings)
    setSaving(false)
    if (error) {
      toast.error('حصل خطأ أثناء الحفظ: ' + error)
    } else {
      toast.success('تم الحفظ بنجاح. حدّث الصفحة (Refresh) عشان تشوف التغييرات على الموقع')
    }
  }

  if (!settings) {
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const setColor = (key: keyof SiteColors, value: string) => {
    setSettings({ ...settings, colors: { ...settings.colors, [key]: value } })
  }

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">صفحة المطور</h1>
          <p className="text-sm text-muted-foreground">
            تحكم كامل في هوية الموقع وألوانه وبياناته — التغييرات هنا تنعكس على الموقع كله
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? 'جارِ الحفظ...' : 'حفظ التغييرات'}
        </Button>
      </div>

      <Tabs defaultValue="identity" dir="rtl">
        <TabsList>
          <TabsTrigger value="identity">الهوية</TabsTrigger>
          <TabsTrigger value="colors">الألوان</TabsTrigger>
          <TabsTrigger value="contact">التواصل والحسابات</TabsTrigger>
          <TabsTrigger value="notifications">الإشعارات</TabsTrigger>
        </TabsList>

        <TabsContent value="identity" className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>اسم الموقع (البراند)</Label>
            <Input
              value={settings.siteName}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>عنوان الصفحة (يظهر في تبويب المتصفح ونتائج البحث)</Label>
            <Input
              value={settings.siteTitle}
              onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>وصف الموقع (SEO)</Label>
            <Textarea
              value={settings.siteDescription}
              onChange={(e) => setSettings({ ...settings, siteDescription: e.target.value })}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>رابط الشعار (Logo)</Label>
            <Input
              value={settings.logoUrl}
              onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
              placeholder="/logo.png أو رابط خارجي"
            />
          </div>
          <div className="space-y-2">
            <Label>نص الفوتر (وصف قصير تحت الشعار)</Label>
            <Textarea
              value={settings.footerText}
              onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
              rows={2}
            />
          </div>
        </TabsContent>

        <TabsContent value="colors" className="space-y-6 pt-4">
          {COLOR_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <h3 className="font-bold text-sm text-primary mb-1">{group.title}</h3>
              <div className="rounded-lg border px-3">
                {group.fields.map((field) => (
                  <ColorField
                    key={field.key}
                    label={field.label}
                    value={settings.colors[field.key]}
                    onChange={(v) => setColor(field.key, v)}
                  />
                ))}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="contact" className="space-y-6 pt-4">
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-primary">بيانات التواصل</h3>
            <div className="space-y-2">
              <Label>الإيميل</Label>
              <Input
                value={settings.contact.email}
                onChange={(e) =>
                  setSettings({ ...settings, contact: { ...settings.contact, email: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input
                value={settings.contact.phone}
                onChange={(e) =>
                  setSettings({ ...settings, contact: { ...settings.contact, phone: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>واتساب</Label>
              <Input
                value={settings.contact.whatsapp}
                onChange={(e) =>
                  setSettings({ ...settings, contact: { ...settings.contact, whatsapp: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>العنوان</Label>
              <Input
                value={settings.contact.address}
                onChange={(e) =>
                  setSettings({ ...settings, contact: { ...settings.contact, address: e.target.value } })
                }
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-sm text-primary">حسابات السوشيال ميديا</h3>
            <div className="space-y-2">
              <Label>فيسبوك</Label>
              <Input
                value={settings.social.facebook}
                onChange={(e) =>
                  setSettings({ ...settings, social: { ...settings.social, facebook: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>إنستجرام</Label>
              <Input
                value={settings.social.instagram}
                onChange={(e) =>
                  setSettings({ ...settings, social: { ...settings.social, instagram: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>تويتر / X</Label>
              <Input
                value={settings.social.twitter}
                onChange={(e) =>
                  setSettings({ ...settings, social: { ...settings.social, twitter: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>تيك توك</Label>
              <Input
                value={settings.social.tiktok}
                onChange={(e) =>
                  setSettings({ ...settings, social: { ...settings.social, tiktok: e.target.value } })
                }
              />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="notifications" className="space-y-4 pt-4">
          <div className="rounded-lg border p-4 bg-muted/30">
            <p className="text-sm text-muted-foreground">
              إشعار "لوحة جديدة" بيتبعت تلقائي لما تضيف منتج من صفحة الأدمن. استخدم النموذج ده
              لإرسال إشعار يدوي لأي حاجة تانية — عرض، خصم، مناسبة، إلخ — لكل المشتركين في الإشعارات.
            </p>
          </div>
          <div className="space-y-2">
            <Label>عنوان الإشعار</Label>
            <Input
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              placeholder="مثلاً: خصم 20% لفترة محدودة 🎉"
            />
          </div>
          <div className="space-y-2">
            <Label>نص الإشعار</Label>
            <Textarea
              value={notifBody}
              onChange={(e) => setNotifBody(e.target.value)}
              rows={2}
              placeholder="مثلاً: خصم على كل اللوحات لغاية آخر الأسبوع"
            />
          </div>
          <div className="space-y-2">
            <Label>الرابط اللي هيتفتح لو دوس على الإشعار</Label>
            <Input
              value={notifUrl}
              onChange={(e) => setNotifUrl(e.target.value)}
              placeholder="/shop أو /shop/123"
            />
          </div>
          <Button onClick={handleSendNotification} disabled={sendingNotif}>
            {sendingNotif ? 'جارِ الإرسال...' : 'إرسال الإشعار لكل المشتركين'}
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  )
}
