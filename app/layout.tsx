import type { Metadata, Viewport } from 'next'
import { Tajawal, Amiri } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'
import { AuthSync } from '@/components/auth-sync'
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
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
  // ✅ منع جوجل ترانسليت من ترجمة الصفحة تلقائياً (بيعمل تعارض مع الـ DOM بتاع React)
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
    // ✅ class="notranslate" + translate="no" بيمنعوا كروم/جوجل ترانسليت من تعديل الـ DOM
    // وده اللي كان بيسبب مشكلة ظهور الصفحة متقسمة (نص قديم + فورم التعديل) على الموبايل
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
        {/* ✅ مزامنة تسجيل الدخول مع Supabase (Google + Email) */}
        <AuthSync />
        {children}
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
