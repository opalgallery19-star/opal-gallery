'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { supabase } from '@/lib/supabase'
import type { 
  User, Product, Order, CartItem, OrderStatus, ShippingAddress, OrderItem,
  PromoCode, WaitlistEntry, AbandonedCart, ProductReview, CustomOrderRequest,
  ProductSize, FramingOption, PaymentDetails, GiftOptions, LoyaltyTier
} from './types'
import { 
  initialUsers, initialProducts, initialOrders, initialPromoCodes,
  initialWaitlist, initialAbandonedCarts, initialReviews, initialCustomOrders
} from './mock-data'
import { LOYALTY_TIERS } from './types'

const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

const calculateLoyaltyTier = (points: number): LoyaltyTier => {
  if (points >= LOYALTY_TIERS.platinum.minPoints) return 'platinum'
  if (points >= LOYALTY_TIERS.gold.minPoints) return 'gold'
  if (points >= LOYALTY_TIERS.silver.minPoints) return 'silver'
  return 'bronze'
}

// ✅ هيلبر جديد: بيجيب is_admin من جدول profiles مباشرة من الداتابيز
// ده مصدر الحقيقة الوحيد لصلاحية الأدمن، بدل الاعتماد على إيميل ثابت في الكود
const fetchIsAdminFromProfile = async (userId: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', userId)
    .single()

  if (error || !data) return false
  return data.is_admin === true
}

// ============================================
// Cart Store
// ============================================
interface CartStore {
  items: CartItem[]
  isOpen: boolean
  ownerId: string | null
  setOwner: (userId: string | null) => void
  addItem: (product: Product, quantity?: number, selectedSize?: ProductSize, selectedFrame?: FramingOption) => void
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  updateItemOptions: (productId: string, selectedSize?: ProductSize, selectedFrame?: FramingOption) => void
  clearCart: () => void
  toggleCart: () => void
  openCart: () => void
  closeCart: () => void
  getTotal: () => number
  getItemCount: () => number
  getItemPrice: (item: CartItem) => number
  getBundleDiscount: () => { discount: number; message: string } | null
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      ownerId: null,

      setOwner: (userId) => {
        const currentOwner = get().ownerId
        if (currentOwner !== userId) {
          set({ items: [], ownerId: userId })
        }
      },

