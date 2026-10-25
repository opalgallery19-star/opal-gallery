import type { Metadata } from 'next'
import Link from 'next/link'
import { BLOG_POSTS } from '@/lib/blog-posts'
import { Clock, Calendar } from 'lucide-react'

export const metadata: Metadata = {
  title: 'مقالات عن الفن والديكور | opal gallery',
  description:
    'مقالات ونصائح عن اختيار اللوحات الفنية، الديكور، والعناية باللوحات — من فريق opal gallery.',
}

// تدرجات خلفية بسيطة بألوان الهوية بدل صور (لحد ما تضيف صور غلاف حقيقية لكل مقال)
const COVER_GRADIENTS = [
  'linear-gradient(135deg, #0A1729 0%, #1a2f4a 100%)',
  'linear-gradient(135deg, #6b3f1f 0%, #C9A84C 100%)',
  'linear-gradient(135deg, #1a1a1a 0%, #3a3a3a 100%)',
]

export default function BlogPage() {
  const posts = [...BLOG_POSTS].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <h1
          className="font-serif"
          style={{ fontSize: 36, fontWeight: 800, color: '#0A1729', marginBottom: 12 }}
        >
          مقالات عن الفن والديكور
        </h1>
        <p style={{ fontSize: 15, color: '#6b7280', maxWidth: 560, margin: '0 auto' }}>
          نصائح وأفكار تساعدك تختار وتعتني بلوحاتك الفنية، وتتعرف أكتر على عالم الفن التشكيلي.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 28,
        }}
      >
        {posts.map((post, idx) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            style={{
              display: 'block',
              textDecoration: 'none',
              borderRadius: 12,
              overflow: 'hidden',
              border: '1px solid #e5e7eb',
              background: '#F7F4ED',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            className="hover:shadow-lg hover:-translate-y-1"
          >
            <div
              style={{
                height: 160,
                background: COVER_GRADIENTS[idx % COVER_GRADIENTS.length],
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ color: '#C9A84C', fontSize: 13, fontWeight: 700, letterSpacing: 1 }}>
                OPAL GALLERY
              </span>
            </div>

            <div style={{ padding: 20 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  fontSize: 12,
                  color: '#9ca3af',
                  marginBottom: 10,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Calendar size={12} /> {formatDate(post.date)}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> {post.readTimeMinutes} دقايق قراءة
                </span>
              </div>

              <h2
                className="font-serif"
                style={{ fontSize: 19, fontWeight: 700, color: '#0A1729', marginBottom: 8, lineHeight: 1.5 }}
              >
                {post.title}
              </h2>

              <p style={{ fontSize: 13.5, color: '#6b7280', lineHeight: 1.7, marginBottom: 14 }}>
                {post.excerpt}
              </p>

              <span style={{ fontSize: 13, fontWeight: 700, color: '#C9A84C' }}>
                اقرأ المقال ←
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
