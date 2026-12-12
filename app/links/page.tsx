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
  /** true: no se muestra (por ejemplo, hasta tener el link real). */
  hidden?: boolean;
};

type Branch = {
  name: string;
  /** Sin dirección todavía: se muestra "Dirección a confirmar" y no aparece "Cómo llegar". */
  address?: string;
  mapsUrl?: string;
  /** WhatsApp de la sucursal: 549 + característica + número, sin espacios ni guiones. */
  whatsapp: string;
  /** Un renglón por cada grupo de días. */
  hours: string[];
  /** Foto en public/links/ (reemplazala por una propia con el mismo nombre). */
  photo: string;
  /** Qué parte de la foto se ve si no entra entera (por defecto, el centro). */
  photoPosition?: string;
};

// ───────────── Datos de la página: textos, links y fotos ─────────────

const WHATSAPP_NUMBER = "5493516457790";

/** Se muestra abajo de todo, junto al ©. */
const EMAIL = "distrilow@gmail.com";

/** Link de WhatsApp con el mensaje ya escrito. */
function whatsappUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** El botón destacado (verde, con pulso): el canal de WhatsApp. */
const WHATSAPP = {
  label: "Sumate a nuestro canal",
  href: "https://whatsapp.com/channel/0029VbDzm841t90jA3nsi33t",
};

/** Logo de WhatsApp (lucide no trae logos de marcas). */
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  );
}

const HOURS = [
  "Lun a Vie · 09:00 – 13:30 y 17:30 – 20:30",
  "Sábados · 09:00 – 13:30 y 18:00 – 21:00",
  "Domingos · Cerrado",
];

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
    name: "Santa Ana",
    address: "Santa Ana 5768",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Santa+Ana+5768%2C+C%C3%B3rdoba",
    whatsapp: WHATSAPP_NUMBER,
    hours: HOURS,
    photo: "/links/santana.webp",
    // Foto vertical: se encuadra arriba para que se vea el cartel.
    photoPosition: "object-[center_15%]",
  },
  {
    name: "Congreso",
    address: "Congreso 5396",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Congreso+5396%2C+C%C3%B3rdoba",
    whatsapp: "5493513406565",
    hours: HOURS,
    photo: "/links/congreso.webp",
    // Foto vertical con mucho techo: se encuadra abajo para que se vean góndolas y ofertas.
    photoPosition: "object-[center_65%]",
  },
];

// Desactivados por ahora (hidden: true): no se muestran. Si los tres quedan
// ocultos, tampoco aparece el título "Más links".
const MORE_LINKS: LinkItem[] = [
  { label: "Facebook", href: "https://facebook.com/distrilow", icon: Facebook, hidden: true },
  { label: "TikTok", href: "https://tiktok.com/@distrilow", icon: Music2, hidden: true },
  {
    label: "Email",
    detail: EMAIL,
    href: `mailto:${EMAIL}`,
    icon: Mail,
    hidden: true,
  },
];
const VISIBLE_MORE_LINKS = MORE_LINKS.filter((link) => !link.hidden);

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
            <WhatsAppIcon className="h-6 w-6" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col text-left">
            <span className="text-lg font-bold">{WHATSAPP.label}</span>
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
                      className={`object-cover transition duration-700 group-hover:scale-110 ${
                        branch.photoPosition ?? ""
                      }`}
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
                      {branch.address ?? "Dirección a confirmar"}
                    </p>
                    <div className="flex items-start gap-2 text-sm text-white/85">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      <ul className="flex flex-col gap-0.5">
                        {branch.hours.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <a
                        href={safeHref(
                          whatsappUrl(
                            branch.whatsapp,
                            `¡Hola! Te escribo por la sucursal ${branch.name}.`,
                          ),
                        )}
                        {...external}
                        className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] font-semibold text-white transition hover:bg-[#20bd5a] active:scale-[0.98]"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden />
                        WhatsApp
                      </a>
                      {branch.mapsUrl && (
                        <a
                          href={safeHref(branch.mapsUrl)}
                          {...external}
                          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-black transition hover:bg-white/90 active:scale-[0.98]"
                        >
                          <Navigation className="h-4 w-4 transition group-hover:rotate-12" aria-hidden />
                          Cómo llegar
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {VISIBLE_MORE_LINKS.length > 0 && (
          <>
            <SectionTitle order={ORDER_MORE}>Más links</SectionTitle>
            <nav className="flex w-full flex-col gap-3" aria-label="Más links">
              {VISIBLE_MORE_LINKS.map((link, index) => (
                <LinkButton key={link.label} {...link} order={ORDER_MORE + 1 + index} />
              ))}
            </nav>
          </>
        )}

        <p className="pt-6 text-center text-xs text-white/50">
          © {new Date().getFullYear()} DistriLow ·{" "}
          <a
            href={safeHref(`mailto:${EMAIL}`)}
            className="underline-offset-2 transition hover:text-white hover:underline"
          >
            {EMAIL}
          </a>
        </p>
      </main>
    </div>
  );
}