      addItem: (product, quantity = 1, selectedSize, selectedFrame) => {
        set(state => {
          const existingItem = state.items.find(item =>
            item.product.id === product.id &&
            item.selectedSize?.id === selectedSize?.id &&
            item.selectedFrame?.id === selectedFrame?.id
          )

          if (existingItem) {
            return {
              items: state.items.map(item =>
                item.product.id === product.id &&
                item.selectedSize?.id === selectedSize?.id &&
                item.selectedFrame?.id === selectedFrame?.id
                  ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock) }
                  : item
              ),
            }
          }

          const basePrice = product.price
          const sizeModifier = selectedSize?.priceModifier || 0
          const frameModifier = selectedFrame?.priceModifier || 0
          const customPrice = basePrice + sizeModifier + frameModifier

          return {
            items: [...state.items, { product, quantity, selectedSize, selectedFrame, customPrice }]
          }
        })
      },

      removeItem: (productId) => {
        set(state => ({ items: state.items.filter(item => item.product.id !== productId) }))
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) { get().removeItem(productId); return }
        set(state => ({
          items: state.items.map(item =>
            item.product.id === productId
              ? { ...item, quantity: Math.min(quantity, item.product.stock) }
              : item
          ),
        }))
      },

      updateItemOptions: (productId, selectedSize, selectedFrame) => {
        set(state => ({
          items: state.items.map(item => {
            if (item.product.id === productId) {
              const basePrice = item.product.price
              const sizeModifier = selectedSize?.priceModifier || item.selectedSize?.priceModifier || 0
              const frameModifier = selectedFrame?.priceModifier || item.selectedFrame?.priceModifier || 0
              return { ...item, selectedSize: selectedSize || item.selectedSize, selectedFrame: selectedFrame || item.selectedFrame, customPrice: basePrice + sizeModifier + frameModifier }
            }
            return item
          }),
        }))
      },

      clearCart: () => set({ items: [] }),
      toggleCart: () => set(state => ({ isOpen: !state.isOpen })),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      getItemPrice: (item) => item.customPrice || item.product.price,

      getTotal: () => {
        const items = get().items
        return items.reduce((total, item) => {
          const price = item.customPrice || item.product.price
          return total + (Number(price) * item.quantity)
        }, 0)
      },

      getItemCount: () => get().items.reduce((count, item) => count + item.quantity, 0),

      getBundleDiscount: () => {
        const items = get().items
        const totalQuantity = items.reduce((count, item) => count + item.quantity, 0)

        if (totalQuantity >= 3) {
          const prices = items.flatMap(item =>
            Array(item.quantity).fill(item.customPrice || item.product.price)
          ).sort((a, b) => a - b)
          const freeItems = Math.floor(totalQuantity / 3)
          const discount = prices.slice(0, freeItems).reduce((sum, p) => sum + p, 0)
          return { discount, message: `اشترِ ٣ واحصل على الأرخص مجاناً! وفّرت ${discount.toLocaleString('ar-EG')} ج.م` }
        }

        if (totalQuantity >= 2) {
          const subtotal = items.reduce((total, item) => {
            const price = item.customPrice || item.product.price
            return total + price * item.quantity
          }, 0)
          const discount = Math.floor(subtotal * 0.15)
          return { discount, message: `خصم ١٥٪ على لوحتين أو أكثر! وفّرت ${discount.toLocaleString('ar-EG')} ج.م` }
        }

        return null
      },
    }),
    {
      name: 'fann-home-cart',
      partialize: (state) => ({ items: state.items, ownerId: state.ownerId }),
    }
  )
)

