import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import { Header } from "@/components/Header";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "UrbanGreen — Peta & Pelaporan RTH Bandar Lampung",
  description:
    "Platform digital pemetaan, informasi, dan pelaporan kondisi Ruang Terbuka Hijau (RTH) di Kota Bandar Lampung.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${poppins.variable}`}>
      <body className="flex min-h-screen flex-col bg-surface-canvas text-ink antialiased">
        <ToastProvider>
          <Header />
          <DemoBanner />
          <main className="flex-1">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}

