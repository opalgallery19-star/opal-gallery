import type { Metadata, Viewport } from 'next'
import { Tajawal, Amiri } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'
import { AuthSync } from '@/components/auth-sync'
import { PageTracker } from '@/components/page-tracker'
import { InstallPrompt } from '@/components/install-prompt'
import { OpenInBrowserPrompt } from '@/components/open-in-browser-prompt'
import { NotificationPermissionPrompt } from '@/components/notification-permission-prompt'
import { SiteSettingsProvider } from '@/components/site-settings-provider'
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
  themeColor: '#C9A227',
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
  // بنحقن الألوان كـ <style> جوه <head> عشان تغلب القيم الافتراضية
  // الموجودة في globals.css، من غير ما نلمس ملف الـ CSS نفسه، وقبل
  // ما أي حاجة تترسم (يمنع أي "فلاش" بلون قديم)
  const cssVars = colorsToCssVarString(settings.colors)

  return (
    <html
      lang="ar"
      dir="rtl"
      translate="no"
      className={`${tajawal.variable} ${amiri.variable} bg-background notranslate`}
    >
      <head>
        <meta name="google" content="notranslate" />
        <style dangerouslySetInnerHTML={{ __html: `:root { ${cssVars} }` }} />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <SiteSettingsProvider settings={settings}>
          <AuthSync />
          <PageTracker />
          {children}
          <InstallPrompt />
          <OpenInBrowserPrompt />
          <NotificationPermissionPrompt />
        </SiteSettingsProvider>
        <Toaster 
          position="top-center"
          toastOptions={{
            style: {
              background: 'hsl(var(--card))',
              color: 'hsl(var(--card-foreground))',
              border: '1px solid hsl(var(--border))',
            },
          }}
          dir="rtl"
        />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