// ============================================
// Auth Store
// ============================================
interface AuthStore {
  user: User | null
  users: User[]
  isAuthenticated: boolean
  isLoading: boolean
  isHydrated: boolean
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string; needsConfirmation?: boolean }>
  signOut: () => void
  isAdmin: () => boolean
  addLoyaltyPoints: (userId: string, amount: number) => void
  getUserById: (userId: string) => User | undefined
  syncWithSupabase: () => Promise<boolean>
  hydrateFromSupabase: () => Promise<void>
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      users: initialUsers,
      isAuthenticated: false,
      isLoading: false,
      isHydrated: false,

      signIn: async (email, password) => {
        set({ isLoading: true })

        const { data, error } = await supabase.auth.signInWithPassword({ email, password })

        if (data?.user) {
          // ✅ نجيب is_admin الحقيقي من جدول profiles بدل مقارنة الإيميل
          const isAdminFlag = await fetchIsAdminFromProfile(data.user.id)

          const supaUser: User = {
            id: data.user.id,
            email: data.user.email!,
            name: data.user.user_metadata?.full_name || email.split('@')[0],
            role: isAdminFlag ? 'admin' : 'customer',
            createdAt: data.user.created_at,
            loyaltyPoints: 0,
            loyaltyTier: 'bronze',
            totalSpent: 0,
          }
          set({ user: supaUser, isAuthenticated: true, isLoading: false })
          useCartStore.getState().setOwner(supaUser.id)
          return { success: true }
        }

        // ❌ لو الإيميل/الباسورد غلط، Supabase بترجع error هنا.
        // رجّع الخطأ الحقيقي للمستخدم بدل ما تكمل تبص في users المحليين
        // أو الأسوأ — تعمل حساب جديد بدون أي تحقق فعلي من الباسورد.
        set({ isLoading: false })

        if (error) {
          const msg = error.message.toLowerCase()
          if (msg.includes('invalid login credentials')) {
            return { success: false, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' }
          }
          if (msg.includes('email not confirmed')) {
            return { success: false, error: 'يرجى تأكيد بريدك الإلكتروني أولاً' }
          }
          return { success: false, error: 'حدث خطأ في تسجيل الدخول' }
        }

        return { success: false, error: 'حدث خطأ في تسجيل الدخول' }
      },

      // ✅ signUp معدّلة — بتستخدم Supabase وبتبعت إيميل تأكيد
      // وبتكشف الحساب الموجود قبل كده حتى لو Supabase ما رجّعت error
      signUp: async (email, password, name) => {
        set({ isLoading: true })

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })

        set({ isLoading: false })

        // ❶ الحالة الأولى: Supabase رجّعت error واضح (بتحصل لو تأكيد الإيميل متعطّل)
        if (error) {
          const msg = error.message.toLowerCase()
          if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('user already')) {
            return { success: false, error: 'البريد الإلكتروني مسجل مسبقاً' }
          }
          return { success: false, error: 'حدث خطأ في إنشاء الحساب' }
        }

        // ❷ الحالة الثانية (الأكثر شيوعاً): تأكيد الإيميل مفعّل،
        // Supabase ما بترجع error لأسباب أمان، لكن بترجع user
        // بـ identities array فاضية لو الإيميل مسجل قبل كده فعلاً
        if (data.user && data.user.identities && data.user.identities.length === 0) {
          return { success: false, error: 'البريد الإلكتروني مسجل مسبقاً' }
        }

        // ✅ لو Supabase محتاج تأكيد إيميل، مش هيرجع session فوراً
        if (data.session === null) {
          return { success: true, needsConfirmation: true }
        }

        // ✅ لو مش محتاج تأكيد (dev mode)، سجّل دخوله فوراً
        if (data.user) {
          // ✅ حساب جديد لسه مالوش صف في profiles ممكن يكون هيتعمل بـ trigger،
          // فمن المنطقي إنه مش أدمن بشكل افتراضي دايماً
          const isAdminFlag = await fetchIsAdminFromProfile(data.user.id)

          const newUser: User = {
            id: data.user.id,
            email: data.user.email!,
            name,
            role: isAdminFlag ? 'admin' : 'customer',
            createdAt: data.user.created_at,
            loyaltyPoints: 100,
            loyaltyTier: 'bronze',
            totalSpent: 0,
          }
          set(state => ({
            users: [...state.users, newUser],
            user: newUser,
            isAuthenticated: true,
          }))
          useCartStore.getState().setOwner(newUser.id)
        }

        return { success: true }
      },

      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, isAuthenticated: false })
        useCartStore.getState().setOwner(null)
      },

      // ✅ isAdmin بقت بتقرا role اللي اتحسب فعلياً من profiles.is_admin
      // (اتحدد وقت signIn / syncWithSupabase / hydrateFromSupabase)
      // بدل ما تقارن الإيميل بقيمة ثابتة في الكود
      isAdmin: () => {
        const { user } = get()
        return user?.role === 'admin'
      },

      addLoyaltyPoints: (userId, amount) => {
        set(state => {
          const updatedUsers = state.users.map(u => {
            if (u.id === userId) {
              const pointsToAdd = Math.floor(amount / 10)
              const newPoints = u.loyaltyPoints + pointsToAdd
              const newTotalSpent = u.totalSpent + amount
              return { ...u, loyaltyPoints: newPoints, loyaltyTier: calculateLoyaltyTier(newPoints), totalSpent: newTotalSpent }
            }
            return u
          })
          const updatedUser = state.user && state.user.id === userId
            ? updatedUsers.find(u => u.id === userId) || state.user
            : state.user
          return { users: updatedUsers, user: updatedUser }
        })
      },

      getUserById: (userId) => get().users.find(u => u.id === userId),

      syncWithSupabase: async () => {
        // getSession بتقرا من localStorage (سريعة ومبتعملش طلب شبكة)
        // بدل getUser اللي كانت بتستنى السيرفر وبتمسك قفل الـ auth
        let user: any = null
        try {
          const { data: { session } } = await supabase.auth.getSession()
          user = session?.user ?? null
        } catch {
          user = null
        }
        if (user) {
          // ✅ نجيب is_admin الحقيقي من جدول profiles
          const isAdminFlag = await fetchIsAdminFromProfile(user.id)

          const syncedUser: User = {
            id: user.id,
            email: user.email!,
            name: user.user_metadata?.full_name || user.user_metadata?.name || user.email!.split('@')[0],
            role: isAdminFlag ? 'admin' : 'customer',
            createdAt: user.created_at,
            loyaltyPoints: 0,
            loyaltyTier: 'bronze',
            totalSpent: 0,
          }
          set({ user: syncedUser, isAuthenticated: true })
          useCartStore.getState().setOwner(syncedUser.id)
          return true
        }
        return false
      },

      hydrateFromSupabase: async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession()
          if (session?.user) {
            // ✅ نجيب is_admin الحقيقي من جدول profiles
            const isAdminFlag = await fetchIsAdminFromProfile(session.user.id)

            const sessionUser: User = {
              id: session.user.id,
              email: session.user.email!,
              name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email!.split('@')[0],
              role: isAdminFlag ? 'admin' : 'customer',
              createdAt: session.user.created_at,
              loyaltyPoints: get().user?.loyaltyPoints ?? 0,
              loyaltyTier: get().user?.loyaltyTier ?? 'bronze',
              totalSpent: get().user?.totalSpent ?? 0,
            }
            set({ user: sessionUser, isAuthenticated: true, isHydrated: true })
            useCartStore.getState().setOwner(sessionUser.id)
            return
          }
          set({ isHydrated: true })
        } catch {
          set({ isHydrated: true })
        }
      },
    }),
    {
      name: 'fann-home-auth',
      partialize: (state) => ({ user: state.user, users: state.users, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => () => {
        useAuthStore.getState().hydrateFromSupabase()
      },
    }
  )
)

