export type PaymentMethod = 'card' | 'mobile_wallet'

export interface CardData {
  number: string
  holderName: string
  expiryDate: string
  cvv: string
}

export interface MobileWalletData {
  provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash'
  phoneNumber: string
}
export interface PaymentRequest {
  method: PaymentMethod
  amount: number
  currency: string
  orderId?: string
    cardData?: CardData
    mobileWalletData?: MobileWalletData
    customer: {
    id: string
    name: string
    email: string
    phone: string
  } 
    shipping: {
    address: string
    city: string
    country: string
    postalCode: string
  }
}
export interface PaymentResponse {
  success: boolean
  transactionId?: string
  status: 'approved' | 'declined' | 'insufficient_funds' | 'invalid_card' | 'expired_card' | 'pending' | 'error'
  message: string
  messageAr: string
}