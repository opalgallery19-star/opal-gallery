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

// Admin email constant
const ADMIN_EMAIL = 'zeyadekramy4@gmail.com'

// Generate unique IDs
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

// Calculate loyalty tier based on points
const calculateLoyaltyTier = (points: number): LoyaltyTier => {
  if (points >= LOYALTY_TIERS.platinum.minPoints) return 'platinum'
  if (points >= LOYALTY_TIERS.gold.minPoints) return 'gold'
  if (points >= LOYALTY_TIERS.silver.minPoints) return 'silver'
  return 'bronze'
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
            items: [...state.items, {
              product,
              quantity,
              selectedSize,
              selectedFrame,
              customPrice
            }]
          }
        })
      },

      removeItem: (productId) => {
        set(state => ({
          items: state.items.filter(item => item.product.id !== productId),
        }))
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }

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
              return {
                ...item,
                selectedSize: selectedSize || item.selectedSize,
                selectedFrame: selectedFrame || item.selectedFrame,
                customPrice: basePrice + sizeModifier + frameModifier,
              }
            }
            return item
          }),
        }))
      },

      clearCart: () => set({ items: [] }),

      toggleCart: () => set(state => ({ isOpen: !state.isOpen })),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      getItemPrice: (item) => {
        return item.customPrice || item.product.price
      },

      getTotal: () => {
        const items = get().items
        const subtotal = items.reduce((total, item) => {
          const price = item.customPrice || item.product.price
          return total + (Number(price) * item.quantity)
        }, 0)
        return subtotal
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0)
      },

      getBundleDiscount: () => {
        const items = get().items
        const totalQuantity = items.reduce((count, item) => count + item.quantity, 0)

        if (totalQuantity >= 3) {
          const prices = items.flatMap(item =>
            Array(item.quantity).fill(item.customPrice || item.product.price)
          ).sort((a, b) => a - b)

          const freeItems = Math.floor(totalQuantity / 3)
          const discount = prices.slice(0, freeItems).reduce((sum, p) => sum + p, 0)

          return {
            discount,
            message: `اشترِ ٣ واحصل على الأرخص مجاناً! وفّرت ${discount.toLocaleString('ar-EG')} ج.م`
          }
        }

        if (totalQuantity >= 2) {
          const subtotal = items.reduce((total, item) => {
            const price = item.customPrice || item.product.price
            return total + price * item.quantity
          }, 0)
          const discount = Math.floor(subtotal * 0.15)

          return {
            discount,
            message: `خصم ١٥٪ على لوحتين أو أكثر! وفّرت ${discount.toLocaleString('ar-EG')} ج.م`
          }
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
  // ✅ جديد: بيبقى true بس بعد ما الـ store يخلص يقرأ من localStorage + يتأكد من Supabase
  // أي صفحة بتعمل redirect بناءً على تسجيل الدخول، لازم تستنى isHydrated=true الأول
  isHydrated: boolean
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signUp: (email: string, password: string, name: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => void
  isAdmin: () => boolean
  addLoyaltyPoints: (userId: string, amount: number) => void
  getUserById: (userId: string) => User | undefined
  syncWithSupabase: () => Promise<boolean>
  // ✅ دالة جديدة: تتنفذ مرة واحدة عند تحميل التطبيق، تتأكد من الـ session الحقيقية في Supabase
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
          const supaUser: User = {
            id: data.user.id,
            email: data.user.email!,
            name: data.user.user_metadata?.full_name || email.split('@')[0],
            role: email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
            createdAt: data.user.created_at,
            loyaltyPoints: 0,
            loyaltyTier: 'bronze',
            totalSpent: 0,
          }
          set({ user: supaUser, isAuthenticated: true, isLoading: false })
          useCartStore.getState().setOwner(supaUser.id)
          return { success: true }
        }

        const { users } = get()
        const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase())

        if (existingUser) {
          set({ user: existingUser, isAuthenticated: true, isLoading: false })
          useCartStore.getState().setOwner(existingUser.id)
          return { success: true }
        }

        const newUser: User = {
          id: generateId(),
          email: email.toLowerCase(),
          name: email.split('@')[0],
          role: email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
          createdAt: new Date().toISOString(),
          loyaltyPoints: 0,
          loyaltyTier: 'bronze',
          totalSpent: 0,
        }

        set(state => ({
          users: [...state.users, newUser],
          user: newUser,
          isAuthenticated: true,
          isLoading: false,
        }))
        useCartStore.getState().setOwner(newUser.id)

        return { success: true }
      },

      signUp: async (email, password, name) => {
        set({ isLoading: true })
        await new Promise(resolve => setTimeout(resolve, 500))

        const { users } = get()
        const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase())

        if (existingUser) {
          set({ isLoading: false })
          return { success: false, error: 'البريد الإلكتروني مسجل مسبقاً' }
        }

        const newUser: User = {
          id: generateId(),
          email: email.toLowerCase(),
          name,
          role: email.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
          createdAt: new Date().toISOString(),
          loyaltyPoints: 100,
          loyaltyTier: 'bronze',
          totalSpent: 0,
        }

        set(state => ({
          users: [...state.users, newUser],
          user: newUser,
          isAuthenticated: true,
          isLoading: false,
        }))
        useCartStore.getState().setOwner(newUser.id)

        return { success: true }
      },

      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, isAuthenticated: false })
        useCartStore.getState().setOwner(null)
      },

      isAdmin: () => {
        const { user } = get()
        return user?.email.toLowerCase() === ADMIN_EMAIL
      },

      addLoyaltyPoints: (userId, amount) => {
        set(state => {
          const updatedUsers = state.users.map(u => {
            if (u.id === userId) {
              const pointsToAdd = Math.floor(amount / 10)
              const newPoints = u.loyaltyPoints + pointsToAdd
              const newTotalSpent = u.totalSpent + amount
              return {
                ...u,
                loyaltyPoints: newPoints,
                loyaltyTier: calculateLoyaltyTier(newPoints),
                totalSpent: newTotalSpent,
              }
            }
            return u
          })
          const updatedUser = state.user && state.user.id === userId
            ? updatedUsers.find(u => u.id === userId) || state.user
            : state.user
          return { users: updatedUsers, user: updatedUser }
        })
      },

      getUserById: (userId) => {
        return get().users.find(u => u.id === userId)
      },

      syncWithSupabase: async () => {
        const { data: { user } } = await supabase.auth.getUser()

        if (user) {
          const syncedUser: User = {
            id: user.id,
            email: user.email!,
            name: user.user_metadata?.full_name || user.user_metadata?.name || user.email!.split('@')[0],
            role: user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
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

      // ✅ جديد: بتتنفذ مرة واحدة عند تحميل التطبيق (تلقائيًا بعد rehydrate من localStorage)
      // بتستخدم getSession (بتقرأ من التخزين المحلي بدون طلب شبكة، فهي سريعة)
      // وفي النهاية بتظبط isHydrated=true بغض النظر عن النتيجة، عشان الصفحات تعرف إنها تقدر تتحقق دلوقتي بأمان
      hydrateFromSupabase: async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession()

          if (session?.user) {
            const sessionUser: User = {
              id: session.user.id,
              email: session.user.email!,
              name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email!.split('@')[0],
              role: session.user.email?.toLowerCase() === ADMIN_EMAIL ? 'admin' : 'customer',
              createdAt: session.user.created_at,
              loyaltyPoints: get().user?.loyaltyPoints ?? 0,
              loyaltyTier: get().user?.loyaltyTier ?? 'bronze',
              totalSpent: get().user?.totalSpent ?? 0,
            }
            set({ user: sessionUser, isAuthenticated: true, isHydrated: true })
            useCartStore.getState().setOwner(sessionUser.id)
            return
          }

          // مفيش session حقيقية في Supabase — سيب حالة الـ mock user (لو موجودة) كما هي
          // وعلّم إن الـ hydration خلص في كل الحالات
          set({ isHydrated: true })
        } catch {
          set({ isHydrated: true })
        }
      },
    }),
    {
      name: 'fann-home-auth',
      partialize: (state) => ({ user: state.user, users: state.users, isAuthenticated: state.isAuthenticated }),
      // ✅ بعد ما Zustand يخلص يقرأ القيم القديمة من localStorage، نبدأ التحقق الحقيقي من Supabase
      onRehydrateStorage: () => () => {
        useAuthStore.getState().hydrateFromSupabase()
      },
    }
  )
)

