// Types for Fann Home E-commerce Application

export interface User {
  id: string
  email: string
  name: string
  role: 'admin' | 'customer'
  createdAt: string
  loyaltyPoints: number
  loyaltyTier: LoyaltyTier
  totalSpent: number
}

export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum'

export const LOYALTY_TIERS: Record<LoyaltyTier, { nameAr: string; minPoints: number; pointsMultiplier: number; color: string }> = {
  bronze: { nameAr: 'برونزي', minPoints: 0, pointsMultiplier: 1, color: 'bg-amber-600' },
  silver: { nameAr: 'فضي', minPoints: 1000, pointsMultiplier: 1.5, color: 'bg-gray-400' },
  gold: { nameAr: 'ذهبي', minPoints: 5000, pointsMultiplier: 2, color: 'bg-yellow-500' },
  platinum: { nameAr: 'بلاتيني', minPoints: 15000, pointsMultiplier: 3, color: 'bg-purple-600' },
}

export interface Product {
  name: any
  id: string
  title: string
  titleAr: string
  price: number
  description: string
  descriptionAr: string
  image: string
  stock: number
  category: string
  categoryAr: string
  artist: string
  artistAr: string
  artistBio: string
  artistBioAr: string
  artistInspiration?: string
  artistInspirationAr?: string
  paintingStory?: string
  paintingStoryAr?: string
  size: string
  sizeAr: string
  medium: string
  mediumAr: string
  year: number
  featured: boolean
  createdAt: string
  dominantColors: string[]
  availableSizes: ProductSize[]
  framingOptions: FramingOption[]
}

export interface ProductSize {
  id: string
  dimensions: string
  dimensionsAr: string
  priceModifier: number
}

export interface FramingOption {
  id: string
  name: string
  nameAr: string
  priceModifier: number
}

export interface CartItem {
  product: Product
  quantity: number
  selectedSize?: ProductSize
  selectedFrame?: FramingOption
  customPrice?: number
}

