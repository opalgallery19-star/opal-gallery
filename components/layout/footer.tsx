'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Instagram, Facebook } from 'lucide-react'
import { useSiteSettings } from '@/components/site-settings-provider'

// lucide لا يحتوي أيقونتي X و TikTok، فنرسمهما بـ SVG بسيط يرث لون النص (currentColor)
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M19.6 6.8a4.8 4.8 0 0 1-3.8-4.3h-3.4v13.3a2.9 2.9 0 1 1-2-2.8V9.5a6.3 6.3 0 1 0 5.4 6.3V9.2a8.1 8.1 0 0 0 4.7 1.5V7.3a4.8 4.8 0 0 1-.9-.5z" />
    </svg>
  )
}

const mainLinks = [
  { href: '/', label: 'الرئيسية' },
  { href: '/shop', label: 'اللوحات' },
  { href: '/about', label: 'من نحن' },
  { href: '/contact-us', label: 'تواصل معنا' },
  { href: '/track-order', label: 'تتبع طلبك' },
]

const legalLinks = [
  { href: '/privacy-policy', label: 'سياسة الخصوصية' },
  { href: '/terms', label: 'الشروط والأحكام' },
  { href: '/return-policy', label: 'سياسة الاسترجاع والاستبدال' },
]

const socialClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function Footer() {
  const settings = useSiteSettings()
  const { social } = settings

  const socials = [
    { url: social.instagram, label: 'إنستغرام', Icon: Instagram },
    { url: social.facebook, label: 'فيسبوك', Icon: Facebook },
    { url: social.twitter, label: 'إكس (تويتر)', Icon: XIcon },
    { url: social.tiktok, label: 'تيك توك', Icon: TikTokIcon },
  ].filter((s) => !!s.url)

  return (
    <footer className="border-t border-border bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* الصف الأول: السوشيال (يمين) — الروابط (وسط) — الشعار (يسار) */}
        <div className="flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
          <div className="flex items-center gap-1 lg:flex-1" aria-label="حساباتنا على وسائل التواصل">
            {socials.map(({ url, label, Icon }) => (
              <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className={socialClass}>
                <Icon className="h-[18px] w-[18px]" />
              </a>
            ))}
          </div>

          <nav aria-label="روابط التذييل" className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2">
            {mainLinks.map((l, i) => (
              <span key={l.href} className="flex items-center">
                {i > 0 && <span aria-hidden className="mx-3 h-3 w-px bg-border" />}
                <Link
                  href={l.href}
                  className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {l.label}
                </Link>
              </span>
            ))}
          </nav>

          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-1 lg:justify-end"
          >
            <Image src={settings.logoUrl} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <span className="text-lg font-extrabold">{settings.siteName}</span>
          </Link>
        </div>

        <div className="my-6 h-px bg-border" />

        {/* الصف الثاني: الشعار الكتابي + حقوق النشر */}
        <div className="flex flex-col items-center gap-3 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>الفن .. أكثر من مجرد لوحة</p>
          <p>© {new Date().getFullYear()} {settings.siteName}. جميع الحقوق محفوظة.</p>
        </div>

        {/* الروابط القانونية */}
        <nav aria-label="الروابط القانونية" className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
          {legalLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-sm text-muted-foreground/90 transition-colors hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
