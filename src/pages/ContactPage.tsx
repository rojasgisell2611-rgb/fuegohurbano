import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Share2,
} from 'lucide-react';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { BusinessSettings } from '../types';
import {
  buildWhatsappUrl,
  generateSafeId,
  isValidEmail,
  isValidHttpUrl,
  isValidPhone,
  sanitizeText,
} from '../lib/utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { LocationMap } from '../components/LocationMap';

interface ContactPageProps {
  settings: BusinessSettings;
}

export function ContactPage({ settings }: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const waHref = buildWhatsappUrl(
    settings.whatsappNumber,
    `Hola ${settings.brandName}, tengo una consulta desde la sección de contacto.`
  );

  const safeIg = settings.instagramUrl && isValidHttpUrl(settings.instagramUrl) ? settings.instagramUrl : 'https://instagram.com';
  const safeFb = settings.facebookUrl && isValidHttpUrl(settings.facebookUrl) ? settings.facebookUrl : 'https://facebook.com';
  const safeTt = settings.tiktokUrl && isValidHttpUrl(settings.tiktokUrl) ? settings.tiktokUrl : 'https://tiktok.com';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSent(false);

    const cleanName = sanitizeText(fullName, 120);
    const cleanEmail = sanitizeText(email, 120);
    const cleanPhone = sanitizeText(phone, 30);
    const cleanSubject = sanitizeText(subject, 120);
    const cleanMessage = sanitizeText(message, 1500);

    if (cleanName.length < 2) {
      setError('Ingresa tus nombres y apellidos.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (!isValidPhone(cleanPhone)) {
      setError('Ingresa un número de teléfono válido.');
      return;
    }
    if (cleanSubject.length < 2) {
      setError('Indica el asunto de tu consulta.');
      return;
    }
    if (cleanMessage.length < 8) {
      setError('Escribe un mensaje de al menos 8 caracteres.');
      return;
    }

    setSending(true);
    const msgId = generateSafeId('msg');
    try {
      await setDoc(doc(collection(db, 'messages'), msgId), {
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject: cleanSubject,
        message: cleanMessage,
        status: 'nuevo',
        createdAt: serverTimestamp(),
      });
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `messages/${msgId}`);
      } catch {
        setError('No pudimos guardar el mensaje en este momento. También puedes escribirnos por WhatsApp.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-orange-600 mb-1">Estamos para atenderte</p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-neutral-950 tracking-tight">
          Contacto y ubicación
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-2">
          Escríbenos para pedidos corporativos, eventos, sugerencias o cualquier consulta sobre nuestro menú y cobertura de entrega.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Form */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold uppercase text-neutral-950 mb-5">
            Envíanos un mensaje
          </h2>

          {sent && (
            <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Mensaje recibido correctamente</p>
                <p className="text-emerald-800 mt-0.5">
                  Nuestro equipo revisará tu consulta y responderá lo antes posible.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nombres y apellidos *
                </label>
                <input
                  id="ct-name"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Tu nombre completo"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="ct-phone" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Número de teléfono *
                </label>
                <input
                  id="ct-phone"
                  type="tel"
                  required
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+593 99 123 4567"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ct-email" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Correo electrónico *
                </label>
                <input
                  id="ct-email"
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="ct-subject" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Asunto *
                </label>
                <input
                  id="ct-subject"
                  type="text"
                  required
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Pedido especial, consulta, evento..."
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ct-message" className="block text-xs font-semibold text-zinc-700 mb-1">
                Mensaje *
              </label>
              <textarea
                id="ct-message"
                rows={5}
                required
                maxLength={1500}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Cuéntanos en qué podemos ayudarte..."
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:border-red-600 focus:outline-none resize-y"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className="w-full sm:w-auto px-7 py-3 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-zinc-400 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              {sending ? 'Enviando mensaje...' : 'Enviar mensaje'}
            </button>
          </form>
        </div>

        {/* Info Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-neutral-950 text-white rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-bold uppercase">
              Información del local
            </h2>

            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Dirección</p>
                  <p className="text-zinc-300">{settings.address}</p>
                  <p className="text-zinc-400">{settings.city}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Horarios</p>
                  <p className="text-zinc-300">{settings.schedule}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Teléfono / WhatsApp</p>
                  <p className="text-zinc-300 tabular-nums">{settings.phone}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Correo</p>
                  <p className="text-zinc-300">{settings.email}</p>
                </div>
              </li>
            </ul>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#25D366] hover:bg-[#1ebe5a] text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              Chatear por WhatsApp ahora
            </a>

            <div className="pt-4 border-t border-white/10 flex items-center gap-3">
              <a
                href={safeIg}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={safeFb}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={safeTt}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="w-10 h-10 rounded-lg border border-white/15 flex items-center justify-center text-zinc-300 hover:text-yellow-400 hover:border-yellow-400/50 transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Google Map Section */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-bold uppercase text-neutral-950">
          Encuéntranos en el mapa
        </h2>
        <LocationMap settings={settings} />
      </section>
    </div>
  );
}
