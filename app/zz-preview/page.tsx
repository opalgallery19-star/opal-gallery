'use client'
import { useState } from 'react'
import { BannerDevicePreview } from '@/components/admin/banner-preview'
import type { HomeBanner, BannerDevice } from '@/lib/home-banners'
export default function P() {
  const [b, setB] = useState<HomeBanner>({ id: '1', sort_order: 0, is_active: true, image_desktop: '/aboutphoto.png', image_mobile: null, eyebrow: 'لوحات فنية', title: 'حوّل مساحتك إلى لوحة فنية', subtitle: 'نص توضيحي صغير للتجربة', button_text: 'تسوق الآن', button_link: '/shop', text_position: 'right', styles: { layout: { desktop: { x: 20, y: 30 } } } })
  const [d, setD] = useState<BannerDevice>('mobile')
  return (<div style={{ padding: 16 }}>
    <button id="tg" onClick={() => setD(d === 'mobile' ? 'desktop' : 'mobile')}>toggle</button>
    <BannerDevicePreview
      banner={b}
      device={d}
      editTarget="text"
      onImageChange={() => {}}
      onBoxChange={(p) => setB((x) => ({ ...x, styles: { ...x.styles, layout: { ...x.styles?.layout, [d]: { ...(x.styles?.layout as any)?.[d], ...p } } } }))}
    />
    <pre id="s" style={{whiteSpace:"pre-wrap",wordBreak:"break-all"}}>{JSON.stringify(b.styles)}</pre></div>)
}
