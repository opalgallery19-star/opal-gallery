import type { Metadata, Viewport } from 'next'
import { Tajawal, Amiri } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'
import { AuthSync } from '@/components/auth-sync'
import { PageTracker } from '@/components/page-tracker'
import { InstallPrompt } from '@/components/install-prompt'
import { OpenInBrowserPrompt } from '@/components/open-in-browser-prompt'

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
export const metadata: Metadata = {
  title: 'opal gallery | لوحات فنية راقية',
  description: 'اكتشف مجموعتنا الفريدة من اللوحات الفنية الراقية. لوحات مرسومة بحب، تروي قصصاً على الجدران.',
  keywords: ['لوحات فنية', 'فن', 'ديكور', 'لوحات راقية', 'opal gallery', 'paintings', 'art'],
  authors: [{ name: 'opal gallery' }],
  generator: 'Next.js',
  manifest: '/manifest.json',
  icons: {
  icon: '/app-icon.png',
  apple: '/icon-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'opal gallery',
  },
  other: {
    google: 'notranslate',
  },
}
export const viewport: Viewport = {
  themeColor: '#C9A227',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      translate="no"
      className={`${tajawal.variable} ${amiri.variable} bg-background notranslate`}
    >
      <head>
        <meta name="google" content="notranslate" />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <AuthSync />
        <PageTracker />
        {children}
        <InstallPrompt />
        <OpenInBrowserPrompt />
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
