import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Annal Embroidery — Computerized Bridal & Custom Embroidery in Kallakurichi",
  description:
    "Single-frame 20×48 inch computerized embroidery in Kallakurichi, Tamil Nadu. Bridal blouses, saree pallus, kurtis, lehenga kalis, and custom logos with transparent starting prices.",
  openGraph: {
    title: "Annal Embroidery — Kallakurichi",
    description:
      "Single-frame 20×48 inch computerized embroidery for bridal blouses, saree pallus, kurtis, lehenga kalis, and custom logos.",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/bridal-magenta-medallion.jpg",
        width: 640,
        height: 960,
        alt: "Annal Embroidery single-frame bridal embroidery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Annal Embroidery — Kallakurichi",
    description:
      "Single-frame 20×48 inch computerized embroidery for bridal blouses, saree pallus, kurtis, lehenga kalis, and custom logos.",
    images: ["/images/bridal-magenta-medallion.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
