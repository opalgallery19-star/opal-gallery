import Link from 'next/link'
import { Palette, Instagram, Twitter ,Facebook } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import Image from 'next/image'

export function Footer() {
  return (
    <footer className="border-t border-primary/10 bg-charcoal text-cream">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
      <Link href="/" className="flex items-center gap-2">
   <Image
     src="/logo.png"
     alt="Opal Gallery"
     width={48}
     height={48}
     
   />
   <span className="text-xl font-bold font-serif">Opal Gallery</span>
 </Link>
            <p className="text-cream/70 text-sm leading-relaxed">
              لوحات مرسومة بحب، تروي قصصاً على الجدران. نقدم لكم أرقى اللوحات الفنية من أمهر الفنانين.
            </p>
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
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-bold mb-4 text-primary">خدمة العملاء</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/profile" className="text-cream/70 hover:text-primary text-sm transition-colors">
                  تتبع طلبك
                </Link>
              </li>
              <li>
                <span className="text-cream/70 text-sm">سياسة الإرجاع</span>
              </li>
              <li>
                <span className="text-cream/70 text-sm">الشحن والتوصيل</span>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold mb-4 text-primary">تواصل معنا</h3>
            <ul className="space-y-2 text-cream/70 text-sm">
              <li>zeyadekramy4@gmail.com</li>
              <li>01027482706</li>
              <li>مصر</li>
            </ul>
 <div className="flex gap-4">
  {/* رابط فيسبوك */}
  <a href="https://www.facebook.com/zeyad.ekramy.14?locale=ar_AR" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
    <Facebook className="h-5 w-5" />
  </a>

  {/* رابط إنستجرام */}
  <a href="https://www.instagram.com/YOUR_PAGE_LINK" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
    <Instagram className="h-5 w-5" />
  </a>
  
  {/* رابط تويتر/إكس */}
  <a href="https://twitter.com/YOUR_PAGE_LINK" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
    <Twitter className="h-5 w-5" />
  </a>

</div>
          </div>
        </div>

        <Separator className="my-8 bg-cream/10" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-cream/50">
          <p>© {new Date().getFullYear()} opal Gallery. جميع الحقوق محفوظة.</p>
          <p>صُنع بحب في مصر</p>
        </div>
      </div>
    </footer>
  )
}
