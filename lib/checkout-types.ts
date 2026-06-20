// lib/checkout-types.ts

export type PaymentMethod = 'card' | 'mobile_wallet' | 'cod';

export interface PaymentRequest {
  method: PaymentMethod;
  amount: number;
  currency: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  shipping: {
    address: string;
    city: string;
    country: string;
    postalCode: string;
  };
  items: Array<{
    productName: string;
    price: number;
    quantity: number;
  }>;
  cardDetails?: {
    number: string;
    holderName: string;
    expiryMonth: string;
    expiryYear: string;
    cvv: string;
  };
  mobileWallet?: {
    provider: string;
    phoneNumber: string;
  };
}

export interface PaymentResponse {
  success: boolean;
  status?: string;
  orderId?: string;
  transactionId?: string;
  messageAr: string;
}