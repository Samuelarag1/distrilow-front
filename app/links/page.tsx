import type { CSSProperties, ReactNode } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import {
  ChevronRight,
  Clock,
  Facebook,
  FileText,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Navigation,
  type LucideIcon,
} from "lucide-react";

export const metadata: Metadata = {
  title: "DistriLow | Links",
  description: "WhatsApp, redes, sucursales y más de DistriLow.",
};

type LinkItem = {
  label: string;
  detail?: string;
  href: string;
  icon: LucideIcon;
  /** Color del círculo del ícono (por defecto, blanco translúcido). */
  iconClassName?: string;
};

type Branch = {
  name: string;
  address: string;
  hours: string;
  /** Foto en public/links/ (reemplazala por una propia con el mismo nombre). */
  photo: string;
  mapsUrl: string;
};

// ───────────── EJEMPLOS: reemplazá textos, links y fotos por los reales ─────────────

/** El botón destacado (verde, con pulso). */
const WHATSAPP: LinkItem = {
  label: "Pedí por WhatsApp",
  detail: "351 645-7790",
  href: "https://wa.me/5493516457790",
  icon: MessageCircle,
};

const MAIN_LINKS: LinkItem[] = [
  {
    label: "Lista de precios",
    detail: "Precios minoristas y mayoristas",
    href: "https://docs.google.com/spreadsheets/d/1vmt71D3RldbUofu14jw5_6itM40KuQWrGf5K5Lt6xnM/edit?gid=1801369210#gid=1801369210",
    icon: FileText,
    iconClassName: "bg-primary shadow-lg shadow-primary/40",
  },
  {
    label: "Instagram",
    detail: "@distri.low",
    href: "https://www.instagram.com/distri.low/",
    icon: Instagram,
    iconClassName: "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] shadow-lg shadow-[#d62976]/40",
  },
];

const BRANCHES: Branch[] = [
  {
    name: "Sucursal Centro",
    address: "Dirección de ejemplo 123",
    hours: "Lun a Sáb · 8 a 20 h",
    photo: "/links/sucursal-1.webp",
    mapsUrl: "https://maps.google.com/?q=Direccion+de+ejemplo+123",
  },
  {
    name: "Sucursal Norte",
    address: "Dirección de ejemplo 456",
    hours: "Lun a Sáb · 8 a 20 h",
    photo: "/links/sucursal-2.webp",
    mapsUrl: "https://maps.google.com/?q=Direccion+de+ejemplo+456",
  },
];

const MORE_LINKS: LinkItem[] = [
  { label: "Facebook", href: "https://facebook.com/distrilow", icon: Facebook },
  { label: "TikTok", href: "https://tiktok.com/@distrilow", icon: Music2 },
  { label: "Email", detail: "contacto@ejemplo.com", href: "mailto:contacto@ejemplo.com", icon: Mail },
];

// ──────────────────────────────────────────────────────────────────────────────

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * Solo links https:// o mailto:. Cualquier otro (javascript:, http:, data:…),
 * por ejemplo pegado por error al completar las listas, queda desactivado.
 */
function safeHref(href: string): string {
  try {
    const { protocol } = new URL(href);
    return protocol === "https:" || protocol === "mailto:" ? href : "#";
  } catch {
    return "#";
  }
}

/** Entrada escalonada: el bloque número `order` aparece un poco después del anterior. */
function rise(order: number): { className: string; style: CSSProperties } {
  return { className: "links-rise", style: { animationDelay: `${order * 80}ms` } };
}

// Orden de aparición de cada bloque.
const ORDER_MAIN = 3;
const ORDER_BRANCHES = ORDER_MAIN + MAIN_LINKS.length;
const ORDER_MORE = ORDER_BRANCHES + 1 + BRANCHES.length;

