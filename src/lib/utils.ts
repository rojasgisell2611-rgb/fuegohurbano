import { CartItem, DeliveryType, OrderItemSummary, PaymentMethod } from '../types';

export function formatUSD(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function sanitizeText(input: string, maxLen: number): string {
  return input
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeWhatsappDigits(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const digits = normalizeWhatsappDigits(phone) || '593969112476';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`;
}

export function generateOrderCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const tag = Date.now().toString(36).slice(-3).toUpperCase();
  return `FU-${tag}${num}`;
}

export function buildCartKey(productId: string, extraIds: string[]): string {
  const sorted = [...extraIds].sort().join(',');
  return `${productId}__${sorted}`;
}

export function formatOrderWhatsappMessage(params: {
  brandName: string;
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
  items: OrderItemSummary[];
}): string {
  const paymentLabels: Record<PaymentMethod, string> = {
    efectivo: 'Efectivo',
    transferencia: 'Transferencia bancaria',
    tarjeta: 'Tarjeta / Link de pago',
  };

  const lines = [
    `*Nuevo pedido — ${params.brandName}*`,
    `Código: *${params.orderCode}*`,
    '',
    '*Productos:*',
    ...params.items.map((item) => {
      const extrasText = item.extras.length > 0 ? ` (Extras: ${item.extras.join(', ')})` : '';
      return `• ${item.quantity}x ${item.name}${extrasText} — ${formatUSD(item.lineTotal)}`;
    }),
    '',
    `Subtotal: ${formatUSD(params.subtotal)}`,
  ];

  if (params.discount > 0) {
    lines.push(`Descuento (${params.couponCode || 'Cupón'}): -${formatUSD(params.discount)}`);
  }
  lines.push(
    params.deliveryType === 'domicilio'
      ? `Envío a domicilio: ${params.deliveryFee === 0 ? 'Gratis' : formatUSD(params.deliveryFee)}`
      : 'Modalidad: Retiro en local ($0.00)'
  );
  lines.push(`*Total a pagar: ${formatUSD(params.total)} USD*`);
  lines.push('');
  lines.push('*Datos del cliente:*');
  lines.push(`Nombre: ${params.customerName}`);
  lines.push(`Teléfono: ${params.customerPhone}`);
  if (params.deliveryType === 'domicilio' && params.customerAddress) {
    lines.push(`Dirección: ${params.customerAddress}`);
  }
  lines.push(`Método de pago: ${paymentLabels[params.paymentMethod]}`);
  if (params.notes) {
    lines.push(`Notas: ${params.notes}`);
  }

  return lines.join('\n');
}

export function cartItemsToSummary(items: CartItem[]): OrderItemSummary[] {
  return items.map((item) => ({
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice.toFixed(2)),
    lineTotal: Number((item.unitPrice * item.quantity).toFixed(2)),
    extras: item.selectedExtras.map((e) => e.name),
  }));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizeWhatsappDigits(phone);
  return digits.length >= 7 && digits.length <= 15;
}
