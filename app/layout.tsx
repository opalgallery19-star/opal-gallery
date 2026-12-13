import type { Metadata, Viewport } from 'next'
import {
  Tajawal,
  Amiri,
  Cairo,
  Almarai,
  El_Messiri,
  Reem_Kufi,
  Lalezar,
  Aref_Ruqaa,
} from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'
import { AuthSync } from '@/components/auth-sync'
import { PageTracker } from '@/components/page-tracker'
import { InstallPrompt } from '@/components/install-prompt'
import { OpenInBrowserPrompt } from '@/components/open-in-browser-prompt'
import { NotificationPermissionPrompt } from '@/components/notification-permission-prompt'
import { SiteSettingsProvider } from '@/components/site-settings-provider'
import { PreviewModeNotice } from '@/components/preview-mode-notice'
import { getSiteSettings, colorsToCssVarString } from '@/lib/site-settings'

const tajawal = Tajawal({ 
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
})
const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
})
// خطوط إضافية بيختار منها الأدمن لنصوص البانر (/admin/banners).
// preload: false → المتصفح مش بيحمّل الخط غير لو البانر فعلاً استخدمه.
// (next/font بيطلب إن القيم تتكتب حرفيًا هنا، عشان كده مفيش متغير مشترك)
const cairo = Cairo({
  subsets: ['arabic'],
  weight: ['400', '500', '700', '800', '900'],
  variable: '--font-cairo',
  display: 'swap',
  preload: false,
})
const almarai = Almarai({
  subsets: ['arabic'],
  weight: ['400', '700', '800'],
  variable: '--font-almarai',
  display: 'swap',
  preload: false,
})
const elMessiri = El_Messiri({
  subsets: ['arabic'],
  weight: ['400', '500', '700'],
  variable: '--font-elmessiri',
  display: 'swap',
  preload: false,
})
const reemKufi = Reem_Kufi({
  subsets: ['arabic'],
  weight: ['400', '500', '700'],
  variable: '--font-reemkufi',
  display: 'swap',
  preload: false,
})
const lalezar = Lalezar({
  subsets: ['arabic'],
  weight: '400',
  variable: '--font-lalezar',
  display: 'swap',
  preload: false,
})
const arefRuqaa = Aref_Ruqaa({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-arefruqaa',
  display: 'swap',
  preload: false,
})

// العنوان والوصف بقوا ديناميك: بيتقروا من إعدادات الموقع (site_settings)
// اللي المطور بيعدلها من صفحة /dev، بدل ما يكونوا ثابتين هنا
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()

  return {
    title: settings.siteTitle,
    description: settings.siteDescription,
    keywords: ['لوحات فنية', 'فن', 'ديكور', 'لوحات راقية', 'opal gallery', 'paintings', 'art'],
    authors: [{ name: settings.siteName }],
    generator: 'Next.js',
    manifest: '/manifest.json',
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/app-icon.png', type: 'image/png' },
      ],
      apple: '/icon-192.png',
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: settings.siteName,
    },
    other: {
      google: 'notranslate',
    },
  }
}
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'hsl(40 35% 91%)' },
    { media: '(prefers-color-scheme: dark)', color: 'hsl(220 25% 5%)' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const settings = await getSiteSettings()
  // بنحقن ألوان إعدادات الموقع كـ <style> جوه <head> قبل أي رسم (يمنع الفلاش).
  // مهم: الألوان دي بتطبَّق على الوضع الفاتح فقط (:root:not(.dark))،
  // عشان رموز .dark في globals.css تفضل هي الأقوى في الوضع الداكن.
  const cssVars = colorsToCssVarString(settings.colors)

  return (
    <html
      lang="ar"
      dir="rtl"
      translate="no"
      className={`${tajawal.variable} ${amiri.variable} ${cairo.variable} ${almarai.variable} ${elMessiri.variable} ${reemKufi.variable} ${lalezar.variable} ${arefRuqaa.variable} bg-background notranslate`}
      suppressHydrationWarning
    >
      <head>
        <meta name="google" content="notranslate" />
        <style dangerouslySetInnerHTML={{ __html: `:root:not(.dark) { ${cssVars} }` }} />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SiteSettingsProvider settings={settings}>
            <PreviewModeNotice />
            <AuthSync />
            <PageTracker />
            {children}
            <InstallPrompt />
            <OpenInBrowserPrompt />
            <NotificationPermissionPrompt />
          </SiteSettingsProvider>
          <Toaster position="top-center" dir="rtl" />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
