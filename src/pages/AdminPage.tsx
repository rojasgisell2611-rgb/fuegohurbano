import React, { useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Database,
  LogOut,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BusinessSettings,
  Category,
  ContactMessageRecord,
  OrderRecord,
  OrderStatus,
  Product,
  Promotion,
} from '../types';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
} from '../lib/firebase';
import {
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_PROMOTIONS,
  IMAGES,
} from '../data/demoData';
import { formatUSD, generateSafeId, isValidHttpUrl, sanitizeText, slugify } from '../lib/utils';

type AdminTab = 'resumen' | 'productos' | 'categorias' | 'promociones' | 'pedidos' | 'mensajes' | 'configuracion';

interface AdminPageProps {
  categories: Category[];
  products: Product[];
  promotions: Promotion[];
  settings: BusinessSettings;
  onRefreshStorefront: () => Promise<void>;
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  preparando: 'Preparando',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const PHOTO_PRESETS = [
  { label: 'Hamburguesa smash', url: IMAGES.burger },
  { label: 'Pizza artesanal', url: IMAGES.pizza },
  { label: 'Hot Dog Titán', url: IMAGES.hotdogTitan },
  { label: 'Hot Dog Diablo', url: IMAGES.hotdogDiablo },
  { label: 'Alitas buffalo', url: IMAGES.wings },
  { label: 'Salchipapas / papas', url: IMAGES.fries },
  { label: 'Limonada maracuyá', url: IMAGES.limonada },
  { label: 'Gaseosa helada', url: IMAGES.gaseosa },
  { label: 'Combo / festín', url: IMAGES.hero },
];

export function AdminPage({
  categories,
  products,
  promotions,
  settings,
  onRefreshStorefront,
}: AdminPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<AdminTab>('resumen');
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Product form state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCatId, setProdCatId] = useState(categories[0]?.id || 'hamburguesas');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('6.90');
  const [prodImage, setProdImage] = useState('');
  const [prodPrepTime, setProdPrepTime] = useState('12–15 min');
  const [prodPromoLabel, setProdPromoLabel] = useState('');
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodIsPromo, setProdIsPromo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [catActive, setCatActive] = useState(true);

