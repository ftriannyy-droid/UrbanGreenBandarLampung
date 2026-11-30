"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Kesalahan aplikasi:", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFEBEE] text-danger">
        <AlertTriangle className="h-8 w-8" />
      </div>
      <h1 className="mt-6 font-heading text-2xl font-semibold text-ink">
        Terjadi Kesalahan Sementara
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">
        Sistem mengalami kendala saat memuat halaman ini. Silakan muat ulang atau
        kembali ke beranda.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark"
        >
          <RotateCcw className="h-4 w-4" />
          Coba Lagi
        </button>
        <Link
          href="/"
          className="min-h-[44px] inline-flex items-center rounded-lg border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-gray-50"
        >
          Ke Beranda
        </Link>
      </div>
    </div>
  );
}

