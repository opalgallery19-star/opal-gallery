import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { getSiteSettings } from '@/lib/site-settings'
import { Mail, Phone, MapPin, MessageCircle, Facebook, Instagram, Twitter, Package } from 'lucide-react'

export const metadata = {
  title: 'تواصل معنا',
  description: 'كل طرق التواصل مع فريق Opal Gallery — بريد إلكتروني، هاتف، واتساب وسوشيال ميديا',
}

// تحويل رقم الهاتف المصري لصيغة wa.me الدولية (01xxxxxxxxx → 20 ثم يشيل الصفر)
function toWhatsAppLink(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const withCountryCode = digits.startsWith('20') ? digits : `20${digits.replace(/^0/, '')}`
  return `https://wa.me/${withCountryCode}`
}

export default async function ContactUsPage() {
  const settings = await getSiteSettings()

  const channels = [
    {
      icon: Mail,
      label: 'البريد الإلكتروني',
      value: settings.contact.email,
      href: `mailto:${settings.contact.email}`,
      cta: 'راسلنا',
    },
    {
      icon: Phone,
      label: 'الهاتف',
      value: settings.contact.phone,
      href: `tel:${settings.contact.phone}`,
      cta: 'اتصل بنا',
    },
    {
      icon: MessageCircle,
      label: 'واتساب',
      value: settings.contact.whatsapp,
      href: toWhatsAppLink(settings.contact.whatsapp),
      cta: 'ابدأ محادثة',
      external: true,
    },
    {
      icon: MapPin,
      label: 'العنوان',
      value: settings.contact.address,
      href: undefined,
      cta: undefined,
    },
  ]

  const socialLinks = [
    { icon: Facebook, href: settings.social.facebook, label: 'فيسبوك' },
    { icon: Instagram, href: settings.social.instagram, label: 'إنستجرام' },
    { icon: Twitter, href: settings.social.twitter, label: 'تويتر' },
  ].filter((s) => s.href)

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">
        {/* ── HERO ── */}
        <section className="relative py-20 overflow-hidden" style={{ background: '#0A1729' }}>
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(circle, rgba(201,168,76,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }} />
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 3,
            background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)',
          }} />
          <div className="relative z-10 container mx-auto px-4 text-center">
            <span style={{
              fontSize: 11, letterSpacing: 5, color: '#C9A84C',
              display: 'block', marginBottom: 16, fontWeight: 500,
            }}>
              GET IN TOUCH
            </span>
            <h1 style={{
              fontFamily: 'serif', fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
              fontWeight: 700, color: '#FFFFFF', marginBottom: 12,
            }}>
              تواصل معنا
            </h1>
            <p style={{ fontSize: 15, color: 'rgba(245,240,224,0.75)', maxWidth: 520, margin: '0 auto' }}>
              عندك سؤال عن طلب، لوحة مخصصة، أو أي حاجة تانية؟ فريقنا موجود يسمعك.
            </p>
          </div>
        </section>

        {/* ── قنوات التواصل ── */}
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
              {channels.map((channel, i) => (
                <div
                  key={i}
                  style={{
                    background: '#FFFFFF', border: '1px solid #E0D5B0',
                    padding: '28px 20px', textAlign: 'center',
                  }}
                >
                  <div style={{
                    width: 56, height: 56, borderRadius: '50%',
                    border: '1px solid rgba(201,168,76,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 16px',
                  }}>
                    <channel.icon style={{ width: 24, height: 24, color: '#C9A84C' }} />
                  </div>
                  <h3 style={{ fontWeight: 700, fontSize: 14, color: '#0D1F3C', marginBottom: 4 }}>
                    {channel.label}
                  </h3>
                  <p style={{ fontSize: 13, color: '#888', marginBottom: channel.href ? 14 : 0, wordBreak: 'break-word' }}>
                    {channel.value}
                  </p>
                  {channel.href && (
                    <a
                      href={channel.href}
                      target={channel.external ? '_blank' : undefined}
                      rel={channel.external ? 'noopener noreferrer' : undefined}
                      style={{
                        display: 'inline-block', fontSize: 13, fontWeight: 700,
                        color: '#A07830', textDecoration: 'underline',
                      }}
                    >
                      {channel.cta}
                    </a>
                  )}
                </div>
              ))}
            </div>

            {/* ── روابط سريعة + سوشيال ميديا ── */}
            <div className="grid sm:grid-cols-2 gap-8" style={{ borderTop: '1px solid #E0D5B0', paddingTop: 40 }}>
              <div>
                <h3 style={{ fontFamily: 'serif', fontSize: 17, fontWeight: 700, color: '#0D1F3C', marginBottom: 14 }}>
                  محتاج حاجة تانية؟
                </h3>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <li>
                    <Link
                      href="/track-order"
                      style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#3a3a3a', fontSize: 14 }}
                    >
                      <Package style={{ width: 16, height: 16, color: '#C9A84C' }} />
                      تتبع طلبك
                    </Link>
                  </li>
                  <li>
                    <Link href="/return-policy" style={{ color: '#3a3a3a', fontSize: 14 }}>
                      سياسة الاسترجاع والاستبدال
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" style={{ color: '#3a3a3a', fontSize: 14 }}>
                      الشروط والأحكام
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy-policy" style={{ color: '#3a3a3a', fontSize: 14 }}>
                      سياسة الخصوصية
                    </Link>
                  </li>
                </ul>
              </div>

              {socialLinks.length > 0 && (
                <div>
                  <h3 style={{ fontFamily: 'serif', fontSize: 17, fontWeight: 700, color: '#0D1F3C', marginBottom: 14 }}>
                    تابعنا
                  </h3>
                  <div className="flex gap-4">
                    {socialLinks.map((s, i) => (
                      <a
                        key={i}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={s.label}
                        style={{
                          width: 40, height: 40, borderRadius: '50%',
                          border: '1px solid #E0D5B0',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#A07830',
                        }}
                      >
                        <s.icon className="h-5 w-5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
