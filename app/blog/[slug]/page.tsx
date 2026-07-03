import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BLOG_POSTS } from '@/lib/blog-posts'
import { Clock, Calendar, ArrowRight } from 'lucide-react'

type Props = {
  params: { slug: string }
}
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BLOG_POSTS } from '@/lib/blog-posts'
import { Clock, Calendar, ArrowRight } from 'lucide-react'

type Props = {
  // ✅ Promise عشان يبقى متوافق مع Next.js 15
  // (وبيشتغل عادي في Next.js 14 برضو لأن await على قيمة عادية بيرجعها زي ما هي)
  params: Promise<{ slug: string }>
}

// ✅ بيولّد صفحة ثابتة لكل مقال وقت الـ build — أسرع وأفضل للـ SEO
export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }))
}

// ✅ يسمح لـ Next يولّد صفحات جديدة أوتوماتيك حتى لو اتضافت بعد الـ build
// (بيحل مشكلة "المقال الجديد بيدي 404 لحد ما تعمل deploy تاني")
export const dynamicParams = true

// ✅ Title و description مخصصين لكل مقال — مهم جداً لظهوره في جوجل
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = BLOG_POSTS.find((p) => p.slug === slug)
  if (!post) return {}

  return {
    title: `${post.title} | opal gallery`,
    description: post.excerpt,
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = BLOG_POSTS.find((p) => p.slug === slug)
  if (!post) notFound()

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2)

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 20px' }}>
      <Link
        href="/blog"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          color: '#6b7280',
          textDecoration: 'none',
          marginBottom: 24,
        }}
      >
        <ArrowRight size={14} /> رجوع للمقالات
      </Link>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          marginBottom: 16,
        }}
      >
        {post.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#0A1729',
              background: 'rgba(201,168,76,0.13)',
              border: '1px solid rgba(201,168,76,0.3)',
              padding: '3px 10px',
              borderRadius: 20,
            }}
          >
            {tag}
          </span>
        ))}
      </div>

      <h1
        className="font-serif"
        style={{ fontSize: 30, fontWeight: 800, color: '#0A1729', marginBottom: 16, lineHeight: 1.4 }}
      >
        {post.title}
      </h1>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontSize: 13,
          color: '#9ca3af',
          marginBottom: 32,
          paddingBottom: 24,
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Calendar size={14} /> {formatDate(post.date)}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={14} /> {post.readTimeMinutes} دقايق قراءة
        </span>
      </div>

      <article>
        {post.content.map((paragraph, idx) => (
          <p
            key={idx}
            style={{
              fontSize: 16.5,
              lineHeight: 2,
              color: '#374151',
              marginBottom: 22,
              textAlign: 'justify',
            }}
          >
            {paragraph}
          </p>
        ))}
      </article>

      {otherPosts.length > 0 && (
        <div style={{ marginTop: 48, paddingTop: 32, borderTop: '1px solid #e5e7eb' }}>
          <h3
            className="font-serif"
            style={{ fontSize: 18, fontWeight: 700, color: '#0A1729', marginBottom: 16 }}
          >
            مقالات تانية ممكن تعجبك
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {otherPosts.map((p) => (
              <Link
                key={p.slug}
                href={`/blog/${p.slug}`}
                style={{
                  display: 'block',
                  padding: 16,
                  borderRadius: 10,
                  border: '1px solid #e5e7eb',
                  textDecoration: 'none',
                  color: '#0A1729',
                  fontSize: 14,
                  fontWeight: 700,
                  lineHeight: 1.6,
                }}
              >
                {p.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
// ✅ بيولّد صفحة ثابتة لكل مقال وقت الـ build — أسرع وأفضل للـ SEO
export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }))
}

// ✅ Title و description مخصصين لكل مقال — مهم جداً لظهوره في جوجل
export function generateMetadata({ params }: Props): Metadata {
  const post = BLOG_POSTS.find((p) => p.slug === params.slug)
  if (!post) return {}

  return {
    title: `${post.title} | opal gallery`,
    description: post.excerpt,
  }
}

export default function BlogPostPage({ params }: Props) {
  const post = BLOG_POSTS.find((p) => p.slug === params.slug)
  if (!post) notFound()

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2)

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 20px' }}>
      <Link
        href="/blog"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          color: '#6b7280',
          textDecoration: 'none',
          marginBottom: 24,
        }}
      >
        <ArrowRight size={14} /> رجوع للمقالات
      </Link>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          marginBottom: 16,
        }}
      >
        {post.tags.map((tag) => (
          <span
            key={tag}
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#0A1729',
              background: 'rgba(201,168,76,0.13)',
              border: '1px solid rgba(201,168,76,0.3)',
              padding: '3px 10px',
              borderRadius: 20,
            }}
          >
            {tag}
          </span>
        ))}
      </div>

      <h1
        className="font-serif"
        style={{ fontSize: 30, fontWeight: 800, color: '#0A1729', marginBottom: 16, lineHeight: 1.4 }}
      >
        {post.title}
      </h1>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontSize: 13,
          color: '#9ca3af',
          marginBottom: 32,
          paddingBottom: 24,
          borderBottom: '1px solid #e5e7eb',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Calendar size={14} /> {formatDate(post.date)}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <Clock size={14} /> {post.readTimeMinutes} دقايق قراءة
        </span>
      </div>

      <article>
        {post.content.map((paragraph, idx) => (
          <p
            key={idx}
            style={{
              fontSize: 16.5,
              lineHeight: 2,
              color: '#374151',
              marginBottom: 22,
              textAlign: 'justify',
            }}
          >
            {paragraph}
          </p>
        ))}
      </article>

      {otherPosts.length > 0 && (
        <div style={{ marginTop: 48, paddingTop: 32, borderTop: '1px solid #e5e7eb' }}>
          <h3
            className="font-serif"
            style={{ fontSize: 18, fontWeight: 700, color: '#0A1729', marginBottom: 16 }}
          >
            مقالات تانية ممكن تعجبك
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {otherPosts.map((p) => (
              <Link
                key={p.slug}
                href={`/blog/${p.slug}`}
                style={{
                  display: 'block',
                  padding: 16,
                  borderRadius: 10,
                  border: '1px solid #e5e7eb',
                  textDecoration: 'none',
                  color: '#0A1729',
                  fontSize: 14,
                  fontWeight: 700,
                  lineHeight: 1.6,
                }}
              >
                {p.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
