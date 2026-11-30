import Link from "next/link";
import { TreePine, ArrowLeft, MapPin } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-tint text-primary">
        <TreePine className="h-8 w-8" />
      </div>
      <h1 className="mt-6 font-heading text-3xl font-semibold text-ink">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">
        Maaf, halaman atau data Ruang Terbuka Hijau yang Anda cari tidak tersedia
        atau telah dipindahkan.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>
        <Link
          href="/peta"
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-line bg-white px-5 py-2.5 text-sm font-medium text-primary hover:bg-primary-tint"
        >
          <MapPin className="h-4 w-4" />
          Buka Peta RTH
        </Link>
      </div>
    </div>
  );
}

