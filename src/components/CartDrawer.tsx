import React, { useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
  ArrowLeft,
  ExternalLink,
} from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  BusinessSettings,
  CartItem,
  DeliveryType,
  PaymentMethod,
  Promotion,
} from '../types';
import {
  buildWhatsappUrl,
  cartItemsToSummary,
  formatOrderWhatsappMessage,
  formatUSD,
  generateOrderCode,
  generateSafeId,
  isValidPhone,
  sanitizeText,
} from '../lib/utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClearCart: () => void;
  promotions: Promotion[];
  settings: BusinessSettings;
  onGoToMenu: () => void;
}

interface ConfirmedOrder {
  orderCode: string;
  total: number;
  whatsappUrl: string;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  savedToCloud: boolean;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClearCart,
  promotions,
  settings,
  onGoToMenu,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Promotion | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('domicilio');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const couponValid = appliedCoupon && appliedCoupon.active && subtotal >= appliedCoupon.minSubtotal;
  const discount = couponValid
    ? Math.min(subtotal - 0.01, (subtotal * appliedCoupon.discountPercent) / 100)
    : 0;
  const deliveryFee =
    deliveryType === 'domicilio' && items.length > 0
      ? subtotal >= settings.freeDeliveryThreshold
        ? 0
        : settings.deliveryFee
      : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponMsg({ type: 'err', text: 'Ingresa un código de cupón.' });
      return;
    }
    const found = promotions.find((p) => p.active && p.code.toUpperCase() === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponMsg({ type: 'err', text: 'Cupón no válido o inactivo.' });
      return;
    }
    if (subtotal < found.minSubtotal) {
      setAppliedCoupon(null);
      setCouponMsg({
        type: 'err',
        text: `Este cupón aplica desde ${formatUSD(found.minSubtotal)} en subtotal.`,
      });
      return;
    }
    setAppliedCoupon(found);
    setCouponMsg({
      type: 'ok',
      text: `Cupón ${found.code} aplicado (-${found.discountPercent}%).`,
    });
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = sanitizeText(customerName, 120);
    const cleanPhone = sanitizeText(customerPhone, 30);
    const cleanAddress = sanitizeText(customerAddress, 280);
    const cleanNotes = sanitizeText(notes, 300);

    if (items.length === 0) {
      setFormError('Tu carrito está vacío.');
      return;
    }
    if (cleanName.length < 2) {
      setFormError('Ingresa tu nombre completo.');
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      setFormError('Ingresa un número de teléfono o WhatsApp válido.');
      return;
    }
    if (deliveryType === 'domicilio' && cleanAddress.length < 4) {
      setFormError('Ingresa la dirección exacta para entrega a domicilio.');
      return;
    }

    setSubmitting(true);
    const orderCode = generateOrderCode();
    const orderId = generateSafeId('ord');
    const summaryItems = cartItemsToSummary(items).slice(0, 30);

    const payloadBase = {
      orderCode,
      customerName: cleanName,
      customerPhone: cleanPhone,
      ...(deliveryType === 'domicilio' ? { customerAddress: cleanAddress } : {}),
      deliveryType,
      paymentMethod,
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      ...(couponValid && appliedCoupon ? { couponCode: appliedCoupon.code.toUpperCase() } : {}),
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      deliveryFee: Number(deliveryFee.toFixed(2)),
      total: Number(total.toFixed(2)),
      status: 'pendiente' as const,
      items: summaryItems,
    };

    let savedToCloud = false;
    try {
      await setDoc(doc(collection(db, 'orders'), orderId), {
        ...payloadBase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      savedToCloud = true;
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      } catch {
        // Maintain UX continuity so customer can still confirm via WhatsApp
      }
    }

    const message = formatOrderWhatsappMessage({
      brandName: settings.brandName,
      orderCode,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerAddress: deliveryType === 'domicilio' ? cleanAddress : undefined,
      deliveryType,
      paymentMethod,
      notes: cleanNotes || undefined,
      couponCode: couponValid && appliedCoupon ? appliedCoupon.code : undefined,
      subtotal: payloadBase.subtotal,
      discount: payloadBase.discount,
      deliveryFee: payloadBase.deliveryFee,
      total: payloadBase.total,
      items: summaryItems,
    });

    const whatsappUrl = buildWhatsappUrl(settings.whatsappNumber, message);
    setConfirmed({
      orderCode,
      total: payloadBase.total,
      whatsappUrl,
      deliveryType,
      paymentMethod,
      savedToCloud,
    });
    onClearCart();
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponMsg(null);
    setStep('confirmed');
    setSubmitting(false);
  };

  const resetAndClose = () => {
    setStep('cart');
    setFormError('');
    setConfirmed(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={resetAndClose}
    >
      <aside
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 bg-neutral-950 text-white">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Volver al carrito"
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="font-display text-2xl font-bold tracking-wide uppercase">
              {step === 'cart' && 'Tu carrito'}
              {step === 'checkout' && 'Finalizar pedido'}
              {step === 'confirmed' && 'Pedido confirmado'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Cerrar carrito"
            className="w-10 h-10 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'confirmed' && confirmed ? (
            <div className="text-center py-8 space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  Número de orden
                </p>
                <h3 className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
                  {confirmed.orderCode}
                </h3>
                <p className="text-sm text-zinc-600 mt-2 max-w-xs mx-auto">
                  {confirmed.savedToCloud
                    ? 'Tu pedido quedó registrado en nuestro sistema. Ahora envíalo por WhatsApp para coordinar la entrega al instante.'
                    : 'Preparamos el resumen de tu pedido. Envíalo por WhatsApp para confirmarlo directamente con cocina.'}
                </p>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-left text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-600">Modalidad</span>
                  <span className="font-semibold text-neutral-950">
                    {confirmed.deliveryType === 'domicilio' ? 'Entrega a domicilio' : 'Retiro en local'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">Total a pagar</span>
                  <span className="font-bold text-red-600 tabular-nums">
                    {formatUSD(confirmed.total)} USD
                  </span>
                </div>
              </div>

              <a
                href={confirmed.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5a] text-white font-semibold text-sm transition-colors min-h-[44px]"
              >
                <span>Enviar resumen por WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-2.5 px-5 rounded-lg border border-zinc-300 text-zinc-800 hover:bg-zinc-50 text-sm font-medium transition-colors cursor-pointer"
              >
                Seguir explorando el menú
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-neutral-950">
                Tu carrito está vacío
              </h3>
              <p className="text-sm text-zinc-600 max-w-xs mx-auto">
                Agrega hamburguesas, pizzas, alitas o combos para iniciar tu pedido en USD.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetAndClose();
                  onGoToMenu();
                }}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Ver menú
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-5">
              <ul className="divide-y divide-zinc-200">
                {items.map((item) => (
                  <li key={item.key} className="py-4 first:pt-0 flex gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-sm text-neutral-950 leading-snug">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label={`Eliminar ${item.name}`}
                          className="text-zinc-400 hover:text-red-600 p-1 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.selectedExtras.length > 0 && (
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Extras: {item.selectedExtras.map((e) => e.name).join(', ')}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="Disminuir cantidad"
                            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="Aumentar cantidad"
                            className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:text-neutral-950 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-neutral-950 tabular-nums">
                          {formatUSD(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Coupon box */}
              <div className="pt-4 border-t border-zinc-200 space-y-2">
                <label htmlFor="coupon-input" className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-orange-600" />
                  Cupón de descuento
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Ej: FUEGO10"
                    maxLength={24}
                    className="flex-1 px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Aplicar
                  </button>
                </div>
                {couponMsg && (
                  <p className={`text-xs font-medium ${couponMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-600'}`}>
                    {couponMsg.text}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              {/* Delivery mode */}
              <div>
                <p className="text-xs font-semibold text-zinc-700 mb-2">Modalidad de entrega</p>
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('domicilio')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                      deliveryType === 'domicilio'
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-zinc-600 hover:text-neutral-950'
                    }`}
                  >
                    A domicilio
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('retiro')}
                    className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                      deliveryType === 'retiro'
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-zinc-600 hover:text-neutral-950'
                    }`}
                  >
                    Retiro en local
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="co-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nombres y apellidos *
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  maxLength={120}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej: María Fernanda López"
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="co-phone" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Teléfono / WhatsApp *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  required
                  maxLength={30}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ej: +593 99 123 4567"
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none"
                />
              </div>

              {deliveryType === 'domicilio' && (
                <div>
                  <label htmlFor="co-address" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Dirección de entrega y referencia *
                  </label>
                  <input
                    id="co-address"
                    type="text"
                    required
                    maxLength={280}
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Calle principal, número de casa, sector"
                    className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="co-payment" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Método de pago
                </label>
                <select
                  id="co-payment"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:border-red-600 focus:outline-none"
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia bancaria</option>
                  <option value="tarjeta">Tarjeta / Link de pago</option>
                </select>
              </div>

              <div>
                <label htmlFor="co-notes" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Notas adicionales (opcional)
                </label>
                <textarea
                  id="co-notes"
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Sin cebolla, salsa aparte, billete de $20, etc."
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none resize-none"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                  {formError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Footer totals & CTA */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-5 border-t border-zinc-200 bg-zinc-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatUSD(subtotal)}</span>
              </div>
              {discount > 0 && appliedCoupon && (
                <div className="flex justify-between text-emerald-700">
                  <span>Descuento ({appliedCoupon.code})</span>
                  <span className="tabular-nums font-medium">-{formatUSD(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Envío</span>
                <span className="tabular-nums font-medium">
                  {deliveryType === 'retiro'
                    ? 'Retiro ($0.00)'
                    : deliveryFee === 0
                    ? 'Gratis'
                    : formatUSD(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-neutral-950 pt-2 border-t border-zinc-200">
                <span>Total (USD)</span>
                <span className="tabular-nums text-red-600">{formatUSD(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                Continuar al pedido
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3 px-5 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-zinc-400 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                {submitting ? 'Confirmando pedido...' : 'Confirmar pedido y generar WhatsApp'}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