  // Promotion form state
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoPercent, setPromoPercent] = useState('10');
  const [promoMin, setPromoMin] = useState('10');
  const [promoActive, setPromoActive] = useState(true);

  // Business settings draft
  const [bizDraft, setBizDraft] = useState<BusinessSettings>(settings);

  useEffect(() => {
    setBizDraft(settings);
  }, [settings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError('');
      if (!currentUser) {
        setIsAuthorized(false);
        setAuthReady(true);
        return;
      }

      const emailMatch =
        currentUser.emailVerified && currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

      if (emailMatch) {
        setIsAuthorized(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAuthorized(adminSnap.exists());
      } catch {
        setIsAuthorized(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusNotice({ type, text });
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev?.text === text ? null : prev));
    }, 5000);
  };

  const loadAdminRecords = async () => {
    if (!auth.currentUser || !isAuthorized) return;
    setLoadingAdminData(true);
    try {
      const ordersQ = query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const ordersSnap = await getDocs(ordersQ);
      const loadedOrders: OrderRecord[] = ordersSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderCode: String(data.orderCode || d.id),
          customerName: String(data.customerName || ''),
          customerPhone: String(data.customerPhone || ''),
          customerAddress: data.customerAddress ? String(data.customerAddress) : undefined,
          deliveryType: data.deliveryType === 'retiro' ? 'retiro' : 'domicilio',
          paymentMethod: data.paymentMethod || 'efectivo',
          notes: data.notes ? String(data.notes) : undefined,
          couponCode: data.couponCode ? String(data.couponCode) : undefined,
          subtotal: Number(data.subtotal || 0),
          discount: Number(data.discount || 0),
          deliveryFee: Number(data.deliveryFee || 0),
          total: Number(data.total || 0),
          status: (data.status as OrderStatus) || 'pendiente',
          items: Array.isArray(data.items) ? data.items : [],
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : null,
        };
      });
      setOrders(loadedOrders);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      } catch {
        // ignore console formatted throw for graceful UI state
      }
    }

    try {
      const msgQ = query(
        collection(db, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const msgSnap = await getDocs(msgQ);
      const loadedMsgs: ContactMessageRecord[] = msgSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          phone: String(data.phone || ''),
          subject: String(data.subject || ''),
          message: String(data.message || ''),
          status: data.status === 'leido' ? 'leido' : 'nuevo',
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : null,
        };
      });
      setMessages(loadedMsgs);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'messages');
      } catch {
        // ignore
      }
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAuthorized) {
      loadAdminRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isAuthorized]);

  const handleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? 'No se pudo iniciar sesión con Google. Revisa que el navegador permita ventanas emergentes.'
          : 'Error al iniciar sesión.'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setOrders([]);
    setMessages([]);
  };

  // One-click explicit demo seed action
  const handleSeedDemo = async () => {
    setBusy(true);
    try {
      await setDoc(doc(db, 'settings', 'business'), {
        ...settings,
        updatedAt: serverTimestamp(),
      });
      for (const cat of DEMO_CATEGORIES) {
        await setDoc(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description || '',
          order: cat.order,
          active: cat.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of DEMO_PRODUCTS) {
        await setDoc(doc(db, 'products', prod.id), {
          name: prod.name,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName,
          description: prod.description,
          price: prod.price,
          imageUrl: prod.imageUrl || '',
          available: prod.available,
          featured: prod.featured,
          isPromo: prod.isPromo,
          promoLabel: prod.promoLabel || '',
          prepTime: prod.prepTime || '',
          extras: (prod.extras || []).slice(0, 12),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const promo of DEMO_PROMOTIONS) {
        await setDoc(doc(db, 'promotions', promo.id), {
          title: promo.title,
          description: promo.description,
          code: promo.code,
          discountPercent: promo.discountPercent,
          minSubtotal: promo.minSubtotal,
          active: promo.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefreshStorefront();
      notify('ok', 'Datos de demostración guardados en Firestore correctamente.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'seed_demo');
      } catch {
        notify('err', 'No se pudieron guardar los datos de demostración. Verifica permisos de administrador.');
      }
    } finally {
      setBusy(false);
    }
  };

  // Upload image to Firebase Storage
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('err', 'Selecciona únicamente archivos de imagen (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('err', 'La imagen supera el límite máximo de 5 MB.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const safeName = `${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, '')) || 'producto'}.${
        file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'jpg'
      }`;
      const fileRef = storageRef(storage, `products/${safeName}`);
      await uploadBytes(fileRef, file);
      const url = await getDownloadURL(fileRef);
      setProdImage(url);
      notify('ok', 'Fotografía subida a Firebase Storage.');
    } catch {
      notify(
        'err',
        'Firebase Storage aún no está habilitado o sus reglas bloquean la subida. Puedes usar una URL HTTPS o elegir una foto del banco local.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdDesc('');
    setProdPrice('6.90');
    setProdImage('');
    setProdPrepTime('12–15 min');
    setProdPromoLabel('');
    setProdAvailable(true);
    setProdFeatured(false);
    setProdIsPromo(false);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(prodName, 100);
    const cleanDesc = sanitizeText(prodDesc, 500);
    const price = Number(prodPrice);
    const cleanImg = prodImage.trim();

    if (cleanName.length < 2 || cleanDesc.length < 4 || !Number.isFinite(price) || price <= 0) {
      notify('err', 'Completa nombre, descripción y un precio USD válido mayor a 0.');
      return;
    }
    if (!isValidHttpUrl(cleanImg)) {
      notify('err', 'La URL de imagen debe iniciar con https:// o ser una ruta local válida.');
      return;
    }

    const cat = categories.find((c) => c.id === prodCatId) || categories[0];
    const id = editingProductId || generateSafeId('prod');
    setBusy(true);
    try {
      const existingProd = editingProductId ? products.find((p) => p.id === editingProductId) : null;
      const base = {
        name: cleanName,
        categoryId: cat?.id || 'hamburguesas',
        categoryName: cat?.name || 'Hamburguesas',
        description: cleanDesc,
        price: Number(price.toFixed(2)),
        imageUrl: cleanImg,
        available: prodAvailable,
        featured: prodFeatured,
        isPromo: prodIsPromo,
        promoLabel: sanitizeText(prodPromoLabel, 40),
        prepTime: sanitizeText(prodPrepTime, 40),
        extras: (existingProd?.extras || []).slice(0, 12),
      };

      const docRef = doc(db, 'products', id);
      if (editingProductId) {
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          await updateDoc(docRef, { ...base, updatedAt: serverTimestamp() });
        } else {
          await setDoc(docRef, { ...base, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        }
      } else {
        await setDoc(docRef, { ...base, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await onRefreshStorefront();
      resetProductForm();
      notify('ok', editingProductId ? 'Producto actualizado.' : 'Producto creado en Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
      } catch {
        notify('err', 'Error al guardar el producto. Verifica permisos de administrador.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleProductAvailable = async (product: Product) => {
    setBusy(true);
    try {
      const docRef = doc(db, 'products', product.id);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        await setDoc(docRef, {
          name: product.name,
          categoryId: product.categoryId,
          categoryName: product.categoryName,
          description: product.description,
          price: product.price,
          imageUrl: product.imageUrl || '',
          available: !product.available,
          featured: product.featured,
          isPromo: product.isPromo,
          promoLabel: product.promoLabel || '',
          prepTime: product.prepTime || '',
          extras: (product.extras || []).slice(0, 12),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, {
          available: !product.available,
          updatedAt: serverTimestamp(),
        });
      }
      await onRefreshStorefront();
      notify('ok', `Disponibilidad de ${product.name} actualizada.`);
    } catch {
      notify('err', 'No se pudo actualizar el estado del producto.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'products', id));
      await onRefreshStorefront();
      notify('ok', 'Producto eliminado de Firestore.');
    } catch {
      notify('err', 'No se pudo eliminar el producto.');
    } finally {
      setBusy(false);
    }
  };

  // Category CRUD
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(catName, 60);
    const slug = slugify(cleanName);
    const orderNum = Number(catOrder);
    if (cleanName.length < 2 || !slug) {
      notify('err', 'Ingresa un nombre válido para la categoría.');
      return;
    }
    const id = editingCatId || slug;
    setBusy(true);
    try {
      const refDoc = doc(db, 'categories', id);
      const payload = {
        name: cleanName,
        slug,
        description: sanitizeText(catDesc, 200),
        order: Number.isFinite(orderNum) ? orderNum : 1,
        active: catActive,
      };
      const snap = await getDoc(refDoc);
      if (snap.exists()) {
        await updateDoc(refDoc, { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(refDoc, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await onRefreshStorefront();
      setEditingCatId(null);
      setCatName('');
      setCatDesc('');
      setCatOrder('1');
      setCatActive(true);
      notify('ok', 'Categoría guardada correctamente.');
    } catch {
      notify('err', 'No se pudo guardar la categoría.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'categories', id));
      await onRefreshStorefront();
      notify('ok', 'Categoría eliminada.');
    } catch {
      notify('err', 'No se pudo eliminar la categoría.');
    } finally {
      setBusy(false);
    }
  };

  // Promotion CRUD
  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const pct = Number(promoPercent);
    const min = Number(promoMin);
    if (promoTitle.trim().length < 2 || code.length < 2 || pct < 1 || pct > 90) {
      notify('err', 'Revisa el título, código (mayúsculas/números) y porcentaje (1–90).');
      return;
    }
    const id = editingPromoId || generateSafeId('promo');
    setBusy(true);
    try {
      const refDoc = doc(db, 'promotions', id);
      const payload = {
        title: sanitizeText(promoTitle, 100),
        description: sanitizeText(promoDesc || 'Promoción especial por tiempo limitado.', 300),
        code,
        discountPercent: pct,
        minSubtotal: Math.max(0, Number.isFinite(min) ? min : 0),
        active: promoActive,
      };
      const snap = await getDoc(refDoc);
      if (snap.exists()) {
        await updateDoc(refDoc, { ...payload, updatedAt: serverTimestamp() });
      } else {
        await setDoc(refDoc, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await onRefreshStorefront();
      setEditingPromoId(null);
      setPromoTitle('');
      setPromoDesc('');
      setPromoCode('');
      setPromoPercent('10');
      setPromoMin('10');
      setPromoActive(true);
      notify('ok', 'Promoción guardada.');
    } catch {
      notify('err', 'Error al guardar la promoción.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePromo = async (id: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'promotions', id));
      await onRefreshStorefront();
      notify('ok', 'Promoción eliminada.');
    } catch {
      notify('err', 'Error al eliminar la promoción.');
    } finally {
      setBusy(false);
    }
  };

  // Order status update
  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      notify('ok', `Pedido actualizado a "${ORDER_STATUS_LABELS[status]}".`);
    } catch {
      notify('err', 'No se pudo actualizar el estado del pedido.');
    } finally {
      setBusy(false);
    }
  };

  // Message actions
  const handleMarkMessageRead = async (id: string) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'messages', id), { status: 'leido' });
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'leido' } : m)));
      notify('ok', 'Mensaje marcado como leído.');
    } catch {
      notify('err', 'No se pudo actualizar el mensaje.');
    } finally {
      setBusy(false);
    }
  };

  // Business settings save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, 'settings', 'business'), {
        brandName: sanitizeText(bizDraft.brandName, 80),
        tagline: sanitizeText(bizDraft.tagline, 180),
        logoUrl: isValidHttpUrl(bizDraft.logoUrl || '') ? bizDraft.logoUrl || '' : '',
        whatsappNumber: sanitizeText(bizDraft.whatsappNumber, 25),
        phone: sanitizeText(bizDraft.phone, 30),
        email: sanitizeText(bizDraft.email, 120),
        address: sanitizeText(bizDraft.address, 240),
        city: sanitizeText(bizDraft.city, 80),
        schedule: sanitizeText(bizDraft.schedule, 300),
        lat: Number(bizDraft.lat) || -0.180653,
        lng: Number(bizDraft.lng) || -78.467834,
        deliveryFee: Math.max(0, Number(bizDraft.deliveryFee) || 0),
        freeDeliveryThreshold: Math.max(0, Number(bizDraft.freeDeliveryThreshold) || 0),
        instagramUrl: sanitizeText(bizDraft.instagramUrl || '', 300),
        facebookUrl: sanitizeText(bizDraft.facebookUrl || '', 300),
        tiktokUrl: sanitizeText(bizDraft.tiktokUrl || '', 300),
        updatedAt: serverTimestamp(),
      });
      await onRefreshStorefront();
      notify('ok', 'Configuración del negocio actualizada en Firestore.');
    } catch {
      notify('err', 'No se pudo guardar la configuración.');
    } finally {
      setBusy(false);
    }
  };

  // Sales statistics from real orders only
  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelado');
    const revenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const avgTicket = validOrders.length > 0 ? revenue / validOrders.length : 0;
    const byStatus: Record<string, number> = {
      Pendiente: 0,
      Preparando: 0,
      'En camino': 0,
      Entregado: 0,
    };
    validOrders.forEach((o) => {
      const label = ORDER_STATUS_LABELS[o.status];
      if (label in byStatus) byStatus[label] += o.total;
    });
    const chartData = Object.entries(byStatus).map(([estado, ventas]) => ({
      estado,
      ventas: Number(ventas.toFixed(2)),
    }));
    return {
      totalOrders: orders.length,
      validCount: validOrders.length,
      revenue,
      avgTicket,
      chartData,
    };
  }, [orders]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-zinc-600">
        Verificando sesión...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-xl bg-neutral-950 text-yellow-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-neutral-950">
              Panel administrativo
            </h1>
            <p className="text-sm text-zinc-600 mt-2">
              Inicia sesión con tu cuenta autorizada de Google para gestionar productos, precios, pedidos, promociones y datos del local.
            </p>
          </div>
          {authError && (
            <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogin}
            className="w-full py-3 px-5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
          >
            Iniciar sesión con Google
          </button>
          <p className="text-xs text-zinc-500">
            Acceso restringido a administradores autorizados en Firebase Authentication.
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="font-display text-3xl font-bold uppercase text-neutral-950">
            Acceso no autorizado
          </h1>
          <p className="text-sm text-zinc-600">
            La cuenta <strong>{user.email}</strong> no tiene privilegios administrativos. Agrega su UID en la colección <code className="text-xs bg-zinc-100 px-1 py-0.5 rounded">admins</code> de Firestore o ingresa con la cuenta administradora.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="px-5 py-2.5 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    );
  }

  const TABS: { id: AdminTab; label: string }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'productos', label: 'Productos' },
    { id: 'categorias', label: 'Categorías' },
    { id: 'promociones', label: 'Promociones' },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'mensajes', label: 'Mensajes' },
    { id: 'configuracion', label: 'Configuración' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top admin header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-semibold text-orange-600">Sesión verificada · {user.email}</p>
          <h1 className="font-display text-4xl font-bold uppercase text-neutral-950 tracking-tight">
            Panel administrativo
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-semibold text-neutral-900 transition-colors cursor-pointer min-h-[40px]"
          >
            <Database className="w-4 h-4 text-orange-600" />
            Cargar datos demo en Firestore
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </div>

      {statusNotice && (
        <div
          className={`p-3.5 rounded-lg border text-sm font-medium flex items-center gap-2 ${
            statusNotice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {statusNotice.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-200">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] ${
              tab === item.id
                ? 'bg-red-600 text-white'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:border-neutral-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* RESUMEN */}
      {tab === 'resumen' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 font-medium">Ventas registradas (USD)</p>
              <p className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
                {formatUSD(stats.revenue)}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 font-medium">Pedidos recibidos</p>
              <p className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
                {stats.totalOrders}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 font-medium">Ticket promedio</p>
              <p className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
                {formatUSD(stats.avgTicket)}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 font-medium">Productos activos</p>
              <p className="font-display text-3xl font-bold text-neutral-950 tabular-nums mt-1">
                {products.filter((p) => p.available).length} / {products.length}
              </p>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <h2 className="font-display text-2xl font-bold uppercase text-neutral-950 mb-4">
              Estadísticas de ventas por estado
            </h2>
            {loadingAdminData ? (
              <p className="text-sm text-zinc-500 py-10 text-center">Cargando estadísticas...</p>
            ) : stats.validCount === 0 ? (
              <p className="text-sm text-zinc-600 py-10 text-center">
                Aún no hay pedidos registrados en Firestore. Cuando ingresen pedidos desde el carrito, aquí aparecerán las métricas y el gráfico en tiempo real.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                    <XAxis dataKey="estado" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(val) => formatUSD(Number(val))} />
                    <Bar dataKey="ventas" fill="#dc2626" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCTOS */}
      {tab === 'productos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-2xl font-bold uppercase text-neutral-950">
              {editingProductId ? 'Editar producto' : 'Nuevo producto'}
            </h2>
            <input
              type="text"
              required
              placeholder="Nombre del producto"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={prodCatId}
                onChange={(e) => setProdCatId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                placeholder="Precio USD"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
            </div>
            <textarea
              rows={3}
              required
              placeholder="Descripción breve e ingredientes"
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <div className="space-y-2">
              <input
                type="text"
                placeholder="URL de fotografía (https:// o /src/assets/...)"
                value={prodImage}
                onChange={(e) => setProdImage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
              <div className="flex flex-wrap gap-1.5">
                {PHOTO_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setProdImage(p.url)}
                    className="px-2.5 py-1 text-xs rounded border border-zinc-200 hover:border-red-600 text-zinc-700 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-900 cursor-pointer pt-1">
                <Upload className="w-3.5 h-3.5 text-red-600" />
                <span>{uploadingPhoto ? 'Subiendo foto...' : 'Subir foto a Firebase Storage'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Tiempo prep. (ej: 12 min)"
                value={prodPrepTime}
                onChange={(e) => setProdPrepTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Etiqueta promo opcional"
                value={prodPromoLabel}
                onChange={(e) => setProdPromoLabel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-zinc-700">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={prodAvailable} onChange={(e) => setProdAvailable(e.target.checked)} />
                Disponible
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={prodFeatured} onChange={(e) => setProdFeatured(e.target.checked)} />
                Destacado en Inicio
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={prodIsPromo} onChange={(e) => setProdIsPromo(e.target.checked)} />
                Combo / Promo
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {editingProductId ? 'Actualizar' : 'Crear producto'}
              </button>
              {editingProductId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="px-4 py-2.5 rounded-lg border border-zinc-300 text-sm cursor-pointer"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-600">
                  <tr>
                    <th className="px-4 py-3">Producto</th>
                    <th className="px-4 py-3">Precio</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-zinc-50/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-neutral-950">{prod.name}</p>
                        <p className="text-xs text-zinc-500">{prod.categoryName}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {formatUSD(prod.price)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleProductAvailable(prod)}
                          className={`text-xs font-semibold underline cursor-pointer ${
                            prod.available ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {prod.available ? 'Activo' : 'Desactivado'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProductId(prod.id);
                            setProdName(prod.name);
                            setProdCatId(prod.categoryId);
                            setProdDesc(prod.description);
                            setProdPrice(String(prod.price));
                            setProdImage(prod.imageUrl || '');
                            setProdPrepTime(prod.prepTime || '');
                            setProdPromoLabel(prod.promoLabel || '');
                            setProdAvailable(prod.available);
                            setProdFeatured(prod.featured);
                            setProdIsPromo(prod.isPromo);
                          }}
                          aria-label={`Editar ${prod.name}`}
                          className="p-1.5 text-zinc-600 hover:text-neutral-950 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod.id)}
                          aria-label={`Eliminar ${prod.name}`}
                          className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIAS */}
      {tab === 'categorias' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSaveCategory} className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-2xl font-bold uppercase text-neutral-950">
              {editingCatId ? 'Editar categoría' : 'Nueva categoría'}
            </h2>
            <input
              type="text"
              required
              placeholder="Nombre (ej: Postres)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Descripción breve"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <input
              type="number"
              min="0"
              placeholder="Orden de aparición"
              value={catOrder}
              onChange={(e) => setCatOrder(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
            />
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={catActive} onChange={(e) => setCatActive(e.target.checked)} />
              Categoría visible en menú
            </label>
            <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer">
              Guardar categoría
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-600">
                <tr>
                  <th className="px-4 py-3">Orden</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td className="px-4 py-3 tabular-nums">{cat.order}</td>
                    <td className="px-4 py-3 font-semibold">{cat.name}</td>
                    <td className="px-4 py-3 text-xs">{cat.active ? 'Activa' : 'Oculta'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatName(cat.name);
                          setCatDesc(cat.description || '');
                          setCatOrder(String(cat.order));
                          setCatActive(cat.active);
                        }}
                        className="p-1.5 text-zinc-600 hover:text-neutral-950 cursor-pointer"
                        aria-label={`Editar ${cat.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Eliminar ${cat.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROMOCIONES */}
      {tab === 'promociones' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSavePromo} className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-2xl font-bold uppercase text-neutral-950">
              {editingPromoId ? 'Editar cupón' : 'Nueva promoción'}
            </h2>
            <input
              type="text"
              required
              placeholder="Título de la promoción"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <textarea
              rows={2}
              placeholder="Descripción breve"
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Código (ej: FUEGO10)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg uppercase"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="1"
                max="90"
                required
                placeholder="% descuento"
                value={promoPercent}
                onChange={(e) => setPromoPercent(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
              <input
                type="number"
                min="0"
                step="0.5"
                required
                placeholder="Subtotal mínimo USD"
                value={promoMin}
                onChange={(e) => setPromoMin(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={promoActive} onChange={(e) => setPromoActive(e.target.checked)} />
              Cupón activo
            </label>
            <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer">
              Guardar promoción
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {promotions.map((promo) => (
              <div key={promo.id} className="bg-white border border-zinc-200 rounded-xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-orange-600">
                    {promo.code} · {promo.discountPercent}% OFF · Desde {formatUSD(promo.minSubtotal)} · {promo.active ? 'Activa' : 'Pausada'}
                  </p>
                  <h3 className="font-display text-xl font-bold text-neutral-950 mt-0.5">{promo.title}</h3>
                  <p className="text-sm text-zinc-600">{promo.description}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPromoId(promo.id);
                      setPromoTitle(promo.title);
                      setPromoDesc(promo.description);
                      setPromoCode(promo.code);
                      setPromoPercent(String(promo.discountPercent));
                      setPromoMin(String(promo.minSubtotal));
                      setPromoActive(promo.active);
                    }}
                    className="p-2 text-zinc-600 hover:text-neutral-950 cursor-pointer"
                    aria-label={`Editar ${promo.code}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePromo(promo.id)}
                    className="p-2 text-zinc-400 hover:text-red-600 cursor-pointer"
                    aria-label={`Eliminar ${promo.code}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PEDIDOS */}
      {tab === 'pedidos' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-600">
              No hay pedidos registrados en Firestore todavía.
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-2xl font-bold text-neutral-950 tabular-nums">
                      {order.orderCode} · {formatUSD(order.total)}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {order.customerName} · {order.customerPhone} · {order.deliveryType === 'domicilio' ? 'Domicilio' : 'Retiro'} · {order.paymentMethod}
                    </p>
                  </div>
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                    className="px-3 py-2 text-xs font-semibold border border-zinc-300 rounded-lg bg-zinc-50"
                  >
                    {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                      <option key={st} value={st}>{ORDER_STATUS_LABELS[st]}</option>
                    ))}
                  </select>
                </div>
                {order.customerAddress && (
                  <p className="text-xs text-zinc-600">Dirección: {order.customerAddress}</p>
                )}
                <ul className="text-sm text-zinc-700 space-y-1 border-t border-zinc-100 pt-2">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex justify-between gap-2">
                      <span>
                        {item.quantity}x {item.name}
                        {item.extras?.length ? ` (${item.extras.join(', ')})` : ''}
                      </span>
                      <span className="tabular-nums font-medium">{formatUSD(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}

      {/* MENSAJES */}
      {tab === 'mensajes' && (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-600">
              No hay mensajes de contacto recibidos todavía.
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-neutral-950">{msg.subject}</h3>
                    <p className="text-xs text-zinc-500">
                      {msg.fullName} · {msg.email} · {msg.phone} · {msg.status === 'nuevo' ? 'Nuevo' : 'Leído'}
                    </p>
                  </div>
                  {msg.status === 'nuevo' && (
                    <button
                      type="button"
                      onClick={() => handleMarkMessageRead(msg.id)}
                      className="text-xs font-semibold text-red-600 underline cursor-pointer"
                    >
                      Marcar leído
                    </button>
                  )}
                </div>
                <p className="text-sm text-zinc-700 pt-1">{msg.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* CONFIGURACION */}
      {tab === 'configuracion' && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-2xl font-bold uppercase text-neutral-950">
            Datos del negocio, horarios y contacto
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Nombre comercial</label>
              <input type="text" required value={bizDraft.brandName} onChange={(e) => setBizDraft({ ...bizDraft, brandName: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">WhatsApp (con código país)</label>
              <input type="text" required value={bizDraft.whatsappNumber} onChange={(e) => setBizDraft({ ...bizDraft, whatsappNumber: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Eslogan</label>
              <input type="text" required value={bizDraft.tagline} onChange={(e) => setBizDraft({ ...bizDraft, tagline: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">URL del logotipo (opcional)</label>
              <input type="text" value={bizDraft.logoUrl || ''} onChange={(e) => setBizDraft({ ...bizDraft, logoUrl: e.target.value })} placeholder="https://..." className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Teléfono visible</label>
              <input type="text" required value={bizDraft.phone} onChange={(e) => setBizDraft({ ...bizDraft, phone: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Correo electrónico</label>
              <input type="email" required value={bizDraft.email} onChange={(e) => setBizDraft({ ...bizDraft, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Dirección del establecimiento</label>
              <input type="text" required value={bizDraft.address} onChange={(e) => setBizDraft({ ...bizDraft, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Ciudad / País</label>
              <input type="text" required value={bizDraft.city} onChange={(e) => setBizDraft({ ...bizDraft, city: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Horarios de atención</label>
              <input type="text" required value={bizDraft.schedule} onChange={(e) => setBizDraft({ ...bizDraft, schedule: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Latitud (Google Maps)</label>
              <input type="number" step="any" value={bizDraft.lat} onChange={(e) => setBizDraft({ ...bizDraft, lat: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Longitud (Google Maps)</label>
              <input type="number" step="any" value={bizDraft.lng} onChange={(e) => setBizDraft({ ...bizDraft, lng: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Costo de envío (USD)</label>
              <input type="number" step="0.25" min="0" value={bizDraft.deliveryFee} onChange={(e) => setBizDraft({ ...bizDraft, deliveryFee: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Envío gratis desde (USD)</label>
              <input type="number" step="1" min="0" value={bizDraft.freeDeliveryThreshold} onChange={(e) => setBizDraft({ ...bizDraft, freeDeliveryThreshold: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Instagram URL</label>
              <input type="text" value={bizDraft.instagramUrl || ''} onChange={(e) => setBizDraft({ ...bizDraft, instagramUrl: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Facebook URL</label>
              <input type="text" value={bizDraft.facebookUrl || ''} onChange={(e) => setBizDraft({ ...bizDraft, facebookUrl: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">TikTok URL</label>
              <input type="text" value={bizDraft.tiktokUrl || ''} onChange={(e) => setBizDraft({ ...bizDraft, tiktokUrl: e.target.value })} className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg" />
            </div>
          </div>
          <button type="submit" disabled={busy} className="px-6 py-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer">
            Guardar configuración
          </button>
        </form>
      )}
    </div>
  );
}