export interface OrderItem {
  productId: string
  productTitle: string
  productImage: string
  quantity: number
  price: number
  selectedSize?: string
  selectedFrame?: string
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
export type PaymentMethodType = 'card' | 'wallet' | 'cod'

export interface PaymentDetails {
  method: PaymentMethodType
  methodAr: string
  transactionId?: string
  cardLast4?: string
  cardBrand?: string
  walletProvider?: string
  timestamp?: string
}

export interface GiftOptions {
  isGift: boolean
  giftMessage?: string
  hidePrice: boolean
}

export interface Order {
  id: string
  userId: string
  userName: string
  userEmail: string
  items: OrderItem[]
  totalAmount: number
  subtotal: number
  shippingFee: number
  discount: number
  promoCode?: string
  status: OrderStatus
  shippingAddress: ShippingAddress
  paymentMethod: string
  paymentDetails?: PaymentDetails
  giftOptions?: GiftOptions
  createdAt: string
  updatedAt: string
}

export interface ShippingAddress {
  fullName: string
  phone: string
  alternativePhone?: string
  street: string          // اسم الشارع
  buildingNumber: string  // اسم/رقم المبنى
  floor: string           // الطابق
  landmark: string        // أقرب معلم
  city: string
  governorate: string
  country: string
  postalCode: string
}
export const EGYPTIAN_GOVERNORATES: { id: string; nameAr: string; shippingFee: number }[] = [
  { id: 'cairo', nameAr: 'القاهرة', shippingFee: 50 },
  { id: 'giza', nameAr: 'الجيزة', shippingFee: 50 },
  { id: 'alexandria', nameAr: 'الإسكندرية', shippingFee: 70 },
  { id: 'qalyubia', nameAr: 'القليوبية', shippingFee: 60 },
  { id: 'sharqia', nameAr: 'الشرقية', shippingFee: 70 },
  { id: 'dakahlia', nameAr: 'الدقهلية', shippingFee: 70 },
  { id: 'beheira', nameAr: 'البحيرة', shippingFee: 80 },
  { id: 'monufia', nameAr: 'المنوفية', shippingFee: 65 },
  { id: 'gharbia', nameAr: 'الغربية', shippingFee: 70 },
  { id: 'kafr_el_sheikh', nameAr: 'كفر الشيخ', shippingFee: 80 },
  { id: 'damietta', nameAr: 'دمياط', shippingFee: 75 },
  { id: 'port_said', nameAr: 'بورسعيد', shippingFee: 80 },
  { id: 'ismailia', nameAr: 'الإسماعيلية', shippingFee: 75 },
  { id: 'suez', nameAr: 'السويس', shippingFee: 80 },
  { id: 'north_sinai', nameAr: 'شمال سيناء', shippingFee: 120 },
  { id: 'south_sinai', nameAr: 'جنوب سيناء', shippingFee: 120 },
  { id: 'red_sea', nameAr: 'البحر الأحمر', shippingFee: 100 },
  { id: 'fayoum', nameAr: 'الفيوم', shippingFee: 70 },
  { id: 'beni_suef', nameAr: 'بني سويف', shippingFee: 80 },
  { id: 'minya', nameAr: 'المنيا', shippingFee: 90 },
  { id: 'asyut', nameAr: 'أسيوط', shippingFee: 100 },
  { id: 'sohag', nameAr: 'سوهاج', shippingFee: 100 },
  { id: 'qena', nameAr: 'قنا', shippingFee: 110 },
  { id: 'luxor', nameAr: 'الأقصر', shippingFee: 110 },
  { id: 'aswan', nameAr: 'أسوان', shippingFee: 120 },
  { id: 'new_valley', nameAr: 'الوادي الجديد', shippingFee: 130 },
  { id: 'matrouh', nameAr: 'مطروح', shippingFee: 120 },
]

export interface PromoCode {
  code: string
  discountType: 'percentage' | 'fixed'
  discountValue: number
  minOrderAmount: number
  maxUses: number
  usedCount: number
  expiresAt: string
  isActive: boolean
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface CartState {
  items: CartItem[]
  isOpen: boolean
}

export interface FilterState {
  priceRange: [number, number]
  categories: string[]
  sizes: string[]
  artists: string[]
  colors: string[]
  sortBy: 'price-asc' | 'price-desc' | 'newest' | 'featured'
}

export interface WaitlistEntry {
  id: string
  productId: string
  productTitle: string
  email: string
  phone?: string
  createdAt: string
  notified: boolean
}

export interface AbandonedCart {
  id: string
  userId?: string
  userEmail?: string
  userName?: string
  phone?: string
  items: CartItem[]
  totalAmount: number
  shippingAddress?: Partial<ShippingAddress>
  createdAt: string
  lastUpdated: string
  recovered: boolean
}

export interface ProductReview {
  id: string
  productId: string
  userId: string
  userName: string
  rating: number
  comment: string
  images: string[]
  approved: boolean
  createdAt: string
}

export interface CustomOrderRequest {
  id: string
  userId: string
  userName: string
  userEmail: string
  userPhone: string
  description: string
  referenceImage?: string
  preferredSize: string
  preferredColors: string
  budget: string
  status: 'pending' | 'in_progress' | 'quoted' | 'accepted' | 'completed' | 'rejected'
  adminNotes?: string
  quotedPrice?: number
  createdAt: string
  updatedAt: string
}

export const ORDER_STATUS_AR: Record<OrderStatus, string> = {
  pending: 'بانتظار المراجعة',
  processing: 'قيد التجهيز',
  shipped: 'تم الشحن',
  delivered: 'تم التوصيل',
  cancelled: 'ملغي',
}

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

export const PAYMENT_METHOD_AR: Record<PaymentMethodType, string> = {
  card: 'بطاقة ائتمان',
  wallet: 'محفظة إلكترونية',
  cod: 'دفع عند الاستلام',
}

export const PAYMENT_METHOD_COLORS: Record<PaymentMethodType, string> = {
  card: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  wallet: 'bg-green-100 text-green-800 border-green-300',
  cod: 'bg-gray-100 text-gray-800 border-gray-300',
}

export const CUSTOM_ORDER_STATUS_AR: Record<CustomOrderRequest['status'], string> = {
  pending: 'بانتظار المراجعة',
  in_progress: 'قيد الدراسة',
  quoted: 'تم تقديم عرض سعر',
  accepted: 'تم القبول',
  completed: 'مكتمل',
  rejected: 'مرفوض',
}

export const COLOR_PALETTE = [
  { id: 'gold', nameAr: 'ذهبي', hex: '#D4AF37' },
  { id: 'charcoal', nameAr: 'فحمي', hex: '#36454F' },
  { id: 'cream', nameAr: 'كريمي', hex: '#FFFDD0' },
  { id: 'blue', nameAr: 'أزرق', hex: '#1E40AF' },
  { id: 'green', nameAr: 'أخضر', hex: '#166534' },
  { id: 'red', nameAr: 'أحمر', hex: '#DC2626' },
  { id: 'brown', nameAr: 'بني', hex: '#78350F' },
  { id: 'purple', nameAr: 'بنفسجي', hex: '#7C3AED' },
  { id: 'white', nameAr: 'أبيض', hex: '#FFFFFF' },
  { id: 'black', nameAr: 'أسود', hex: '#000000' },
]

export const DEFAULT_SIZES: ProductSize[] = [
  { id: 'xsmall', dimensions: '30x50 cm', dimensionsAr: '٣٠×٥٠ سم', priceModifier: 0 },
  { id: 'small', dimensions: '50x70 cm', dimensionsAr: '٥٠×٧٠ سم', priceModifier: 100 },
  { id: 'medium', dimensions: '70x100 cm', dimensionsAr: '٧٠×١٠٠ سم', priceModifier: 250 },
  { id: 'large', dimensions: '100x120 cm', dimensionsAr: '١٠٠×١٢٠ سم', priceModifier: 500 },
  { id: 'xlarge', dimensions: '120x150 cm', dimensionsAr: '١٢٠×١٥٠ سم', priceModifier: 750 },
]

// ================================================================
// ✅ الإطارات الافتراضية — الـ fallback لو Supabase مش شغال
// صفحة الشوب هتجيب الإطارات من Supabase مباشرة عبر fetchFramingOptions()
// ================================================================
export const DEFAULT_FRAMING: FramingOption[] = [
  { id: 'none',         name: 'No Frame',     nameAr: 'بدون إطار',  priceModifier: 0   },
  { id: 'black_wood',   name: 'Black Wood',   nameAr: 'خشب أسود',   priceModifier: 50  },
  { id: 'white_wood',   name: 'White Wood',   nameAr: 'خشب أبيض',   priceModifier: 50  },
  { id: 'gold_wood',    name: 'Gold Wood',    nameAr: 'خشب ذهبي',   priceModifier: 100 },
  { id: 'modern_metal', name: 'Modern Metal', nameAr: 'معدن حديث',  priceModifier: 120 },
]

// ================================================================
// ✅ جلب الإطارات من Supabase (للاستخدام في صفحة الشوب والأدمن)
// استخدمها بدل DEFAULT_FRAMING في أي مكان محتاج الإطارات الديناميكية
//
// مثال:
//   const [framingOptions, setFramingOptions] = useState<FramingOption[]>(DEFAULT_FRAMING)
//   useEffect(() => { fetchFramingOptions().then(setFramingOptions) }, [])
// ================================================================
export async function fetchFramingOptions(supabaseClient: any): Promise<FramingOption[]> {
  const { data, error } = await supabaseClient
    .from('framing_options')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error || !data || data.length === 0) return DEFAULT_FRAMING

  return data.map((row: any) => ({
    id: row.id,
    name: row.name_en || row.name_ar,
    nameAr: row.name_ar,
    priceModifier: row.price_modifier ?? 0,
  }))
}

export interface ShippingEvent {
  id: string
  status: string
  description?: string
  date: string
  completed: boolean
}

export interface ShippingTracking {
  courierName?: string
  trackingNumber?: string
  courierPhone?: string
  estimatedDelivery?: string
  events: ShippingEvent[]
}