if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      // مؤجّل عشان ماننفذش طلبات Supabase جوه الكولباك (deadlock)
      setTimeout(() => { useAuthStore.getState().hydrateFromSupabase() }, 0)
    }
    if (event === 'SIGNED_OUT') {
      useAuthStore.setState({ user: null, isAuthenticated: false })
      useCartStore.getState().setOwner(null)
    }
  })
}

// ============================================
// Products Store
// ============================================
interface ProductsStore {
  products: Product[]
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void
  updateProduct: (id: string, updates: Partial<Product>) => void
  deleteProduct: (id: string) => void
  getProduct: (id: string) => Product | undefined
  getFeaturedProducts: () => Product[]
  reduceStock: (id: string, quantity: number) => boolean
  getProductsByColor: (colorId: string) => Product[]
}

export const useProductsStore = create<ProductsStore>()(
  persist(
    (set, get) => ({
      products: initialProducts,

      addProduct: (product) => {
        const newProduct: Product = { ...product, id: generateId(), createdAt: new Date().toISOString() }
        set(state => ({ products: [...state.products, newProduct] }))
      },

      updateProduct: (id, updates) => {
        set(state => ({ products: state.products.map(p => p.id === id ? { ...p, ...updates } : p) }))
      },

      deleteProduct: (id) => {
        set(state => ({ products: state.products.filter(p => p.id !== id) }))
      },

      getProduct: (id) => get().products.find(p => p.id === id),
      getFeaturedProducts: () => get().products.filter(p => p.featured),

      reduceStock: (id, quantity) => {
        const product = get().products.find(p => p.id === id)
        if (!product || product.stock < quantity) return false
        set(state => ({ products: state.products.map(p => p.id === id ? { ...p, stock: p.stock - quantity } : p) }))
        return true
      },

      getProductsByColor: (colorId) => get().products.filter(p => p.dominantColors.includes(colorId)),
    }),
    { name: 'fann-home-products' }
  )
)

