'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Plus, Pencil, Trash2, Search, Package, Ruler, Frame, Tag, ImageIcon,
  Settings, Bold, Italic, Underline, Type, Palette, AlignRight, AlignCenter, AlignJustify, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { DEFAULT_FRAMING, type ProductSize, type FramingOption } from '@/lib/types'
import { PAINTING_COLORS } from '@/lib/colors'

// ================================================================
// ألوان البرواز
// ================================================================
const FRAME_COLORS = [
  { id: 'none',   label: 'بدون برواز', color: 'transparent', border: '2px dashed #ccc' },
  { id: 'gold',   label: 'ذهبي',        color: '#C9A84C',     border: '2px solid #C9A84C' },
  { id: 'black',  label: 'أسود',         color: '#1a1a1a',     border: '2px solid #1a1a1a' },
  { id: 'white',  label: 'أبيض',         color: '#f0ece0',     border: '2px solid #ccc' },
  { id: 'silver', label: 'فضي',          color: '#b0b8c1',     border: '2px solid #b0b8c1' },
  { id: 'brown',  label: 'بني خشبي',    color: '#6b3f1f',     border: '2px solid #6b3f1f' },
  { id: 'navy',   label: 'كحلي',         color: '#0A1729',     border: '2px solid #0A1729' },
]

const AVAILABLE_SIZES: ProductSize[] = [
  { id: 'sm', dimensions: '50x70cm',   dimensionsAr: '٥٠×٧٠ سم',    priceModifier: 0 },
  { id: 'md', dimensions: '70x100cm',  dimensionsAr: '٧٠×١٠٠ سم',   priceModifier: 500 },
  { id: 'lg', dimensions: '100x120cm', dimensionsAr: '١٠٠×١٢٠ سم',  priceModifier: 1200 },
  { id: 'xl', dimensions: '120x150cm', dimensionsAr: '١٢٠×١٥٠ سم',  priceModifier: 2000 },
]

// ألوان النص للـ RichTextEditor
const TEXT_COLORS = [
  { hex: '#4b5563', label: 'رمادي (افتراضي)' },
  { hex: '#0A1729', label: 'كحلي غامق' },
  { hex: '#1a1a1a', label: 'أسود' },
  { hex: '#C9A84C', label: 'ذهبي' },
  { hex: '#6b3f1f', label: 'بني' },
  { hex: '#7c2d12', label: 'بني محمر' },
  { hex: '#dc2626', label: 'أحمر' },
  { hex: '#0ea5e9', label: 'أزرق' },
  { hex: '#16a34a', label: 'أخضر' },
  { hex: '#9333ea', label: 'بنفسجي' },
]

const FONT_SIZES = [
  { label: 'صغير جداً', size: '11px' },
  { label: 'صغير',      size: '13px' },
  { label: 'عادي',      size: '15px' },
  { label: 'متوسط',     size: '17px' },
  { label: 'كبير',      size: '19px' },
  { label: 'كبير جداً', size: '22px' },
  { label: 'ضخم',       size: '26px' },
]

