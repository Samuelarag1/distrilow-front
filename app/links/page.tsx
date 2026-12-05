import type { Metadata } from "next";
import Image from "next/image";
import { Instagram, MapPin, MessageCircle, type LucideIcon } from "lucide-react";

export const metadata: Metadata = {
  title: "DistriLow | Links",
  description: "WhatsApp, redes y sucursales de DistriLow.",
};

type LinkItem = { label: string; detail?: string; href: string; icon: LucideIcon };

// EJEMPLOS: reemplazá cada href (y los textos) por los reales.
const LINKS: LinkItem[] = [
  {
    label: "WhatsApp",
    detail: "Hacé tu pedido",
    href: "https://wa.me/5490000000000",
    icon: MessageCircle,
  },
  {
    label: "Instagram",
    detail: "@distrilow",
    href: "https://instagram.com/distrilow",
    icon: Instagram,
  },
  {
    label: "Sucursal 1",
    detail: "Dirección de ejemplo 123",
    href: "https://maps.google.com/?q=Direccion+de+ejemplo+123",
    icon: MapPin,
  },
  {
    label: "Sucursal 2",
    detail: "Dirección de ejemplo 456",
    href: "https://maps.google.com/?q=Direccion+de+ejemplo+456",
    icon: MapPin,
  },
];

export default function LinksPage() {
  return (
    <main className="flex min-h-dvh justify-center bg-gradient-to-b from-primary/10 via-background to-background px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        <Image
          src="/icon-192x192.png"
          alt="DistriLow"
          width={96}
          height={96}
          priority
          className="rounded-2xl shadow-md"
        />
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">DistriLow</h1>
          <p className="text-sm text-muted-foreground">Elegí a dónde ir</p>
        </div>

        <nav className="flex w-full flex-col gap-3">
          {LINKS.map(({ label, detail, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-14 w-full items-center gap-4 rounded-xl border bg-card px-4 py-3 shadow-sm transition active:scale-[0.98] hover:border-primary hover:shadow-md"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col text-left">
                <span className="font-semibold">{label}</span>
                {detail && (
                  <span className="truncate text-sm text-muted-foreground">{detail}</span>
                )}
              </span>
            </a>
          ))}
        </nav>

        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} DistriLow</p>
      </div>
    </main>
  );
}
