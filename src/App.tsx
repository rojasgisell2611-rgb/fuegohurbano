import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  BusinessSettings,
  CartItem,
  Category,
  PageId,
  Product,
  ProductExtra,
  Promotion,
} from './types';
import {
  DEFAULT_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_PROMOTIONS,
} from './data/demoData';
import { buildCartKey } from './lib/utils';
import { db } from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';

const CART_STORAGE_KEY = 'fuego_urbano_cart_v1';

function readInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('inicio');
  const [cart, setCart] = useState<CartItem[]>(readInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [categories, setCategories] = useState<Category[]>(DEMO_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [promotions, setPromotions] = useState<Promotion[]>(DEMO_PROMOTIONS);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);

  // Sync Maps demo quota events
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Persist cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  // Fetch public catalog from Firestore (falls back seamlessly to clearly labeled demo data when empty)
  const loadStorefrontData = useCallback(async () => {
    try {
      const [catSnap, prodSnap, promoSnap, settingsSnap] = await Promise.all([
        getDocs(query(collection(db, 'categories'), orderBy('order', 'asc'), limit(30))),
        getDocs(query(collection(db, 'products'), limit(100))),
        getDocs(query(collection(db, 'promotions'), limit(30))),
        getDoc(doc(db, 'settings', 'business')),
      ]);

      if (!catSnap.empty) {
        setCategories(
          catSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              slug: String(data.slug || d.id),
              description: data.description ? String(data.description) : undefined,
              order: Number(data.order || 0),
              active: Boolean(data.active),
            };
          })
        );
      }
      if (!prodSnap.empty) {
        setProducts(
          prodSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              categoryId: String(data.categoryId || ''),
              categoryName: String(data.categoryName || ''),
              description: String(data.description || ''),
              price: Number(data.price || 0),
              imageUrl: data.imageUrl ? String(data.imageUrl) : '',
              available: Boolean(data.available),
              featured: Boolean(data.featured),
              isPromo: Boolean(data.isPromo),
              promoLabel: data.promoLabel ? String(data.promoLabel) : undefined,
              prepTime: data.prepTime ? String(data.prepTime) : undefined,
              extras: Array.isArray(data.extras) ? data.extras : [],
            };
          })
        );
      }
      if (!promoSnap.empty) {
        setPromotions(
          promoSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              description: String(data.description || ''),
              code: String(data.code || ''),
              discountPercent: Number(data.discountPercent || 0),
              minSubtotal: Number(data.minSubtotal || 0),
              active: Boolean(data.active),
            };
          })
        );
      }
      if (settingsSnap.exists()) {
        const s = settingsSnap.data();
        setSettings({
          brandName: String(s.brandName || DEFAULT_SETTINGS.brandName),
          tagline: String(s.tagline || DEFAULT_SETTINGS.tagline),
          logoUrl: s.logoUrl ? String(s.logoUrl) : '',
          whatsappNumber: String(s.whatsappNumber || DEFAULT_SETTINGS.whatsappNumber),
          phone: String(s.phone || DEFAULT_SETTINGS.phone),
          email: String(s.email || DEFAULT_SETTINGS.email),
          address: String(s.address || DEFAULT_SETTINGS.address),
          city: String(s.city || DEFAULT_SETTINGS.city),
          schedule: String(s.schedule || DEFAULT_SETTINGS.schedule),
          lat: Number(s.lat ?? DEFAULT_SETTINGS.lat),
          lng: Number(s.lng ?? DEFAULT_SETTINGS.lng),
          deliveryFee: Number(s.deliveryFee ?? DEFAULT_SETTINGS.deliveryFee),
          freeDeliveryThreshold: Number(s.freeDeliveryThreshold ?? DEFAULT_SETTINGS.freeDeliveryThreshold),
          instagramUrl: s.instagramUrl ? String(s.instagramUrl) : DEFAULT_SETTINGS.instagramUrl,
          facebookUrl: s.facebookUrl ? String(s.facebookUrl) : DEFAULT_SETTINGS.facebookUrl,
          tiktokUrl: s.tiktokUrl ? String(s.tiktokUrl) : DEFAULT_SETTINGS.tiktokUrl,
        });
      }
    } catch {
      // Demo catalog stays active gracefully if Firestore is empty or offline
    }
  }, []);

  useEffect(() => {
    loadStorefrontData();
  }, [loadStorefrontData]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, quantity: number, selectedExtras: ProductExtra[]) => {
    if (!product.available) return;
    const extraIds = selectedExtras.map((e) => e.id);
    const key = buildCartKey(product.id, extraIds);
    const extrasSum = selectedExtras.reduce((sum, e) => sum + e.price, 0);
    const unitPrice = Number((product.price + extrasSum).toFixed(2));

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          categoryName: product.categoryName,
          basePrice: product.price,
          unitPrice,
          imageUrl: product.imageUrl,
          quantity,
          selectedExtras,
        },
      ];
    });
    showToast(`${quantity}x ${product.name} agregado al carrito`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemove = (key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  };

  const handleClearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-zinc-50 text-neutral-950">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Header
          activePage={activePage}
          onNavigate={handleNavigate}
          cartCount={cartCount}
          onOpenCart={() => setCartOpen(true)}
          settings={settings}
        />

        <main className="flex-1">
          {activePage === 'inicio' && (
            <HomePage
              settings={settings}
              products={products}
              promotions={promotions}
              onNavigate={handleNavigate}
              onSelectProduct={setSelectedProduct}
              onQuickAdd={handleAddToCart}
            />
          )}
          {activePage === 'productos' && (
            <ProductsPage
              categories={categories}
              products={products}
              onSelectProduct={setSelectedProduct}
              onAddToCart={handleAddToCart}
            />
          )}
          {activePage === 'nosotros' && (
            <AboutPage settings={settings} onNavigate={handleNavigate} />
          )}
          {activePage === 'contacto' && <ContactPage settings={settings} />}
          {activePage === 'admin' && (
            <AdminPage
              categories={categories}
              products={products}
              promotions={promotions}
              settings={settings}
              onRefreshStorefront={loadStorefrontData}
            />
          )}
        </main>

        <Footer settings={settings} onNavigate={handleNavigate} />

        <FloatingWhatsApp
          phoneNumber={settings.whatsappNumber}
          brandName={settings.brandName}
        />

        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
        />

        <CartDrawer
          isOpen={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cart}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemove}
          onClearCart={handleClearCart}
          promotions={promotions}
          settings={settings}
          onGoToMenu={() => handleNavigate('productos')}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-medium shadow-xl border border-white/10"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