// ================================================================
// RichTextEditor — محرر النص الغني (كلمة بكلمة)
// ================================================================
const RichTextEditor = ({
  value, onChange, placeholder = 'اكتب الوصف هنا...', rows = 6,
}: {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  rows?: number
}) => {
  const editorRef = useRef<HTMLDivElement>(null)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showSizePicker, setShowSizePicker] = useState(false)
  const [activeColor, setActiveColor] = useState('#4b5563')
  const [btnStates, setBtnStates] = useState({ bold: false, italic: false, underline: false })
  const isInternalChange = useRef(false)

  useEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    if (!isInternalChange.current && editor.innerHTML !== value) {
      editor.innerHTML = value || ''
    }
    isInternalChange.current = false
  }, [value])

  const updateStates = useCallback(() => {
    setBtnStates({
      bold:      document.queryCommandState('bold'),
      italic:    document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
    })
  }, [])

  const triggerChange = useCallback(() => {
    isInternalChange.current = true
    onChange(editorRef.current?.innerHTML || '')
  }, [onChange])

  const exec = useCallback((cmd: string, val?: string) => {
    editorRef.current?.focus()
    document.execCommand(cmd, false, val)
    updateStates()
    triggerChange()
  }, [updateStates, triggerChange])

  const applyColor = useCallback((hex: string) => {
    setActiveColor(hex)
    editorRef.current?.focus()
    document.execCommand('foreColor', false, hex)
    updateStates()
    triggerChange()
    setShowColorPicker(false)
  }, [updateStates, triggerChange])

  const applySize = useCallback((size: string) => {
    editorRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setShowSizePicker(false)
      return
    }
    const range = sel.getRangeAt(0)
    try {
      const span = document.createElement('span')
      span.style.fontSize = size
      range.surroundContents(span)
    } catch {
      // لو النص المحدد بيعدي عناصر متداخلة، نطبق على كل عنصر لوحده
      document.execCommand('fontSize', false, '3')
      editorRef.current?.querySelectorAll('font[size="3"]').forEach(el => {
        const s = document.createElement('span')
        s.style.fontSize = size
        el.replaceWith(s)
        s.append(...Array.from(el.childNodes))
      })
    }
    sel.removeAllRanges()
    setShowSizePicker(false)
    triggerChange()
  }, [triggerChange])

  const clearFormat = useCallback(() => {
    editorRef.current?.focus()
    document.execCommand('removeFormat', false, undefined)
    updateStates()
    triggerChange()
  }, [updateStates, triggerChange])

  const minHeight = `${rows * 1.8}rem`

  const ToolBtn = ({
    children, onClick, title: t, active,
  }: { children: React.ReactNode; onClick: () => void; title?: string; active?: boolean }) => (
    <button
      type="button"
      title={t}
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 30, height: 30, borderRadius: 6, cursor: 'pointer',
        border: active ? '1.5px solid #C9A84C' : '1.5px solid transparent',
        background: active ? 'rgba(201,168,76,0.12)' : 'transparent',
        color: active ? '#0A1729' : '#555',
        transition: 'all 0.12s',
      }}
    >
      {children}
    </button>
  )

  const Sep = () => (
    <div style={{ width: '0.5px', height: 22, background: '#e5e7eb', margin: '0 4px' }} />
  )

  return (
    <div style={{ position: 'relative' }}>
      {/* Toolbar */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center',
        padding: '6px 8px', background: '#f9fafb',
        border: '1.5px solid #e5e7eb', borderBottom: 'none',
        borderRadius: '8px 8px 0 0',
      }}>
        {/* Bold / Italic / Underline */}
        <ToolBtn active={btnStates.bold}      onClick={() => exec('bold')}      title="خط عريض (Ctrl+B)"><Bold size={14} /></ToolBtn>
        <ToolBtn active={btnStates.italic}    onClick={() => exec('italic')}    title="مائل (Ctrl+I)"><Italic size={14} /></ToolBtn>
        <ToolBtn active={btnStates.underline} onClick={() => exec('underline')} title="تسطير (Ctrl+U)"><Underline size={14} /></ToolBtn>

        <Sep />

        {/* لون النص */}
        <div style={{ position: 'relative' }}>
          <ToolBtn onClick={() => { setShowColorPicker(v => !v); setShowSizePicker(false) }} title="لون النص">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>A</span>
              <div style={{ width: 16, height: 3, borderRadius: 2, background: activeColor }} />
            </div>
          </ToolBtn>
          {showColorPicker && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, zIndex: 50,
              background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8,
              padding: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: 200,
            }}>
              <p style={{ fontSize: 11, color: '#9ca3af', marginBottom: 8 }}>اختر لون النص:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {TEXT_COLORS.map(c => (
                  <button key={c.hex} type="button" title={c.label} onClick={() => applyColor(c.hex)} style={{
                    width: 24, height: 24, borderRadius: '50%', background: c.hex,
                    border: activeColor === c.hex ? '2.5px solid #C9A84C' : '1.5px solid #ddd', cursor: 'pointer',
                  }} />
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, color: '#6b7280' }}>مخصص:</span>
                <input type="color" value={activeColor}
                  onChange={e => applyColor(e.target.value)}
                  style={{ width: 36, height: 28, border: '1.5px solid #ddd', borderRadius: 4, cursor: 'pointer', padding: 2 }}
                />
              </div>
            </div>
          )}
        </div>

        {/* حجم الخط */}
        <div style={{ position: 'relative' }}>
          <ToolBtn onClick={() => { setShowSizePicker(v => !v); setShowColorPicker(false) }} title="حجم الخط">
            <Type size={14} />
          </ToolBtn>
          {showSizePicker && (
            <div style={{
              position: 'absolute', top: '100%', right: 0, zIndex: 50,
              background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8,
              padding: 10, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', minWidth: 140,
            }}>
              <p style={{ fontSize: 11, color: '#9ca3af', marginBottom: 6 }}>حجم الخط:</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {FONT_SIZES.map(f => (
                  <button key={f.size} type="button" onClick={() => applySize(f.size)} style={{
                    textAlign: 'right', padding: '4px 8px', borderRadius: 5, border: 'none',
                    background: 'transparent', cursor: 'pointer', fontSize: f.size, color: '#0A1729',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(201,168,76,0.1)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Sep />

        {/* المحاذاة */}
        <ToolBtn onClick={() => exec('justifyRight')}  title="محاذاة يمين"><AlignRight size={14} /></ToolBtn>
        <ToolBtn onClick={() => exec('justifyCenter')} title="توسيط"><AlignCenter size={14} /></ToolBtn>
        <ToolBtn onClick={() => exec('justifyFull')}   title="ضبط"><AlignJustify size={14} /></ToolBtn>

        <Sep />

        {/* مسح التنسيق */}
        <button type="button" onClick={clearFormat} title="مسح كل التنسيق من النص المحدد" style={{
          display: 'flex', alignItems: 'center', gap: 4,
          padding: '4px 8px', borderRadius: 6,
          border: '1.5px solid #e5e7eb', background: '#fff',
          fontSize: 11, color: '#6b7280', cursor: 'pointer',
        }}>
          <X size={11} /> مسح
        </button>
      </div>

      {/* منطقة الكتابة */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={triggerChange}
        onKeyUp={updateStates}
        onMouseUp={updateStates}
        onFocus={updateStates}
        onClick={() => { setShowColorPicker(false); setShowSizePicker(false) }}
        style={{
          minHeight, padding: '12px 14px',
          border: '1.5px solid #e5e7eb', borderRadius: '0 0 8px 8px',
          background: '#fff', direction: 'rtl', textAlign: 'right',
          fontSize: 15, lineHeight: 1.8, color: '#1a1a1a',
          outline: 'none', overflowY: 'auto',
        }}
      />

      <style>{`
        [contenteditable][data-placeholder]:empty::before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
          display: block;
        }
      `}</style>
    </div>
  )
}

// ================================================================
// Types
// ================================================================
type ImageEntry = {
  url: string
  frameId: string
}

type SupabaseProduct = {
  id: string
  title: string
  title_ar: string
  subtitle: string | null
  price: number
  old_price: number | null
  discount_percentage: number | null
  description: string
  description_ar: string
  image: string
  stock: number
  category: string
  category_ar: string
  artist: string
  artist_ar: string
  artist_bio: string
  artist_bio_ar: string
  artist_inspiration_ar: string
  painting_story: string
  painting_story_ar: string
  size: string
  size_ar: string
  medium: string
  medium_ar: string
  year: number
  featured: boolean
  is_new: boolean
  created_at: string
  dominant_colors: string[]
  frame_color: string
}

type ProductFormData = {
  title: string
  titleAr: string
  subtitle: string
  price: string
  oldPrice: string
  discountPercentage: string
  description: string
  descriptionAr: string          // HTML string من RichTextEditor
  image: string
  images: ImageEntry[]
  newImageUrl: string
  newImageFrameId: string
  stock: string
  category: string
  artist: string
  artistAr: string
  artistBio: string
  artistBioAr: string
  size: string
  sizeAr: string
  medium: string
  mediumAr: string
  year: string
  featured: boolean
  isNew: boolean
  frameColor: string
  selectedSizeIds: string[]
  selectedColorIds: string[]
  artistInspirationAr: string
  paintingStory: string
  paintingStoryAr: string
}

type SupabaseFrame = {
  id: string
  name_ar: string
  name_en: string
  price_modifier: number
  sort_order: number
  is_active: boolean
}

type AutocompleteSuggestions = {
  artists: string[]
  artistsAr: string[]
  categories: string[]
  mediums: string[]
  sizes: string[]
  prices: string[]
  bios: string[]
}

// ================================================================
// FramingManager
// ================================================================
const FramingManager = ({
  frames, onFramesChange,
}: {
  frames: SupabaseFrame[]
  onFramesChange: () => void
}) => {
  const [newNameAr, setNewNameAr] = useState('')
  const [newNameEn, setNewNameEn] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [editingFrame, setEditingFrame] = useState<SupabaseFrame | null>(null)
  const [editNameAr, setEditNameAr] = useState('')
  const [editNameEn, setEditNameEn] = useState('')
  const [editPrice, setEditPrice] = useState('')

  const handleAdd = async () => {
    if (!newNameAr.trim()) { toast.error('اسم الإطار بالعربي مطلوب'); return }
    const price = parseFloat(newPrice) || 0
    const generatedId = (newNameEn || newNameAr)
      .toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_\u0600-\u06FF]/g, '')
    const { error } = await supabase.from('framing_options').insert([{
      id: generatedId, name_ar: newNameAr.trim(),
      name_en: newNameEn.trim() || newNameAr.trim(),
      price_modifier: price, sort_order: frames.length, is_active: true,
    }])
    if (error) { toast.error('فشل إضافة الإطار: ' + error.message); return }
    toast.success('تم إضافة الإطار بنجاح!')
    setNewNameAr(''); setNewNameEn(''); setNewPrice('')
    onFramesChange()
  }

  const handleDelete = async (id: string) => {
    const isDefault = DEFAULT_FRAMING.some(f => f.id === id)
    if (isDefault) { toast.error('لا يمكن حذف الإطارات الأساسية'); return }
    const { error } = await supabase.from('framing_options').delete().eq('id', id)
    if (error) { toast.error('فشل حذف الإطار: ' + error.message); return }
    toast.success('تم حذف الإطار')
    onFramesChange()
  }

  const openEdit = (frame: SupabaseFrame) => {
    setEditingFrame(frame); setEditNameAr(frame.name_ar)
    setEditNameEn(frame.name_en); setEditPrice(frame.price_modifier.toString())
  }

  const handleEdit = async () => {
    if (!editingFrame || !editNameAr.trim()) { toast.error('اسم الإطار بالعربي مطلوب'); return }
    const { error } = await supabase.from('framing_options').update({
      name_ar: editNameAr.trim(),
      name_en: editNameEn.trim() || editNameAr.trim(),
      price_modifier: parseFloat(editPrice) || 0,
    }).eq('id', editingFrame.id)
    if (error) { toast.error('فشل تعديل الإطار: ' + error.message); return }
    toast.success('تم تعديل الإطار بنجاح!')
    setEditingFrame(null)
    onFramesChange()
  }

  const toggleActive = async (frame: SupabaseFrame) => {
    const { error } = await supabase.from('framing_options')
      .update({ is_active: !frame.is_active }).eq('id', frame.id)
    if (error) { toast.error('فشل تغيير الحالة'); return }
    onFramesChange()
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg overflow-hidden">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>الاسم</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>السعر الإضافي</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>مُفعّل</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {frames.map((frame, idx) => {
              const isDefault = DEFAULT_FRAMING.some(f => f.id === frame.id)
              return (
                <tr key={frame.id} style={{ borderBottom: '1px solid #f3f4f6', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ padding: '8px 12px' }}>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{frame.name_ar}</p>
                    <p style={{ fontSize: 11, color: '#9ca3af' }}>{frame.name_en}</p>
                  </td>
                  <td style={{ padding: '8px 12px', fontSize: 13 }}>
                    {frame.price_modifier === 0
                      ? <span style={{ color: '#6b7280' }}>مجاناً</span>
                      : <span style={{ color: '#C9A84C', fontWeight: 700 }}>+ {frame.price_modifier.toLocaleString('ar-EG')} ج.م</span>
                    }
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <Switch checked={frame.is_active} onCheckedChange={() => toggleActive(frame)} />
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(frame)}><Pencil className="h-4 w-4" /></Button>
                      {!isDefault && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف الإطار؟</AlertDialogTitle>
                              <AlertDialogDescription>سيتم حذف إطار &quot;{frame.name_ar}&quot; نهائياً.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(frame.id)} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      {isDefault && <span style={{ fontSize: 10, color: '#9ca3af', padding: '4px 6px' }}>أساسي</span>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div style={{ background: '#f0f9ff', border: '1.5px dashed #93c5fd', borderRadius: 8, padding: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#0A1729', marginBottom: 10 }}>➕ إضافة إطار جديد</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div>
            <Label style={{ fontSize: 11 }}>الاسم بالعربي *</Label>
            <Input value={newNameAr} onChange={e => setNewNameAr(e.target.value)} placeholder="مثال: خشب بني" className="mt-1" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>الاسم بالإنجليزي</Label>
            <Input value={newNameEn} onChange={e => setNewNameEn(e.target.value)} placeholder="Brown Wood" dir="ltr" className="mt-1 text-left" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>السعر الإضافي (ج.م)</Label>
            <Input type="number" value={newPrice} onChange={e => setNewPrice(e.target.value)} placeholder="0" dir="ltr" className="mt-1 text-left" />
          </div>
        </div>
        <Button onClick={handleAdd} disabled={!newNameAr.trim()} size="sm">
          <Plus className="h-4 w-4 ml-1" /> إضافة الإطار
        </Button>
      </div>

      <Dialog open={!!editingFrame} onOpenChange={open => { if (!open) setEditingFrame(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>تعديل الإطار</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div><Label>الاسم بالعربي *</Label><Input value={editNameAr} onChange={e => setEditNameAr(e.target.value)} className="mt-1" /></div>
            <div><Label>الاسم بالإنجليزي</Label><Input value={editNameEn} onChange={e => setEditNameEn(e.target.value)} dir="ltr" className="mt-1 text-left" /></div>
            <div><Label>السعر الإضافي (ج.م)</Label><Input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} dir="ltr" className="mt-1 text-left" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFrame(null)}>إلغاء</Button>
            <Button onClick={handleEdit}>حفظ التغييرات</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ================================================================
// ProductForm
// ================================================================
const ProductForm = ({
  formData, setFormData, onSubmit, submitLabel, availableFrames, suggestions,
}: {
  formData: ProductFormData
  setFormData: (data: ProductFormData) => void
  onSubmit: () => void
  submitLabel: string
  availableFrames: FramingOption[]
  suggestions: AutocompleteSuggestions
}) => {
  const toggleSize = (id: string) => {
    setFormData({
      ...formData,
      selectedSizeIds: formData.selectedSizeIds.includes(id)
        ? formData.selectedSizeIds.filter(s => s !== id)
        : [...formData.selectedSizeIds, id],
    })
  }

  const toggleColor = (id: string) => {
    setFormData({
      ...formData,
      selectedColorIds: formData.selectedColorIds.includes(id)
        ? formData.selectedColorIds.filter(c => c !== id)
        : [...formData.selectedColorIds, id],
    })
  }

  const addImage = () => {
    const url = formData.newImageUrl.trim()
    if (!url) return
    const newEntry: ImageEntry = { url, frameId: formData.newImageFrameId || 'none' }
    const newImages = [...formData.images, newEntry]
    setFormData({ ...formData, images: newImages, image: newImages[0].url, newImageUrl: '', newImageFrameId: 'none' })
  }

  const removeImage = (index: number) => {
    const newImages = formData.images.filter((_, i) => i !== index)
    setFormData({ ...formData, images: newImages, image: newImages[0]?.url || '' })
  }

  const makePrimary = (index: number) => {
    if (index === 0) return
    const newImages = [...formData.images]
    const [moved] = newImages.splice(index, 1)
    newImages.unshift(moved)
    setFormData({ ...formData, images: newImages, image: newImages[0].url })
  }

  const updateImageFrame = (index: number, frameId: string) => {
    const newImages = formData.images.map((img, i) => i === index ? { ...img, frameId } : img)
    setFormData({ ...formData, images: newImages })
  }

  useEffect(() => {
    const oldPrice = parseFloat(formData.oldPrice)
    const discount = parseFloat(formData.discountPercentage)
    if (oldPrice > 0 && discount > 0 && discount < 100) {
      const calculated = Math.round(oldPrice * (1 - discount / 100))
      setFormData({ ...formData, price: calculated.toString() })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.oldPrice, formData.discountPercentage])

  const framesFromImages = [...new Set(formData.images.map(img => img.frameId))]
    .map(frameId => availableFrames.find(f => f.id === frameId))
    .filter(Boolean) as FramingOption[]

  return (
    <div className="grid gap-4 py-4 max-h-[65vh] overflow-y-auto pr-1">

      <datalist id="dl-artist-ar">{suggestions.artistsAr.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-artist-en">{suggestions.artists.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-category">{suggestions.categories.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-medium">{suggestions.mediums.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-size">{suggestions.sizes.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-price">{suggestions.prices.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-bio">{suggestions.bios.map(v => <option key={v} value={v} />)}</datalist>

      {/* الاسم */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>اسم المنتج (عربي) *</Label>
          <Input value={formData.titleAr} onChange={e => setFormData({ ...formData, titleAr: e.target.value })} placeholder="غروب الصحراء" />
        </div>
        <div className="space-y-2">
          <Label>اسم المنتج (إنجليزي)</Label>
          <Input value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="Desert Sunset" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* Subtitle */}
      <div className="space-y-2">
        <Label htmlFor="subtitle">العنوان التعريفي / Subtitle</Label>
        <Input id="subtitle" value={formData.subtitle}
          onChange={e => setFormData({ ...formData, subtitle: e.target.value })}
          placeholder="مثال: لوحة من مجموعة الواحات المحدودة" />
        <p className="text-xs text-muted-foreground">سطر صغير يظهر تحت اسم اللوحة في الكارت وصفحة المنتج — اختياري.</p>
      </div>

      {/* الكمية */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الكمية *</Label>
          <Input type="number" value={formData.stock} onChange={e => setFormData({ ...formData, stock: e.target.value })} placeholder="5" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* السعر والخصم */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Tag className="h-4 w-4 text-primary" /> السعر والخصم
        </Label>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>السعر الأصلي (قبل الخصم) *</Label>
            <Input type="number" value={formData.oldPrice}
              onChange={e => setFormData({ ...formData, oldPrice: e.target.value })}
              placeholder="6000" dir="ltr" className="text-left" list="dl-price" />
          </div>
          <div className="space-y-2">
            <Label>نسبة الخصم %</Label>
            <Input type="number" value={formData.discountPercentage}
              onChange={e => setFormData({ ...formData, discountPercentage: e.target.value })}
              placeholder="10" min="0" max="99" dir="ltr" className="text-left" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>السعر بعد الخصم (محسوب تلقائياً)</Label>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: formData.price ? 'rgba(201,168,76,0.08)' : '#f9fafb',
            border: formData.price ? '1.5px solid #C9A84C' : '1.5px solid #e5e7eb',
            borderRadius: 8, padding: '10px 14px',
          }}>
            {formData.price ? (
              <>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#0A1729' }}>{Number(formData.price).toLocaleString('ar-EG')}</span>
                <span style={{ fontSize: 14, color: '#6b7280' }}>ج.م</span>
                {formData.oldPrice && <span style={{ fontSize: 13, color: '#9ca3af', textDecoration: 'line-through', marginRight: 'auto' }}>{Number(formData.oldPrice).toLocaleString('ar-EG')} ج.م</span>}
                {formData.discountPercentage && <Badge style={{ background: '#dc2626', color: '#fff' }}>خصم {formData.discountPercentage}%</Badge>}
              </>
            ) : (
              <span style={{ fontSize: 13, color: '#9ca3af' }}>أدخل السعر الأصلي ونسبة الخصم لتظهر النتيجة هنا</span>
            )}
          </div>
          {!formData.discountPercentage && (
            <div className="mt-2">
              <Label style={{ fontSize: 11, color: '#6b7280' }}>أو أدخل السعر مباشرة (بدون خصم)</Label>
              <Input type="number" value={formData.price}
                onChange={e => setFormData({ ...formData, price: e.target.value })}
                placeholder="4500" dir="ltr" className="text-left mt-1" list="dl-price" />
            </div>
          )}
        </div>
      </div>

      {/* التصنيف والسنة */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>التصنيف *</Label>
          <Input value={formData.category}
            onChange={e => setFormData({ ...formData, category: e.target.value })}
            placeholder="مثال: خط عربي، تجريدي..." list="dl-category" />
        </div>
        <div className="space-y-2">
          <Label>السنة</Label>
          <Input type="number" value={formData.year}
            onChange={e => setFormData({ ...formData, year: e.target.value })}
            placeholder="2024" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* معرض الصور */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <ImageIcon className="h-4 w-4 text-primary" /> صور المنتج (Gallery)
        </Label>
        <p className="text-xs text-muted-foreground">كل صورة ليها إطار خاص بيها — لما العميل يختار الإطار هتظهر صورته المناسبة تلقائياً.</p>

        {formData.images.length > 0 && (
          <div className="flex flex-col gap-3 mb-2">
            {formData.images.map((entry, index) => (
              <div key={index} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: index === 0 ? 'rgba(201,168,76,0.07)' : 'rgba(0,0,0,0.02)',
                border: index === 0 ? '1.5px solid #C9A84C' : '1.5px solid #e5e7eb',
                borderRadius: 8, padding: '8px 10px',
              }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img src={entry.url} alt={`صورة ${index + 1}`}
                    style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 5, border: '2px solid #ddd' }}
                    onError={e => { (e.target as HTMLImageElement).style.background = '#f0f0f0' }} />
                  {index === 0 && (
                    <span style={{ position: 'absolute', bottom: 3, right: 3, background: '#C9A84C', color: '#0A1729', fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3 }}>رئيسية</span>
                  )}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Frame size={13} style={{ color: '#C9A84C', flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>الإطار الخاص بهذه الصورة:</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {availableFrames.map(frame => (
                      <button key={frame.id} type="button" onClick={() => updateImageFrame(index, frame.id)} style={{
                        padding: '3px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer',
                        border: entry.frameId === frame.id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                        background: entry.frameId === frame.id ? 'rgba(201,168,76,0.13)' : '#fff',
                        fontWeight: entry.frameId === frame.id ? 700 : 400,
                        color: entry.frameId === frame.id ? '#0A1729' : '#555',
                      }}>
                        {frame.nameAr}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: 10, color: '#aaa', direction: 'ltr', textAlign: 'left' }}>
                    {entry.url.length > 50 ? entry.url.slice(0, 50) + '...' : entry.url}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                  {index !== 0 && (
                    <button type="button" onClick={() => makePrimary(index)} style={{ background: '#0A1729', color: '#C9A84C', border: 'none', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer', whiteSpace: 'nowrap' }}>↑ رئيسية</button>
                  )}
                  <button type="button" onClick={() => removeImage(index)} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer' }}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ background: '#f9f9f9', borderRadius: 8, padding: 10, border: '1.5px dashed #ddd' }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 8 }}>➕ أضف صورة جديدة</p>
          <div className="flex gap-2 mb-2">
            <Input value={formData.newImageUrl}
              onChange={e => setFormData({ ...formData, newImageUrl: e.target.value })}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImage() } }}
              placeholder="https://... (رابط الصورة)" dir="ltr" className="text-left flex-1" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#666', flexShrink: 0 }}>إطارها:</span>
            {availableFrames.map(frame => (
              <button key={frame.id} type="button"
                onClick={() => setFormData({ ...formData, newImageFrameId: frame.id })}
                style={{
                  padding: '3px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer',
                  border: formData.newImageFrameId === frame.id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                  background: formData.newImageFrameId === frame.id ? 'rgba(201,168,76,0.13)' : '#fff',
                  fontWeight: formData.newImageFrameId === frame.id ? 700 : 400,
                  color: formData.newImageFrameId === frame.id ? '#0A1729' : '#555',
                }}>
                {frame.nameAr}
              </button>
            ))}
            <Button type="button" variant="outline" onClick={addImage} disabled={!formData.newImageUrl.trim()} style={{ marginRight: 'auto' }}>
              <Plus className="h-4 w-4 ml-1" /> إضافة
            </Button>
          </div>
        </div>
        {formData.images.length === 0 && <p className="text-xs text-destructive">أضف صورة واحدة على الأقل *</p>}
      </div>

      {/* خيارات الإطار للعميل */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Frame className="h-4 w-4 text-primary" /> خيارات الإطار للعميل
        </Label>
        <p className="text-xs text-muted-foreground">الإطارات دي بتتحدد تلقائياً من الصور اللي أضفتها.</p>
        {framesFromImages.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {framesFromImages.map(frame => (
              <div key={frame.id} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', borderRadius: 8, border: '1.5px solid #C9A84C',
                background: 'rgba(201,168,76,0.08)',
              }}>
                <Frame size={13} style={{ color: '#C9A84C' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#0A1729' }}>{frame.nameAr}</span>
                {frame.priceModifier > 0
                  ? <span style={{ fontSize: 11, color: '#C9A84C', fontWeight: 700 }}>+ {frame.priceModifier.toLocaleString('ar-EG')} ج.م</span>
                  : <span style={{ fontSize: 11, color: '#6b7280' }}>مجاناً</span>
                }
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">لم تُضَف صور بعد — أضف صور وحدد لكل صورة إطارها لتظهر الخيارات هنا تلقائياً.</p>
        )}
      </div>

      {/* لون برواز الصورة */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Frame className="h-4 w-4 text-primary" /> لون برواز الصورة (للعرض في القائمة)
        </Label>
        <div className="flex flex-wrap gap-3">
          {FRAME_COLORS.map(fc => (
            <button key={fc.id} type="button" onClick={() => setFormData({ ...formData, frameColor: fc.id })} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              padding: '8px 12px', borderRadius: 8,
              border: formData.frameColor === fc.id ? '2px solid #C9A84C' : '2px solid transparent',
              background: formData.frameColor === fc.id ? 'rgba(201,168,76,0.1)' : 'transparent',
              cursor: 'pointer',
            }}>
              <div style={{ width: 36, height: 36, borderRadius: 4, background: fc.id === 'none' ? '#f5f5f5' : fc.color, border: fc.border, position: 'relative', overflow: 'hidden' }}>
                {fc.id === 'none' && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#ccc' }}>✕</div>}
              </div>
              <span style={{ fontSize: 11, color: '#555', whiteSpace: 'nowrap' }}>{fc.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ألوان اللوحة */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">🎨 ألوان اللوحة (للفلترة في المتجر)</Label>
        <p className="text-xs text-muted-foreground">اختر كل الألوان الموجودة في اللوحة.</p>
        <div className="flex flex-wrap gap-3">
          {PAINTING_COLORS.map(c => {
            const isSelected = formData.selectedColorIds.includes(c.id)
            return (
              <button key={c.id} type="button" onClick={() => toggleColor(c.id)} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                padding: '8px 10px', borderRadius: 8,
                border: isSelected ? '2px solid #C9A84C' : '2px solid transparent',
                background: isSelected ? 'rgba(201,168,76,0.1)' : 'transparent', cursor: 'pointer',
              }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: c.hex, border: '2px solid rgba(0,0,0,0.15)' }} />
                <span style={{ fontSize: 11, color: '#555', whiteSpace: 'nowrap' }}>{c.label}</span>
              </button>
            )
          })}
        </div>
        {formData.selectedColorIds.length === 0 && <p className="text-xs text-muted-foreground">لم يتم اختيار أي لون بعد (اختياري).</p>}
      </div>

      {/* اسم الفنان */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>اسم الفنان (عربي)</Label>
          <Input value={formData.artistAr} onChange={e => setFormData({ ...formData, artistAr: e.target.value })} placeholder="عائشه اكرامي" list="dl-artist-ar" />
        </div>
        <div className="space-y-2">
          <Label>اسم الفنان (إنجليزي)</Label>
          <Input value={formData.artist} onChange={e => setFormData({ ...formData, artist: e.target.value })} placeholder="Aisha Ekramy" dir="ltr" className="text-left" list="dl-artist-en" />
        </div>
      </div>

      {/* الحجم والوسيط */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الحجم الأساسي</Label>
          <Input value={formData.sizeAr} onChange={e => setFormData({ ...formData, sizeAr: e.target.value })} placeholder="٨٠×١٢٠ سم" list="dl-size" />
        </div>
        <div className="space-y-2">
          <Label>الوسيط</Label>
          <Input value={formData.mediumAr} onChange={e => setFormData({ ...formData, mediumAr: e.target.value })} placeholder="زيت على قماش" list="dl-medium" />
        </div>
      </div>

      {/* ================================================================
          الوصف — RichTextEditor (بدل Textarea)
          ================================================================ */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          الوصف (عربي)
        </Label>
        <p className="text-xs text-muted-foreground">
          حدد أي كلمة أو جملة وطبّق عليها اللون أو الحجم أو التنسيق — زي Word بالظبط.
        </p>

        <RichTextEditor
          value={formData.descriptionAr}
          onChange={html => setFormData({ ...formData, descriptionAr: html })}
          placeholder="وصف اللوحة..."
          rows={7}
        />

        {/* معاينة */}
        <div>
          <Label style={{ fontSize: 11, color: '#6b7280' }}>معاينة كما ستظهر في صفحة المنتج:</Label>
          <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: 14, marginTop: 4, minHeight: 48 }}>
            {formData.descriptionAr ? (
              <div
                style={{ direction: 'rtl', lineHeight: 1.8 }}
                dangerouslySetInnerHTML={{ __html: formData.descriptionAr }}
              />
            ) : (
              <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>اكتب الوصف بالأعلى لمعاينته هنا...</p>
            )}
          </div>
        </div>
      </div>

      {/* نبذة الفنان */}
      <div className="space-y-2">
        <Label>نبذة عن الفنان (عربي)</Label>
        <Input value={formData.artistBioAr}
          onChange={e => setFormData({ ...formData, artistBioAr: e.target.value })}
          placeholder="نبذة عن الفنان..." list="dl-bio" />
      </div>

      {/* الأحجام المتاحة */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Ruler className="h-4 w-4 text-primary" /> الأحجام المتاحة
        </Label>
        <div className="grid grid-cols-2 gap-2">
          {AVAILABLE_SIZES.map(size => (
            <div key={size.id}
              className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-colors ${formData.selectedSizeIds.includes(size.id) ? 'border-primary bg-primary/5' : 'border-border'}`}
              onClick={() => toggleSize(size.id)}>
              <Checkbox checked={formData.selectedSizeIds.includes(size.id)} onCheckedChange={() => toggleSize(size.id)} />
              <div className="flex-1">
                <p className="text-sm font-medium">{size.dimensionsAr}</p>
                <p className="text-xs text-muted-foreground">{size.priceModifier === 0 ? 'السعر الأساسي' : `+ ${size.priceModifier.toLocaleString('ar-EG')} ج.م`}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* مميز + مضاف حديثاً */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Switch id="featured" checked={formData.featured} onCheckedChange={checked => setFormData({ ...formData, featured: checked })} />
          <Label htmlFor="featured">منتج مميز</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="isNew" checked={formData.isNew} onCheckedChange={checked => setFormData({ ...formData, isNew: checked })} />
          <Label htmlFor="isNew" className="flex items-center gap-2">
            مضاف حديثاً
            <span style={{ fontSize: 10, background: '#0A1729', color: '#C9A84C', padding: '2px 7px', borderRadius: 4, fontWeight: 700, letterSpacing: 1 }}>NEW</span>
          </Label>
        </div>
      </div>

      <DialogFooter>
        <Button onClick={onSubmit}>{submitLabel}</Button>
      </DialogFooter>
    </div>
  )
}

// ================================================================
// Main Page
// ================================================================
export default function AdminProductsPage() {
  const [products, setProducts] = useState<SupabaseProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<SupabaseProduct | null>(null)
  const [availableFrames, setAvailableFrames] = useState<FramingOption[]>(DEFAULT_FRAMING)
  const [supabaseFrames, setSupabaseFrames] = useState<SupabaseFrame[]>([])
  const [framingManagerOpen, setFramingManagerOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestions>({
    artists: [], artistsAr: [], categories: [], mediums: [], sizes: [], prices: [], bios: [],
  })

  const getInitialFormData = (): ProductFormData => ({
    title: '', titleAr: '', subtitle: '', price: '', oldPrice: '', discountPercentage: '',
    description: '', descriptionAr: '',
    image: '', images: [], newImageUrl: '', newImageFrameId: availableFrames[0]?.id || 'none',
    stock: '', category: '', artist: '', artistAr: '', artistBio: '', artistBioAr: '',
    size: '', sizeAr: '', medium: '', mediumAr: '',
    year: new Date().getFullYear().toString(), featured: false, isNew: false,
    frameColor: 'none', selectedSizeIds: AVAILABLE_SIZES.map(s => s.id), selectedColorIds: [],
    artistInspirationAr: '', paintingStory: '', paintingStoryAr: '',
  })

  const [formData, setFormData] = useState<ProductFormData>(getInitialFormData())

  const fetchFrames = async () => {
    const { data, error } = await supabase.from('framing_options').select('*').order('sort_order', { ascending: true })
    if (error || !data || data.length === 0) {
      setAvailableFrames(DEFAULT_FRAMING); setSupabaseFrames([]); return
    }
    setSupabaseFrames(data)
    const mapped: FramingOption[] = data.filter((f: SupabaseFrame) => f.is_active).map((f: SupabaseFrame) => ({
      id: f.id, name: f.name_en || f.name_ar, nameAr: f.name_ar, priceModifier: f.price_modifier ?? 0,
    }))
    setAvailableFrames(mapped.length > 0 ? mapped : DEFAULT_FRAMING)
  }

  const fetchProducts = async () => {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (error) { toast.error('فشل تحميل المنتجات: ' + error.message); return }
    const prods = data || []
    setProducts(prods)
    const unique = (arr: (string | null | undefined)[]) => [...new Set(arr.filter(Boolean) as string[])].sort()
    setSuggestions({
      artists:    unique(prods.map(p => p.artist)),
      artistsAr:  unique(prods.map(p => p.artist_ar)),
      categories: unique(prods.map(p => p.category_ar || p.category)),
      mediums:    unique(prods.map(p => p.medium_ar || p.medium)),
      sizes:      unique(prods.map(p => p.size_ar || p.size)),
      prices:     unique(prods.map(p => p.old_price?.toString() || p.price?.toString())),
      bios:       unique(prods.map(p => p.artist_bio_ar || p.artist_bio)),
    })
    setLoading(false)
  }

  useEffect(() => { fetchFrames(); fetchProducts() }, [])

  const filteredProducts = products.filter(p =>
    p.title_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.artist_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const resetForm = () => setFormData(getInitialFormData())

  const buildSupabasePayload = () => {
    const availableFrameIds = [...new Set(
      formData.images.map(img => img.frameId).filter(id => id && id !== 'none')
    )]
    return {
      title: formData.title || formData.titleAr,
      title_ar: formData.titleAr,
      subtitle: formData.subtitle.trim() || null,
      price: parseFloat(formData.price),
      old_price: formData.oldPrice ? parseFloat(formData.oldPrice) : null,
      discount_percentage: formData.discountPercentage ? parseFloat(formData.discountPercentage) : null,
      description: formData.description || formData.descriptionAr,
      description_ar: formData.descriptionAr,   // HTML مع كل التنسيق
      image: formData.images[0]?.url || formData.image,
      stock: parseInt(formData.stock) || 0,
      category: formData.category, category_ar: formData.category,
      artist: formData.artist || formData.artistAr, artist_ar: formData.artistAr,
      artist_bio: formData.artistBio || formData.artistBioAr, artist_bio_ar: formData.artistBioAr,
      artist_inspiration_ar: formData.artistInspirationAr,
      painting_story: formData.paintingStory, painting_story_ar: formData.paintingStoryAr,
      size: formData.size || formData.sizeAr, size_ar: formData.sizeAr,
      medium: formData.medium || formData.mediumAr, medium_ar: formData.mediumAr,
      year: parseInt(formData.year) || new Date().getFullYear(),
      featured: formData.featured, is_new: formData.isNew,
      frame_color: formData.frameColor,
      dominant_colors: formData.selectedColorIds,
      available_frame_ids: availableFrameIds,
    }
  }

  const saveProductImages = async (productId: string, images: ImageEntry[]) => {
    if (images.length === 0) return
    await supabase.from('product_images').delete().eq('product_id', productId)
    const { error } = await supabase.from('product_images').insert(
      images.map((entry, index) => ({
        product_id: productId, url: entry.url,
        frame_id: entry.frameId === 'none' ? null : entry.frameId,
        order: index, is_primary: index === 0,
      }))
    )
    if (error) toast.error('تم حفظ المنتج لكن فشل حفظ بعض الصور: ' + error.message)
  }

  const handleAddProduct = async () => {
    if (!formData.titleAr || !formData.price || !formData.category || formData.images.length === 0) {
      toast.error('من فضلك املأ الحقول المطلوبة: الاسم، السعر، التصنيف، وأضف صورة واحدة على الأقل')
      return
    }
    const { data, error } = await supabase.from('products').insert([buildSupabasePayload()]).select('id').single()
    if (error || !data) { toast.error('فشل إضافة المنتج: ' + (error?.message || '')); return }
    await saveProductImages(data.id, formData.images)
    toast.success('تم إضافة المنتج بنجاح!')
    setIsAddDialogOpen(false); resetForm(); fetchProducts()
  }

  const handleEditProduct = async () => {
    if (!editingProduct || !formData.titleAr || !formData.price) {
      toast.error('من فضلك املأ الحقول المطلوبة'); return
    }
    const { error } = await supabase.from('products').update(buildSupabasePayload()).eq('id', editingProduct.id)
    if (error) { toast.error('فشل تحديث المنتج: ' + error.message); return }
    if (formData.images.length > 0) await saveProductImages(editingProduct.id, formData.images)
    toast.success('تم تحديث المنتج بنجاح!')
    setIsEditDialogOpen(false); setEditingProduct(null); resetForm(); fetchProducts()
  }

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) { toast.error('فشل حذف المنتج: ' + error.message); return }
    toast.success('تم حذف المنتج بنجاح!'); fetchProducts()
  }

  const openEditDialog = async (product: SupabaseProduct) => {
    setEditingProduct(product)
    const { data: imgs } = await supabase
      .from('product_images').select('url, frame_id').eq('product_id', product.id).order('order', { ascending: true })
    const galleryImages: ImageEntry[] = imgs && imgs.length > 0
      ? imgs.map((i: any) => ({ url: i.url, frameId: i.frame_id || 'none' }))
      : (product.image ? [{ url: product.image, frameId: 'none' }] : [])
    setFormData({
      title: product.title || '', titleAr: product.title_ar || '',
      subtitle: product.subtitle || '',
      price: product.price?.toString() || '', oldPrice: product.old_price?.toString() || '',
      discountPercentage: product.discount_percentage?.toString() || '',
      description: product.description || '',
      descriptionAr: product.description_ar || '',   // HTML يُحمَّل مباشرة في RichTextEditor
      image: product.image || '', images: galleryImages, newImageUrl: '', newImageFrameId: 'none',
      stock: product.stock?.toString() || '', category: product.category || '',
      artist: product.artist || '', artistAr: product.artist_ar || '',
      artistBio: product.artist_bio || '', artistBioAr: product.artist_bio_ar || '',
      size: product.size || '', sizeAr: product.size_ar || '',
      medium: product.medium || '', mediumAr: product.medium_ar || '',
      year: product.year?.toString() || new Date().getFullYear().toString(),
      featured: product.featured || false, isNew: product.is_new || false,
      frameColor: product.frame_color || 'none',
      selectedSizeIds: AVAILABLE_SIZES.map(s => s.id),
      selectedColorIds: product.dominant_colors || [],
      artistInspirationAr: product.artist_inspiration_ar || '',
      paintingStory: product.painting_story || '',
      paintingStoryAr: product.painting_story_ar || '',
    })
    setIsEditDialogOpen(true)
  }

  const getFrameColor = (frameId: string) => FRAME_COLORS.find(f => f.id === frameId)?.color || 'transparent'
  const getFrameLabel = (frameId: string) => FRAME_COLORS.find(f => f.id === frameId)?.label || 'بدون'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">إدارة المنتجات</h1>
          <p className="text-muted-foreground">{products.length} منتج في المتجر</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Dialog open={framingManagerOpen} onOpenChange={setFramingManagerOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="ml-2 h-4 w-4" />
                إدارة الإطارات ({availableFrames.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Frame className="h-5 w-5 text-primary" /> إدارة خيارات الإطار
                </DialogTitle>
                <DialogDescription>أضف أو عدّل أو احذف أنواع الإطارات — التغييرات هتظهر فوراً في صفحة الشوب</DialogDescription>
              </DialogHeader>
              <FramingManager frames={supabaseFrames} onFramesChange={async () => { await fetchFrames() }} />
            </DialogContent>
          </Dialog>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}><Plus className="ml-2 h-4 w-4" /> إضافة منتج جديد</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>إضافة منتج جديد</DialogTitle>
                <DialogDescription>أدخل بيانات المنتج الجديد</DialogDescription>
              </DialogHeader>
              <ProductForm
                formData={formData} setFormData={setFormData}
                onSubmit={handleAddProduct} submitLabel="إضافة المنتج"
                availableFrames={availableFrames} suggestions={suggestions}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ابحث عن منتج..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-10" />
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" /> قائمة المنتجات</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري تحميل المنتجات...</p>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">الصورة</TableHead>
                    <TableHead>المنتج</TableHead>
                    <TableHead>التصنيف</TableHead>
                    <TableHead>البرواز</TableHead>
                    <TableHead>السعر</TableHead>
                    <TableHead>المخزون</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead className="w-24">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد منتجات</TableCell></TableRow>
                  ) : (
                    filteredProducts.map(product => {
                      const hasDiscount = !!product.old_price && product.old_price > product.price
                      return (
                        <TableRow key={product.id}>
                          <TableCell>
                            <div style={{ display: 'inline-block', border: product.frame_color && product.frame_color !== 'none' ? `4px solid ${getFrameColor(product.frame_color)}` : '1px solid #eee', borderRadius: 2 }}>
                              <div className="relative w-12 h-12 overflow-hidden">
                                <Image src={product.image} alt={product.title_ar} fill className="object-cover" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <p className="font-medium">{product.title_ar}</p>
                            {product.subtitle && <p className="text-xs text-muted-foreground italic">{product.subtitle}</p>}
                            <p className="text-sm text-muted-foreground">{product.artist_ar}</p>
                          </TableCell>
                          <TableCell>{product.category || product.category_ar}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {product.frame_color && product.frame_color !== 'none' ? (
                                <><div style={{ width: 16, height: 16, borderRadius: 3, background: getFrameColor(product.frame_color), border: '1px solid rgba(0,0,0,0.15)', flexShrink: 0 }} /><span className="text-sm">{getFrameLabel(product.frame_color)}</span></>
                              ) : (
                                <span className="text-sm text-muted-foreground">بدون</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex flex-col gap-0.5">
                              {hasDiscount && <span className="text-xs text-muted-foreground line-through">{formatPrice(product.old_price!)}</span>}
                              <div className="flex items-center gap-2">
                                <span>{formatPrice(product.price)}</span>
                                {hasDiscount && product.discount_percentage != null && <Badge style={{ background: '#dc2626', color: '#fff' }}>خصم {product.discount_percentage}%</Badge>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{product.stock}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {product.featured && <Badge className="bg-primary text-primary-foreground w-fit">مميز</Badge>}
                              {product.is_new && <Badge style={{ background: '#0A1729', color: '#C9A84C', border: '1px solid #C9A84C' }} className="w-fit">جديد</Badge>}
                              {product.stock <= 0 && <Badge variant="destructive" className="w-fit">نفذ</Badge>}
                              {product.stock > 0 && product.stock <= 2 && <Badge className="bg-orange-500 text-white w-fit">قليل</Badge>}
                              {product.stock > 2 && !product.featured && !product.is_new && <Badge variant="outline" className="w-fit">متوفر</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" onClick={() => openEditDialog(product)}><Pencil className="h-4 w-4" /></Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
                                    <AlertDialogDescription>سيتم حذف &quot;{product.title_ar}&quot; نهائياً ولا يمكن التراجع.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteProduct(product.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">حذف</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>تعديل المنتج</DialogTitle>
            <DialogDescription>قم بتعديل بيانات المنتج</DialogDescription>
          </DialogHeader>
          <ProductForm
            formData={formData} setFormData={setFormData}
            onSubmit={handleEditProduct} submitLabel="حفظ التغييرات"
            availableFrames={availableFrames} suggestions={suggestions}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
