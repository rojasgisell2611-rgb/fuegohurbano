export type PageId = 'inicio' | 'productos' | 'nosotros' | 'contacto' | 'admin';

export interface ProductExtra {
  id: string;
  name: string;
  price: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  imageUrl?: string;
  available: boolean;
  featured: boolean;
  isPromo: boolean;
  promoLabel?: string;
  prepTime?: string;
  extras?: ProductExtra[];
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  code: string;
  discountPercent: number;
  minSubtotal: number;
  active: boolean;
}

export interface BusinessSettings {
  brandName: string;
  tagline: string;
  logoUrl?: string;
  whatsappNumber: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  schedule: string;
  lat: number;
  lng: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
}

export interface CartItem {
  key: string; // productId + sorted extra IDs
  productId: string;
  name: string;
  categoryName: string;
  basePrice: number;
  unitPrice: number;
  imageUrl?: string;
  quantity: number;
  selectedExtras: ProductExtra[];
}

export type DeliveryType = 'domicilio' | 'retiro';
export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta';
export type OrderStatus = 'pendiente' | 'preparando' | 'en_camino' | 'entregado' | 'cancelado';

export interface OrderItemSummary {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  extras: string[];
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  notes?: string;
  couponCode?: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  items: OrderItemSummary[];
  createdAt?: Date | null;
}

export interface ContactMessageRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'nuevo' | 'leido';
  createdAt?: Date | null;
}
