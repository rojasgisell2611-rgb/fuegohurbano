import { Award, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { BusinessSettings, PageId } from '../types';
import { DEMO_TEAM, IMAGES } from '../data/demoData';

interface AboutPageProps {
  settings: BusinessSettings;
  onNavigate: (page: PageId) => void;
}

const VALUES = [
  {
    title: 'Frescura diaria',
    text: 'Seleccionamos vegetales, carnes y panes artesanales cada mañana para asegurar sabor y textura en cada orden.',
    icon: Award,
  },
  {
    title: 'Higiene rigurosa',
    text: 'Cocina abierta con protocolos estrictos de limpieza, cadena de frío y manipulación responsable de alimentos.',
    icon: ShieldCheck,
  },
  {
    title: 'Rapidez y calidez',
    text: 'Atendemos cada pedido con precisión y trato cercano, tanto en nuestro local como por WhatsApp.',
    icon: HeartHandshake,
  },
  {
    title: 'Innovación constante',
    text: 'Renovamos nuestras salsas, combos y temporadas para ofrecer siempre algo nuevo que disfrutar.',
    icon: Sparkles,
  },
];

export function AboutPage({ settings, onNavigate }: AboutPageProps) {
  return (
    <div>
      {/* Hero */}
      <section className="bg-neutral-950 text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <p className="text-sm font-semibold text-yellow-400">Quiénes somos</p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight leading-[1.05]">
              Pasión por la comida rápida bien hecha
            </h1>
            <p className="text-base text-zinc-300 leading-relaxed">
              {settings.brandName} nació con una idea simple: transformar los clásicos urbanos —hamburguesas, pizzas, hot dogs, salchipapas y alitas— en una experiencia memorable, honesta y accesible en USD.
            </p>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Lo que comenzó como una pequeña plancha artesanal para amigos y vecinos hoy es una cocina moderna que despacha cientos de pedidos frescos cada semana, manteniendo intacto el cuidado por cada salsa y cada detalle.
            </p>
          </div>
          <div className="rounded-2xl overflow-hidden border border-white/10 shadow-xl">
            <img
              src={IMAGES.interior}
              alt="Interior y cocina abierta de nuestro establecimiento"
              referrerPolicy="no-referrer"
              className="w-full aspect-[16/10] object-cover"
            />
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white border border-zinc-200 rounded-xl p-8 space-y-3">
            <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Misión</p>
            <h2 className="font-display text-3xl font-bold text-neutral-950 uppercase">
              Servir sabor real en minutos
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Preparar comidas rápidas artesanales con ingredientes frescos, porciones generosas y precios transparentes en dólares estadounidenses, brindando un servicio ágil, higiénico y cordial a cada cliente.
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-8 space-y-3">
            <p className="text-xs font-semibold text-orange-600 uppercase tracking-wider">Visión</p>
            <h2 className="font-display text-3xl font-bold text-neutral-950 uppercase">
              Ser la marca urbana favorita
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Consolidarnos como el referente gastronómico de comidas rápidas en nuestra ciudad, expandiendo nuestros puntos de entrega con tecnología de pedidos directa y manteniendo la calidad de nuestra cocina original.
            </p>
          </div>
        </div>

        {/* Institutional Values */}
        <div className="mt-16">
          <div className="max-w-xl mb-10">
            <p className="text-sm font-semibold text-orange-600 mb-1">Nuestra cultura</p>
            <h2 className="font-display text-4xl font-bold uppercase text-neutral-950 tracking-tight">
              Valores institucionales
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3"
                >
                  <span className="w-11 h-11 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-xl font-bold text-neutral-950">{val.title}</h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">{val.text}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Team */}
        <div className="mt-16">
          <div className="max-w-xl mb-10">
            <p className="text-sm font-semibold text-orange-600 mb-1">Personas detrás del fuego</p>
            <h2 className="font-display text-4xl font-bold uppercase text-neutral-950 tracking-tight">
              Nuestro equipo
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_TEAM.map((member) => (
              <article
                key={member.id}
                className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
              >
                <div className="w-14 h-14 rounded-full bg-neutral-950 text-yellow-400 flex items-center justify-center font-display text-xl font-bold">
                  {member.initials}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-bold text-neutral-950">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold text-red-600 mt-0.5">{member.role}</p>
                </div>
                <p className="text-sm text-zinc-600 leading-relaxed">{member.bio}</p>
              </article>
            ))}
          </div>
        </div>

        {/* Quality commitment */}
        <div className="mt-16 bg-neutral-950 text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight">
              Compromiso con la calidad, higiene y atención
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Trabajamos con cocina a la vista, empaques seguros de grado alimenticio y tiempos claros de preparación. Si tienes alergias, solicitudes especiales o pedidos para eventos, escríbenos antes de confirmar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('productos')}
            className="px-6 py-3 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-neutral-950 text-sm font-bold transition-colors cursor-pointer shrink-0 min-h-[44px]"
          >
            Ver menú completo
          </button>
        </div>
      </section>
    </div>
  );
}