// ============================================
// Orders Store
// ============================================
interface OrdersStore {
  orders: Order[]
  createOrder: (
    userId: string, userName: string, userEmail: string, items: CartItem[],
    shippingAddress: ShippingAddress, paymentMethod: string, paymentDetails?: PaymentDetails,
    giftOptions?: GiftOptions, shippingFee?: number, discount?: number, promoCode?: string
  ) => Order
  updateOrderStatus: (orderId: string, status: OrderStatus) => void
  getUserOrders: (userId: string) => Order[]
  getAllOrders: () => Order[]
  getOrderById: (orderId: string) => Order | undefined
  getTotalSales: (startDate?: Date, endDate?: Date) => number
  getOrdersCount: (startDate?: Date, endDate?: Date) => number
  getOrdersByDateRange: (startDate: Date, endDate: Date) => Order[]
}

export const useOrdersStore = create<OrdersStore>()(
  persist(
    (set, get) => ({
      orders: initialOrders,

      createOrder: (userId, userName, userEmail, items, shippingAddress, paymentMethod, paymentDetails, giftOptions, shippingFee = 0, discount = 0, promoCode) => {
        const orderItems: OrderItem[] = items.map(item => ({
          productId: item.product.id,
          productTitle: item.product.titleAr,
          productImage: item.product.image,
          quantity: item.quantity,
          price: item.customPrice || item.product.price,
          selectedSize: item.selectedSize?.dimensionsAr,
          selectedFrame: item.selectedFrame?.nameAr,
        }))

        const subtotal = items.reduce((total, item) => {
          const price = item.customPrice || item.product.price
          return total + price * item.quantity
        }, 0)

        const newOrder: Order = {
          id: generateId(), userId, userName, userEmail, items: orderItems,
          subtotal, shippingFee, discount, promoCode,
          totalAmount: subtotal + shippingFee - discount,
          status: 'pending', shippingAddress, paymentMethod, paymentDetails, giftOptions,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        }

        set(state => ({ orders: [...state.orders, newOrder] }))
        return newOrder
      },

      updateOrderStatus: (orderId, status) => {
        set(state => ({
          orders: state.orders.map(order =>
            order.id === orderId ? { ...order, status, updatedAt: new Date().toISOString() } : order
          ),
        }))
      },

      getUserOrders: (userId) => get().orders.filter(order => order.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getAllOrders: () => get().orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getOrderById: (orderId) => get().orders.find(order => order.id === orderId),

      getOrdersByDateRange: (startDate, endDate) => {
        return get().orders.filter(order => {
          const orderDate = new Date(order.createdAt)
          return orderDate >= startDate && orderDate <= endDate
        }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      },

      getTotalSales: (startDate, endDate) => {
        let orders = get().orders.filter(o => o.status !== 'cancelled')
        if (startDate && endDate) {
          orders = orders.filter(order => {
            const orderDate = new Date(order.createdAt)
            return orderDate >= startDate && orderDate <= endDate
          })
        }
        return orders.reduce((total, order) => total + order.totalAmount, 0)
      },

      getOrdersCount: (startDate, endDate) => {
        let orders = get().orders
        if (startDate && endDate) {
          orders = orders.filter(order => {
            const orderDate = new Date(order.createdAt)
            return orderDate >= startDate && orderDate <= endDate
          })
        }
        return orders.length
      },
    }),
    { name: 'fann-home-orders' }
  )
)

// ============================================
// Promo Codes Store
// ============================================
interface PromoCodesStore {
  promoCodes: PromoCode[]
  validatePromoCode: (code: string, orderAmount: number) => { valid: boolean; discount: number; error?: string }
  usePromoCode: (code: string) => void
  addPromoCode: (promoCode: Omit<PromoCode, 'usedCount'>) => void
  updatePromoCode: (code: string, updates: Partial<PromoCode>) => void
  deletePromoCode: (code: string) => void
}

export const usePromoCodesStore = create<PromoCodesStore>()(
  persist(
    (set, get) => ({
      promoCodes: initialPromoCodes,

      validatePromoCode: (code, orderAmount) => {
        const promo = get().promoCodes.find(p => p.code.toUpperCase() === code.toUpperCase())
        if (!promo) return { valid: false, discount: 0, error: 'كود الخصم غير صحيح' }
        if (!promo.isActive) return { valid: false, discount: 0, error: 'كود الخصم غير فعال' }
        if (new Date(promo.expiresAt) < new Date()) return { valid: false, discount: 0, error: 'كود الخصم منتهي الصلاحية' }
        if (promo.usedCount >= promo.maxUses) return { valid: false, discount: 0, error: 'تم استخدام كود الخصم بالحد الأقصى' }
        if (orderAmount < promo.minOrderAmount) return { valid: false, discount: 0, error: `الحد الأدنى للطلب ${promo.minOrderAmount.toLocaleString('ar-EG')} ج.م` }
        const discount = promo.discountType === 'percentage'
          ? Math.floor(orderAmount * (promo.discountValue / 100))
          : promo.discountValue
        return { valid: true, discount }
      },

      usePromoCode: (code) => {
        set(state => ({
          promoCodes: state.promoCodes.map(p =>
            p.code.toUpperCase() === code.toUpperCase() ? { ...p, usedCount: p.usedCount + 1 } : p
          ),
        }))
      },

      addPromoCode: (promoCode) => {
        set(state => ({ promoCodes: [...state.promoCodes, { ...promoCode, usedCount: 0 }] }))
      },

      updatePromoCode: (code, updates) => {
        set(state => ({ promoCodes: state.promoCodes.map(p => p.code === code ? { ...p, ...updates } : p) }))
      },

      deletePromoCode: (code) => {
        set(state => ({ promoCodes: state.promoCodes.filter(p => p.code !== code) }))
      },
    }),
    { name: 'fann-home-promo-codes' }
  )
)

// ============================================
// Waitlist Store
// ============================================
interface WaitlistStore {
  entries: WaitlistEntry[]
  addToWaitlist: (productId: string, productTitle: string, email: string, phone?: string) => void
  getWaitlistByProduct: (productId: string) => WaitlistEntry[]
  getAllWaitlist: () => WaitlistEntry[]
  markAsNotified: (id: string) => void
  removeFromWaitlist: (id: string) => void
}

export const useWaitlistStore = create<WaitlistStore>()(
  persist(
    (set, get) => ({
      entries: initialWaitlist,

      addToWaitlist: (productId, productTitle, email, phone) => {
        const existing = get().entries.find(e =>
          e.productId === productId && e.email.toLowerCase() === email.toLowerCase()
        )
        if (existing) return
        const newEntry: WaitlistEntry = {
          id: generateId(), productId, productTitle,
          email: email.toLowerCase(), phone,
          createdAt: new Date().toISOString(), notified: false,
        }
        set(state => ({ entries: [...state.entries, newEntry] }))
      },

      getWaitlistByProduct: (productId) => get().entries.filter(e => e.productId === productId),
      getAllWaitlist: () => get().entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      markAsNotified: (id) => {
        set(state => ({ entries: state.entries.map(e => e.id === id ? { ...e, notified: true } : e) }))
      },
      removeFromWaitlist: (id) => {
        set(state => ({ entries: state.entries.filter(e => e.id !== id) }))
      },
    }),
    { name: 'fann-home-waitlist' }
  )
)

// ============================================
// Abandoned Carts Store
// ============================================
interface AbandonedCartsStore {
  carts: AbandonedCart[]
  saveAbandonedCart: (cart: Omit<AbandonedCart, 'id' | 'createdAt' | 'lastUpdated' | 'recovered'>) => void
  getAllAbandonedCarts: () => AbandonedCart[]
  markAsRecovered: (id: string) => void
  deleteAbandonedCart: (id: string) => void
}

export const useAbandonedCartsStore = create<AbandonedCartsStore>()(
  persist(
    (set, get) => ({
      carts: initialAbandonedCarts,

      saveAbandonedCart: (cart) => {
        const existing = get().carts.find(c => c.userEmail?.toLowerCase() === cart.userEmail?.toLowerCase())
        if (existing) {
          set(state => ({
            carts: state.carts.map(c =>
              c.id === existing.id ? { ...c, ...cart, lastUpdated: new Date().toISOString() } : c
            ),
          }))
        } else {
          const newCart: AbandonedCart = {
            ...cart, id: generateId(),
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            recovered: false,
          }
          set(state => ({ carts: [...state.carts, newCart] }))
        }
      },

      getAllAbandonedCarts: () => get().carts.filter(c => !c.recovered).sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()),
      markAsRecovered: (id) => {
        set(state => ({ carts: state.carts.map(c => c.id === id ? { ...c, recovered: true } : c) }))
      },
      deleteAbandonedCart: (id) => {
        set(state => ({ carts: state.carts.filter(c => c.id !== id) }))
      },
    }),
    { name: 'fann-home-abandoned-carts' }
  )
)

// ============================================
// Reviews Store
// ============================================
interface ReviewsStore {
  reviews: ProductReview[]
  addReview: (review: Omit<ProductReview, 'id' | 'createdAt' | 'approved'>) => void
  getProductReviews: (productId: string, approvedOnly?: boolean) => ProductReview[]
  getAllReviews: () => ProductReview[]
  getPendingReviews: () => ProductReview[]
  approveReview: (id: string) => void
  rejectReview: (id: string) => void
  getAverageRating: (productId: string) => number
}

export const useReviewsStore = create<ReviewsStore>()(
  persist(
    (set, get) => ({
      reviews: initialReviews,

      addReview: (review) => {
        const newReview: ProductReview = {
          ...review, id: generateId(),
          createdAt: new Date().toISOString(), approved: false,
        }
        set(state => ({ reviews: [...state.reviews, newReview] }))
      },

      getProductReviews: (productId, approvedOnly = true) => {
        return get().reviews.filter(r =>
          r.productId === productId && (!approvedOnly || r.approved)
        ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      },

      getAllReviews: () => get().reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getPendingReviews: () => get().reviews.filter(r => !r.approved).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

      approveReview: (id) => {
        set(state => ({ reviews: state.reviews.map(r => r.id === id ? { ...r, approved: true } : r) }))
      },
      rejectReview: (id) => {
        set(state => ({ reviews: state.reviews.filter(r => r.id !== id) }))
      },

      getAverageRating: (productId) => {
        const productReviews = get().reviews.filter(r => r.productId === productId && r.approved)
        if (productReviews.length === 0) return 0
        return productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
      },
    }),
    { name: 'fann-home-reviews' }
  )
)

// ============================================
// Custom Orders Store
// ============================================
interface CustomOrdersStore {
  orders: CustomOrderRequest[]
  createCustomOrder: (order: Omit<CustomOrderRequest, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => CustomOrderRequest
  getAllCustomOrders: () => CustomOrderRequest[]
  getUserCustomOrders: (userId: string) => CustomOrderRequest[]
  updateCustomOrderStatus: (id: string, status: CustomOrderRequest['status'], adminNotes?: string, quotedPrice?: number) => void
}

export const useCustomOrdersStore = create<CustomOrdersStore>()(
  persist(
    (set, get) => ({
      orders: initialCustomOrders,

      createCustomOrder: (order) => {
        const newOrder: CustomOrderRequest = {
          ...order, id: generateId(), status: 'pending',
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        }
        set(state => ({ orders: [...state.orders, newOrder] }))
        return newOrder
      },

      getAllCustomOrders: () => get().orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      getUserCustomOrders: (userId) => get().orders.filter(o => o.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

      updateCustomOrderStatus: (id, status, adminNotes, quotedPrice) => {
        set(state => ({
          orders: state.orders.map(o =>
            o.id === id ? { ...o, status, adminNotes: adminNotes || o.adminNotes, quotedPrice: quotedPrice || o.quotedPrice, updatedAt: new Date().toISOString() } : o
          ),
        }))
      },
    }),
    { name: 'opal-gallery-custom-orders' }
  )
)