// ✅ Listener عالمي: لو الـ session اتغيّرت (تسجيل دخول جوجل، تجديد توكن، خروج من تاب تاني...)
// بيحصل تحديث فوري للـ store من غير الحاجة لـ refresh يدوي
if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user) {
      useAuthStore.getState().hydrateFromSupabase()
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
        const newProduct: Product = {
          ...product,
          id: generateId(),
          createdAt: new Date().toISOString(),
        }
        set(state => ({ products: [...state.products, newProduct] }))
      },

      updateProduct: (id, updates) => {
        set(state => ({
          products: state.products.map(p =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }))
      },

      deleteProduct: (id) => {
        set(state => ({
          products: state.products.filter(p => p.id !== id),
        }))
      },

      getProduct: (id) => {
        return get().products.find(p => p.id === id)
      },

      getFeaturedProducts: () => {
        return get().products.filter(p => p.featured)
      },

      reduceStock: (id, quantity) => {
        const product = get().products.find(p => p.id === id)
        if (!product || product.stock < quantity) return false

        set(state => ({
          products: state.products.map(p =>
            p.id === id ? { ...p, stock: p.stock - quantity } : p
          ),
        }))
        return true
      },

      getProductsByColor: (colorId) => {
        return get().products.filter(p => p.dominantColors.includes(colorId))
      },
    }),
    {
      name: 'fann-home-products',
    }
  )
)

