'use client'

import Link from 'next/link'
import { Instagram, Twitter, Facebook } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import Image from 'next/image'
import { useSiteSettings } from '@/components/site-settings-provider'

export function Footer() {
  const settings = useSiteSettings()

  return (
    <footer className="border-t border-primary/10 bg-charcoal text-cream">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <Image src={settings.logoUrl} alt={settings.siteName} width={48} height={48} />
              <span className="text-xl font-bold font-serif">{settings.siteName}</span>
            </Link>
            <p className="text-cream/70 text-sm leading-relaxed">{settings.footerText}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold mb-4 text-primary">روابط سريعة</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/shop" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  المتجر
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  من نحن
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  المفضلة
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-bold mb-4 text-primary">خدمة العملاء</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/track-order" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  تتبع طلبك
                </Link>
              </li>
              <li>
                <Link href="/return-policy" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  سياسة الاسترجاع والاستبدال
                </Link>
              </li>
              <li>
                <Link href="/contact-us" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  تواصل معنا
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-bold mb-4 text-primary">قانوني</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/privacy-policy" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  الشروط والأحكام
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold mb-4 text-primary">تواصل معنا</h3>
            <ul className="space-y-2 text-cream/70 text-sm">
              <li>{settings.contact.email}</li>
              <li>{settings.contact.phone}</li>
              <li>{settings.contact.address}</li>
            </ul>
            <div className="flex gap-4 mt-3">
              {settings.social.facebook && (
                <a
                  href={settings.social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  <Facebook className="h-5 w-5" />
                </a>
              )}
              {settings.social.instagram && (
                <a
                  href={settings.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  <Instagram className="h-5 w-5" />
                </a>
              )}
              {settings.social.twitter && (
                <a
                  href={settings.social.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  <Twitter className="h-5 w-5" />
                </a>
              )}
            </div>
          </div>
        </div>

        <Separator className="my-8 bg-cream/10" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-cream/50">
          <p>© {new Date().getFullYear()} {settings.siteName}. جميع الحقوق محفوظة.</p>
          <p>صُنع بحب في مصر</p>
        </div>
      </div>
    </footer>
  )
}