function LinkButton({
  label,
  detail,
  href,
  icon: Icon,
  iconClassName,
  order,
}: LinkItem & { order: number }) {
  const anim = rise(order);
  return (
    <a
      href={safeHref(href)}
      {...(href.startsWith("mailto:") ? {} : external)}
      style={anim.style}
      className={`${anim.className} group flex min-h-14 w-full items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-white shadow-lg shadow-black/20 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/20 active:scale-[0.98]`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition group-hover:scale-110 ${
          iconClassName ?? "bg-white/15 group-hover:bg-white/25"
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="font-semibold">{label}</span>
        {detail && <span className="truncate text-sm text-white/70">{detail}</span>}
      </span>
      <ChevronRight
        className="h-5 w-5 shrink-0 text-white/50 transition group-hover:translate-x-1 group-hover:text-white"
        aria-hidden
      />
    </a>
  );
}

function SectionTitle({ children, order }: { children: ReactNode; order: number }) {
  const anim = rise(order);
  return (
    <h2
      style={anim.style}
      className={`${anim.className} flex w-full items-center gap-3 px-1 pt-2 text-xs font-semibold uppercase tracking-widest text-white/80`}
    >
      {children}
      <span className="h-px flex-1 bg-gradient-to-r from-white/40 to-transparent" />
    </h2>
  );
}

export default function LinksPage() {
  const whatsapp = rise(2);
  const WhatsIcon = WHATSAPP.icon;

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      {/* Fondo fijo con zoom lento y una capa oscura para que el texto se lea. */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <Image
          src="/links/fondo.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="links-zoom object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/75 to-black/95" />
        <div className="absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/40 blur-3xl" />
      </div>

      <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-10 pt-12">
        {/* Logo sobre un círculo negro suave. */}
        <div
          {...rise(0)}
          className="links-rise grid h-32 w-32 place-items-center rounded-full bg-black/40 backdrop-blur-sm"
        >
          <Image
            src="/icon-192x192.png"
            alt="DistriLow"
            width={88}
            height={88}
            priority
            className="object-contain"
          />
        </div>

        <div {...rise(1)} className="links-rise text-center text-white">
          <h1 className="bg-gradient-to-r from-white via-white to-white/70 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            DistriLow
          </h1>
          <p className="mt-1 text-sm text-white/75">Distribuidora · Precios mayoristas y minoristas</p>
        </div>

        <a
          href={safeHref(WHATSAPP.href)}
          {...external}
          style={whatsapp.style}
          className={`${whatsapp.className} links-pulse group flex min-h-16 w-full items-center gap-4 rounded-2xl bg-[#25D366] px-5 py-3 text-white shadow-xl shadow-[#25D366]/30 transition duration-300 hover:-translate-y-0.5 hover:bg-[#20bd5a] active:scale-[0.98]`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
            <WhatsIcon className="h-6 w-6" aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-col text-left">
            <span className="text-lg font-bold">{WHATSAPP.label}</span>
            {WHATSAPP.detail && (
              <span className="text-sm text-white/90">{WHATSAPP.detail}</span>
            )}
          </span>
          <ChevronRight className="h-6 w-6 shrink-0 transition group-hover:translate-x-1" aria-hidden />
        </a>

        <nav className="flex w-full flex-col gap-3" aria-label="Redes">
          {MAIN_LINKS.map((link, index) => (
            <LinkButton key={link.label} {...link} order={ORDER_MAIN + index} />
          ))}
        </nav>

        <SectionTitle order={ORDER_BRANCHES}>Nuestras sucursales</SectionTitle>
        <div className="grid w-full gap-5">
          {BRANCHES.map((branch, index) => {
            const anim = rise(ORDER_BRANCHES + 1 + index);
            return (
              // Borde con degradé: un contenedor de 1px de padding con fondo en degradé.
              <article
                key={branch.name}
                style={anim.style}
                className={`${anim.className} group rounded-3xl bg-gradient-to-br from-white/50 via-white/10 to-primary/40 p-px shadow-2xl shadow-black/40 transition duration-300 hover:-translate-y-1`}
              >
                <div className="overflow-hidden rounded-[calc(1.5rem-1px)] bg-black/40 text-white backdrop-blur-xl">
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <Image
                      src={branch.photo}
                      alt={`Foto de ${branch.name}`}
                      fill
                      sizes="(max-width: 448px) 100vw, 448px"
                      className="object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-black shadow">
                      Sucursal {index + 1}
                    </span>
                    <h3 className="absolute bottom-3 left-4 right-4 text-xl font-bold drop-shadow">
                      {branch.name}
                    </h3>
                  </div>
                  <div className="flex flex-col gap-2 p-4">
                    <p className="flex items-start gap-2 text-sm text-white/85">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      {branch.address}
                    </p>
                    <p className="flex items-center gap-2 text-sm text-white/85">
                      <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                      {branch.hours}
                    </p>
                    <a
                      href={safeHref(branch.mapsUrl)}
                      {...external}
                      className="mt-2 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-white/90 active:scale-[0.98]"
                    >
                      <Navigation className="h-4 w-4 transition group-hover:rotate-12" aria-hidden />
                      Cómo llegar
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <SectionTitle order={ORDER_MORE}>Más links</SectionTitle>
        <nav className="flex w-full flex-col gap-3" aria-label="Más links">
          {MORE_LINKS.map((link, index) => (
            <LinkButton key={link.label} {...link} order={ORDER_MORE + 1 + index} />
          ))}
        </nav>

        <p className="pt-6 text-xs text-white/50">© {new Date().getFullYear()} DistriLow</p>
      </main>
    </div>
  );
}