// ============================================
// Orders Store
// ============================================
interface OrdersStore {
  orders: Order[]
  createOrder: (
    userId: string,
    userName: string,
    userEmail: string,
    items: CartItem[],
    shippingAddress: ShippingAddress,
    paymentMethod: string,
    paymentDetails?: PaymentDetails,
    giftOptions?: GiftOptions,
    shippingFee?: number,
    discount?: number,
    promoCode?: string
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

        const totalAmount = subtotal + shippingFee - discount

        const newOrder: Order = {
          id: generateId(),
          userId,
          userName,
          userEmail,
          items: orderItems,
          subtotal,
          shippingFee,
          discount,
          promoCode,
          totalAmount,
          status: 'pending',
          shippingAddress,
          paymentMethod,
          paymentDetails,
          giftOptions,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        set(state => ({ orders: [...state.orders, newOrder] }))
        return newOrder
      },

      updateOrderStatus: (orderId, status) => {
        set(state => ({
          orders: state.orders.map(order =>
            order.id === orderId
              ? { ...order, status, updatedAt: new Date().toISOString() }
              : order
          ),
        }))
      },

      getUserOrders: (userId) => {
        return get().orders.filter(order => order.userId === userId).sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      getAllOrders: () => {
        return get().orders.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      getOrderById: (orderId) => {
        return get().orders.find(order => order.id === orderId)
      },

      getOrdersByDateRange: (startDate, endDate) => {
        return get().orders.filter(order => {
          const orderDate = new Date(order.createdAt)
          return orderDate >= startDate && orderDate <= endDate
        }).sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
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
    {
      name: 'fann-home-orders',
    }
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
            p.code.toUpperCase() === code.toUpperCase()
              ? { ...p, usedCount: p.usedCount + 1 }
              : p
          ),
        }))
      },

      addPromoCode: (promoCode) => {
        set(state => ({
          promoCodes: [...state.promoCodes, { ...promoCode, usedCount: 0 }],
        }))
      },

      updatePromoCode: (code, updates) => {
        set(state => ({
          promoCodes: state.promoCodes.map(p =>
            p.code === code ? { ...p, ...updates } : p
          ),
        }))
      },

      deletePromoCode: (code) => {
        set(state => ({
          promoCodes: state.promoCodes.filter(p => p.code !== code),
        }))
      },
    }),
    {
      name: 'fann-home-promo-codes',
    }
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
          id: generateId(),
          productId,
          productTitle,
          email: email.toLowerCase(),
          phone,
          createdAt: new Date().toISOString(),
          notified: false,
        }
        set(state => ({ entries: [...state.entries, newEntry] }))
      },

      getWaitlistByProduct: (productId) => {
        return get().entries.filter(e => e.productId === productId)
      },

      getAllWaitlist: () => {
        return get().entries.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      markAsNotified: (id) => {
        set(state => ({
          entries: state.entries.map(e =>
            e.id === id ? { ...e, notified: true } : e
          ),
        }))
      },

      removeFromWaitlist: (id) => {
        set(state => ({
          entries: state.entries.filter(e => e.id !== id),
        }))
      },
    }),
    {
      name: 'fann-home-waitlist',
    }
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
        const existing = get().carts.find(c =>
          c.userEmail?.toLowerCase() === cart.userEmail?.toLowerCase()
        )

        if (existing) {
          set(state => ({
            carts: state.carts.map(c =>
              c.id === existing.id
                ? { ...c, ...cart, lastUpdated: new Date().toISOString() }
                : c
            ),
          }))
        } else {
          const newCart: AbandonedCart = {
            ...cart,
            id: generateId(),
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            recovered: false,
          }
          set(state => ({ carts: [...state.carts, newCart] }))
        }
      },

      getAllAbandonedCarts: () => {
        return get().carts.filter(c => !c.recovered).sort((a, b) =>
          new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
        )
      },

      markAsRecovered: (id) => {
        set(state => ({
          carts: state.carts.map(c =>
            c.id === id ? { ...c, recovered: true } : c
          ),
        }))
      },

      deleteAbandonedCart: (id) => {
        set(state => ({
          carts: state.carts.filter(c => c.id !== id),
        }))
      },
    }),
    {
      name: 'fann-home-abandoned-carts',
    }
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
          ...review,
          id: generateId(),
          createdAt: new Date().toISOString(),
          approved: false,
        }
        set(state => ({ reviews: [...state.reviews, newReview] }))
      },

      getProductReviews: (productId, approvedOnly = true) => {
        return get().reviews.filter(r =>
          r.productId === productId && (!approvedOnly || r.approved)
        ).sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      getAllReviews: () => {
        return get().reviews.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      getPendingReviews: () => {
        return get().reviews.filter(r => !r.approved).sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      approveReview: (id) => {
        set(state => ({
          reviews: state.reviews.map(r =>
            r.id === id ? { ...r, approved: true } : r
          ),
        }))
      },

      rejectReview: (id) => {
        set(state => ({
          reviews: state.reviews.filter(r => r.id !== id),
        }))
      },

      getAverageRating: (productId) => {
        const productReviews = get().reviews.filter(r =>
          r.productId === productId && r.approved
        )
        if (productReviews.length === 0) return 0
        return productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length
      },
    }),
    {
      name: 'fann-home-reviews',
    }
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
          ...order,
          id: generateId(),
          status: 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set(state => ({ orders: [...state.orders, newOrder] }))
        return newOrder
      },

      getAllCustomOrders: () => {
        return get().orders.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      getUserCustomOrders: (userId) => {
        return get().orders.filter(o => o.userId === userId).sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      },

      updateCustomOrderStatus: (id, status, adminNotes, quotedPrice) => {
        set(state => ({
          orders: state.orders.map(o =>
            o.id === id
              ? {
                  ...o,
                  status,
                  adminNotes: adminNotes || o.adminNotes,
                  quotedPrice: quotedPrice || o.quotedPrice,
                  updatedAt: new Date().toISOString()
                }
              : o
          ),
        }))
      },
    }),
    {
      name: 'opal-gallery-custom-orders',
    }
  )
)
