// Mock Database for Fann Home E-commerce
import type { User, Product, Order, PromoCode, WaitlistEntry, AbandonedCart, ProductReview, CustomOrderRequest } from './types'
import { DEFAULT_SIZES, DEFAULT_FRAMING } from './types'

// Pre-populated users
export const initialUsers: User[] = [
  {
    id: 'user-admin-001',
    email: 'zeyadekramy4@gmail.com',
    name: 'زياد إكرامي',
    role: 'admin',
    createdAt: '2024-01-01T00:00:00Z',
    loyaltyPoints: 25000,
    loyaltyTier: 'platinum',
    totalSpent: 150000,
  },
]

// Pre-populated products - 6 high-quality artistic paintings
export const initialProducts: Product[] = [
  {
    id: 'prod-001',
    title: 'Desert Sunset',
    name: 'Desert Sunset',
    titleAr: 'غروب الصحراء',
    price: 4500,
    description: 'A mesmerizing oil painting capturing the golden hues of a desert sunset, with sand dunes stretching toward the horizon.',
    descriptionAr: 'لوحة زيتية ساحرة تلتقط ألوان الذهب في غروب الصحراء، مع كثبان رملية تمتد نحو الأفق. تجسد هذه اللوحة جمال الطبيعة العربية الخلابة.',
    image: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=80',
    stock: 3,
    category: 'landscape',
    categoryAr: 'مناظر طبيعية',
    artist: 'Omar Al-Rashid',
    artistAr: 'عمر الراشد',
    artistBio: 'Contemporary artist specializing in Middle Eastern landscapes',
    artistBioAr: 'فنان معاصر متخصص في المناظر الطبيعية للشرق الأوسط. يستلهم أعماله من جمال الصحراء العربية وتراثها العريق.',
    artistInspiration: 'Inspired by countless journeys through the Arabian deserts',
    artistInspirationAr: 'مستوحاة من رحلات لا تعد ولا تحصى عبر الصحاري العربية، حيث يلتقي الذهب بالسماء في لحظات غروب ساحرة.',
    paintingStory: 'This piece was created during a month-long expedition in the Empty Quarter',
    paintingStoryAr: 'تم إنشاء هذه القطعة خلال رحلة استكشافية استمرت شهراً في الربع الخالي. كل ضربة فرشاة تحكي قصة صمت الصحراء وعظمتها.',
    size: '80x120 cm',
    sizeAr: '٨٠×١٢٠ سم',
    medium: 'Oil on Canvas',
    mediumAr: 'زيت على قماش',
    year: 2024,
    featured: true,
    createdAt: '2024-01-15T10:00:00Z',
    dominantColors: ['gold', 'cream', 'brown'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  },
  {
    id: 'prod-002',
    title: 'Ancient Calligraphy',
    name: 'Ancient Calligraphy',
    titleAr: 'خط عربي قديم',
    price: 6800,
    description: 'An elegant piece featuring traditional Arabic calligraphy in gold leaf on a deep blue background.',
    descriptionAr: 'قطعة أنيقة تتميز بالخط العربي التقليدي بورق الذهب على خلفية زرقاء عميقة. تجمع بين الفن التراثي والتصميم العصري.',
    image: 'https://images.unsplash.com/photo-1579783901586-d88db74b4fe4?w=800&q=80',
    stock: 2,
    category: 'calligraphy',
    categoryAr: 'خط عربي',
    artist: 'Fatima Hassan',
    artistAr: 'فاطمة حسن',
    artistBio: 'Master calligrapher with 20 years of experience',
    artistBioAr: 'خطاطة بارعة مع خبرة ٢٠ عاماً في فن الخط العربي. حائزة على جوائز دولية متعددة.',
    artistInspiration: 'Dedicated to preserving the sacred art of Arabic calligraphy',
    artistInspirationAr: 'مكرسة للحفاظ على فن الخط العربي المقدس، مستوحاة من المخطوطات القديمة والزخارف الإسلامية.',
    paintingStory: 'Each letter was carefully crafted using traditional techniques passed down through generations',
    paintingStoryAr: 'تم صياغة كل حرف بعناية فائقة باستخدام تقنيات تقليدية توارثتها الأجيال. الذهب المستخدم حقيقي ٢٤ قيراط.',
    size: '60x90 cm',
    sizeAr: '٦٠×٩٠ سم',
    medium: 'Gold Leaf on Canvas',
    mediumAr: 'ورق ذهب على قماش',
    year: 2023,
    featured: true,
    createdAt: '2024-02-10T14:30:00Z',
    dominantColors: ['gold', 'blue', 'black'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  },
  {
    id: 'prod-003',
    title: 'Mediterranean Dreams',
    name: 'Mediterranean Dreams',
    titleAr: 'أحلام البحر المتوسط',
    price: 3200,
    description: 'A vibrant acrylic painting depicting a coastal village with white-washed buildings and azure waters.',
    descriptionAr: 'لوحة أكريليك نابضة بالحياة تصور قرية ساحلية بمبانٍ بيضاء ومياه زرقاء صافية. تنقلك إلى عالم من الهدوء والجمال.',
    image: 'https://images.unsplash.com/photo-1578926288207-a90a5366759d?w=800&q=80',
    stock: 5,
    category: 'landscape',
    categoryAr: 'مناظر طبيعية',
    artist: 'Youssef Kareem',
    artistAr: 'يوسف كريم',
    artistBio: 'Mediterranean-inspired artist from Alexandria',
    artistBioAr: 'فنان من الإسكندرية مستوحى من البحر المتوسط. تعكس أعماله روح المدينة الساحلية.',
    artistInspiration: 'Growing up by the sea shaped my entire artistic vision',
    artistInspirationAr: 'نشأتي بجوار البحر شكّلت رؤيتي الفنية بالكامل. كل لوحة هي نافذة على ذكريات الطفولة.',
    paintingStory: 'Painted during a summer residency in a small Greek island village',
    paintingStoryAr: 'رُسمت خلال إقامة فنية صيفية في قرية جزيرة يونانية صغيرة، حيث الأبيض يعانق الأزرق.',
    size: '70x100 cm',
    sizeAr: '٧٠×١٠٠ سم',
    medium: 'Acrylic on Canvas',
    mediumAr: 'أكريليك على قماش',
    year: 2024,
    featured: false,
    createdAt: '2024-03-05T09:15:00Z',
    dominantColors: ['blue', 'white', 'cream'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  },
  {
    id: 'prod-004',
    title: 'The Old Souk',
    name: 'The Old Souk',
    titleAr: 'السوق القديم',
    price: 5500,
    description: 'A nostalgic watercolor painting of a traditional Arab market, filled with spices, textiles, and life.',
    descriptionAr: 'لوحة ألوان مائية حنينية للسوق العربي التقليدي، مليئة بالتوابل والأقمشة والحياة. تجسد روح الأسواق الشرقية العريقة.',
    image: 'https://images.unsplash.com/photo-1590077428593-a55bb07c4665?w=800&q=80',
    stock: 0,
    category: 'cultural',
    categoryAr: 'تراثية',
    artist: 'Layla Mahmoud',
    artistAr: 'ليلى محمود',
    artistBio: 'Award-winning artist known for cultural heritage themes',
    artistBioAr: 'فنانة حائزة على جوائز معروفة بموضوعات التراث الثقافي. تسعى للحفاظ على الذاكرة البصرية للمدن العربية.',
    artistInspiration: 'My grandmother used to take me to the old markets every Friday',
    artistInspirationAr: 'كانت جدتي تأخذني إلى الأسواق القديمة كل جمعة. رائحة التوابل والأصوات المتداخلة لا تزال حية في ذاكرتي.',
    paintingStory: 'A tribute to the disappearing traditional markets of the Arab world',
    paintingStoryAr: 'تكريم للأسواق التقليدية المتلاشية في العالم العربي. كل تفصيل مستوحى من سوق خان الخليلي في القاهرة.',
    size: '50x70 cm',
    sizeAr: '٥٠×٧٠ سم',
    medium: 'Watercolor on Paper',
    mediumAr: 'ألوان مائية على ورق',
    year: 2023,
    featured: true,
    createdAt: '2024-01-20T11:45:00Z',
    dominantColors: ['brown', 'gold', 'red'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  },
  {
    id: 'prod-005',
    title: 'Abstract Harmony',
    name: 'Abstract Harmony',
    titleAr: 'تناغم تجريدي',
    price: 7200,
    description: 'A bold abstract piece featuring geometric patterns inspired by Islamic art, in gold and navy tones.',
    descriptionAr: 'قطعة تجريدية جريئة تتميز بأنماط هندسية مستوحاة من الفن الإسلامي، بدرجات الذهبي والأزرق الداكن.',
    image: 'https://images.unsplash.com/photo-1541367777708-7905fe3296c0?w=800&q=80',
    stock: 4,
    category: 'abstract',
    categoryAr: 'تجريدي',
    artist: 'Ahmed Nasser',
    artistAr: 'أحمد ناصر',
    artistBio: 'Modern artist blending traditional patterns with contemporary style',
    artistBioAr: 'فنان حديث يمزج الأنماط التقليدية مع الأسلوب المعاصر. خريج كلية الفنون الجميلة.',
    artistInspiration: 'Islamic geometry contains infinite mathematical beauty',
    artistInspirationAr: 'الهندسة الإسلامية تحتوي على جمال رياضي لا نهائي. أسعى لترجمة هذا الجمال بلغة معاصرة.',
    paintingStory: 'Inspired by the intricate tile work of the Alhambra palace',
    paintingStoryAr: 'مستوحاة من أعمال البلاط المعقدة في قصر الحمراء. كل نمط هو معادلة رياضية تحولت إلى فن.',
    size: '100x150 cm',
    sizeAr: '١٠٠×١٥٠ سم',
    medium: 'Mixed Media',
    mediumAr: 'وسائط متعددة',
    year: 2024,
    featured: true,
    createdAt: '2024-02-28T16:00:00Z',
    dominantColors: ['gold', 'blue', 'charcoal'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  },
  {
    id: 'prod-007',
    title: 'Desert Sunset',
    name: 'Desert Sunset',
    titleAr: 'غروب الصحراء',
    price: 4500,
    description: 'A mesmerizing oil painting capturing the golden hues of a desert sunset, with sand dunes stretching toward the horizon.',
    descriptionAr: 'لوحة زيتية ساحرة تلتقط ألوان الذهب في غروب الصحراء، مع كثبان رملية تمتد نحو الأفق. تجسد هذه اللوحة جمال الطبيعة العربية الخلابة.',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80',
    stock: 3,
    category: 'landscape',
    categoryAr: 'مناظر طبيعية',
    artist: 'Omar Al-Rashid',
    artistAr: 'عمر الراشد',
    artistBio: 'Contemporary artist specializing in Middle Eastern landscapes',
    artistBioAr: 'فنان معاصر متخصص في المناظر الطبيعية للشرق الأوسط. يستلهم أعماله من جمال الصحراء العربية وتراثها العريق.',
    artistInspiration: 'Inspired by countless journeys through the Arabian deserts',
    artistInspirationAr: 'مستوحاة من رحلات لا تعد ولا تحصى عبر الصحاري العربية، حيث يلتقي الذهب بالسماء في لحظات غروب ساحرة.',
    paintingStory: 'This piece was created during a month-long expedition in the Empty Quarter',
    paintingStoryAr: 'تم إنشاء هذه القطعة خلال رحلة استكشافية استمرت شهراً في الربع الخالي. كل ضربة فرشاة تحكي قصة صمت الصحراء وعظمتها.',
    size: '80x120 cm',
    sizeAr: '٨٠×١٢٠ سم',
    medium: 'Oil on Canvas',
    mediumAr: 'زيت على قماش',
    year: 2024,
    featured: true,
    createdAt: '2024-01-15T10:00:00Z',
    dominantColors: ['gold', 'cream', 'brown'],
    availableSizes: DEFAULT_SIZES,
    framingOptions: DEFAULT_FRAMING,
  
  },]


// Initial orders (empty)
export const initialOrders: Order[] = []

// Initial promo codes
export const initialPromoCodes: PromoCode[] = [
  {
    code: 'WELCOME10',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 1000,
    maxUses: 100,
    usedCount: 12,
    expiresAt: '2025-12-31T23:59:59Z',
    isActive: true,
  },
  {
    code: 'FANN500',
    discountType: 'fixed',
    discountValue: 500,
    minOrderAmount: 3000,
    maxUses: 50,
    usedCount: 8,
    expiresAt: '2025-06-30T23:59:59Z',
    isActive: true,
  },
  {
    code: 'VIP20',
    discountType: 'percentage',
    discountValue: 20,
    minOrderAmount: 5000,
    maxUses: 20,
    usedCount: 3,
    expiresAt: '2025-12-31T23:59:59Z',
    isActive: true,
  },
]

// Initial waitlist entries
export const initialWaitlist: WaitlistEntry[] = []

// Initial abandoned carts
export const initialAbandonedCarts: AbandonedCart[] = []

// Initial product reviews
export const initialReviews: ProductReview[] = [
  {
    id: 'review-001',
    productId: 'prod-001',
    userId: 'user-demo-001',
    userName: 'محمد أحمد',
    rating: 5,
    comment: 'لوحة رائعة جداً! الألوان أجمل بكثير من الصور. التغليف كان ممتاز والتوصيل سريع.',
    images: ['https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=400&q=80'],
    approved: true,
    createdAt: '2024-03-15T10:30:00Z',
  },
  {
    id: 'review-002',
    productId: 'prod-002',
    userId: 'user-demo-002',
    userName: 'فاطمة علي',
    rating: 5,
    comment: 'تحفة فنية حقيقية. الخط العربي بديع والذهب يلمع بشكل ساحر.',
    images: [],
    approved: true,
    createdAt: '2024-03-20T14:15:00Z',
  },
]

// Initial custom order requests
export const initialCustomOrders: CustomOrderRequest[] = []

// Categories for filtering
export const categories = [
  { id: 'landscape', nameAr: 'مناظر طبيعية' },
  { id: 'calligraphy', nameAr: 'خط عربي' },
  { id: 'cultural', nameAr: 'تراثية' },
  { id: 'abstract', nameAr: 'تجريدي' },
  { id: 'spiritual', nameAr: 'روحانية' },
]

// Sizes for filtering
export const sizes = [
  { id: 'small', nameAr: 'صغير (حتى ٥٠ سم)', range: [0, 50] },
  { id: 'medium', nameAr: 'متوسط (٥٠-٩٠ سم)', range: [50, 90] },
  { id: 'large', nameAr: 'كبير (أكثر من ٩٠ سم)', range: [90, 200] },
]

// Artists for filtering
export const getUniqueArtists = (products: Product[]) => {
  const artistsMap = new Map<string, string>()
  products.forEach(p => {
    if (!artistsMap.has(p.artist)) {
      artistsMap.set(p.artist, p.artistAr)
    }
  })
  return Array.from(artistsMap, ([id, nameAr]) => ({ id, nameAr }))
}
