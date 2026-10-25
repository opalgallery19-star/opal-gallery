import type { Metadata, Viewport } from 'next'
import { Tajawal, Amiri } from 'next/font/google'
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'hsl(43 29% 96%)' },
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
      className={`${tajawal.variable} ${amiri.variable} bg-background notranslate`}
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
