// lib/colors.ts
// قائمة الألوان الموحّدة المستخدمة في:
// - صفحة الأدمن (اختيار ألوان كل لوحة)
// - صفحة الشوب (فلتر البحث بالألوان)
//
// القيم بتتخزن في عمود products.dominant_colors (text[])

export type PaintingColor = {
  id: string      // القيمة المخزنة في dominant_colors
  label: string    // الاسم المعروض بالعربي
  hex: string     // كود اللون لعرضه كـ swatch
}

export const PAINTING_COLORS: PaintingColor[] = [
  { id: 'red',     label: 'أحمر',     hex: '#E53935' },
  { id: 'blue',    label: 'أزرق',     hex: '#1E88E5' },
  { id: 'green',   label: 'أخضر',     hex: '#43A047' },
  { id: 'yellow',  label: 'أصفر',     hex: '#FBC02D' },
  { id: 'purple',  label: 'بنفسجي',   hex: '#8E24AA' },
  { id: 'orange',  label: 'برتقالي',  hex: '#FB8C00' },
  { id: 'black',   label: 'أسود',     hex: '#212121' },
  { id: 'white',   label: 'أبيض',     hex: '#FAFAFA' },
  { id: 'brown',   label: 'بني',      hex: '#6D4C41' },
  { id: 'gold',    label: 'ذهبي',     hex: '#C9A84C' },
  { id: 'pink',    label: 'وردي',     hex: '#EC407A' },
  { id: 'teal',    label: 'فيروزي',   hex: '#00ACC1' },
  { id: 'gray',    label: 'رمادي',    hex: '#808080' },
  { id: 'beige',   label: 'بيج',      hex: '#F5F5DC' },
  { id: 'silver',  label: 'فضي',      hex: '#C0C0C0' },
  { id: 'navy',    label: 'كحلي',     hex: '#000080' },
  { id: 'burgundy',label: 'عنابي',    hex: '#800020' },
  { id: 'cream',   label: 'كريمي',    hex: '#FFFDD0' },
  { id: 'olive',   label: 'زيتي',     hex: '#808000' },
  { id: 'charcoal',label: 'فحمي',     hex: '#36454F' },
  { id: 'lavender',label: 'لافندر',   hex: '#E6E6FA' }
]

export function getColorById(id: string): PaintingColor | undefined {
  return PAINTING_COLORS.find((c) => c.id === id)
}
