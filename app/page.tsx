"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Compass,
  FilePlus2,
  MapPin,
  SearchCheck,
  Sprout,
  TreePine,
} from "lucide-react";
import { fetchLatestReports, fetchRths, fetchStats } from "@/lib/api";
import { formatDateId, Report, Rth, StatsResponse } from "@/lib/types";
import {
  Card,
  ConditionBadge,
  EmptyState,
  Skeleton,
  StatusBadge,
} from "@/components/ui";

export default function HomePage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [rths, setRths] = useState<Rth[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetchStats(), fetchRths(), fetchLatestReports(5)])
      .then(([s, r, rep]) => {
        if (!active) return;
        setStats(s);
        setRths(r.slice(0, 4));
        setReports(rep);
      })
      .catch(() => {
        // Handled cleanly with empty states
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-12 pb-16">
      {/* Hero */}
      <section className="border-b border-line bg-gradient-to-br from-[#E8F5E9] via-white to-[#F5F7F5]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-white px-3 py-1 text-xs font-medium text-primary shadow-sm">
              <Sprout className="h-3.5 w-3.5" />
              Platform RTH Kota Bandar Lampung
            </span>
            <h1 className="mt-4 font-heading text-[26px] font-semibold leading-[34px] text-ink sm:text-[36px] sm:leading-[44px]">
              Jaga Hijaunya Bandar Lampung
            </h1>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              Pantau sebaran Ruang Terbuka Hijau, periksa kondisi fasilitas
              taman, dan laporkan kerusakan atau kebersihan secara langsung agar
              segera ditindaklanjuti.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/peta"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Compass className="h-4 w-4" />
                Jelajahi Peta
              </Link>
              <Link
                href="/lapor"
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-line bg-white px-5 py-2.5 text-sm font-medium text-primary hover:bg-primary-tint transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <FilePlus2 className="h-4 w-4" />
                Laporkan Kondisi
              </Link>
            </div>
          </div>

          {/* 4 Live Stat Cards */}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <Card key={idx} className="p-5">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="mt-3 h-8 w-16" />
                </Card>
              ))
            ) : (
              <>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>Total RTH Terdata</span>
                    <TreePine className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-semibold text-ink sm:text-3xl">
                    {stats?.totals.total_rth ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Tersebar di Bandar Lampung
                  </p>
                </Card>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>RTH Kondisi Baik</span>
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-semibold text-primary sm:text-3xl">
                    {stats?.totals.rth_baik ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Siap digunakan warga
                  </p>
                </Card>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>Total Laporan Masuk</span>
                    <ClipboardList className="h-4 w-4 text-info" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-semibold text-ink sm:text-3xl">
                    {stats?.totals.total_reports ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Partisipasi masyarakat
                  </p>
                </Card>
                <Card className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>Laporan Selesai</span>
                    <SearchCheck className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 font-heading text-2xl font-semibold text-ink sm:text-3xl">
                    {stats?.totals.pct_selesai ?? 0}%
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {stats?.totals.reports_selesai ?? 0} laporan tertangani
                  </p>
                </Card>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Featured RTH */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-ink">
              Ruang Terbuka Hijau Unggulan
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Informasi kondisi terkini dan fasilitas taman publik di Bandar Lampung
            </p>
          </div>
          <Link
            href="/peta"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Lihat semua di peta
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="p-5">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/2" />
                <Skeleton className="mt-4 h-12 w-full" />
              </Card>
            ))
          ) : rths.length === 0 ? (
            <div className="col-span-full">
              <EmptyState
                title="Belum ada data RTH"
                description="Data Ruang Terbuka Hijau belum tersedia saat ini."
              />
            </div>
          ) : (
            rths.map((rth) => (
              <Card
                key={rth.id}
                className="flex flex-col justify-between p-5 transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-primary-tint px-2 py-0.5 text-[11px] font-medium text-primary">
                      {rth.category}
                    </span>
                    <ConditionBadge condition={rth.condition} />
                  </div>
                  <h3 className="mt-3 font-heading text-base font-semibold text-ink">
                    {rth.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    Kec. {rth.district_name}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {rth.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
                  <span className="text-ink-muted">
                    {rth.area_m2.toLocaleString("id-ID")} m²
                  </span>
                  <Link
                    href={`/rth/${rth.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    Detail →
                  </Link>
                </div>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* Cara Melapor in 3 steps */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-civic sm:p-8">
          <div className="max-w-xl">
            <h2 className="font-heading text-2xl font-semibold text-ink">
              Cara Melapor dalam 3 Langkah
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Proses pelaporan cepat kurang dari 2 menit, bisa dilakukan tanpa
              harus masuk akun terlebih dahulu.
            </p>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface-canvas p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                1
              </span>
              <h3 className="mt-3 font-heading text-base font-semibold text-ink">
                Pilih Lokasi RTH
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Tentukan taman atau ruang hijau yang bermasalah lalu geser pin
                peta atau gunakan GPS lokasi Anda.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-canvas p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                2
              </span>
              <h3 className="mt-3 font-heading text-base font-semibold text-ink">
                Isi Detail &amp; Unggah Foto
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Pilih kategori kendala, tuliskan deskripsi singkat, dan lampirkan
                maksimal 2 foto kondisi lapangan.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-canvas p-5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                3
              </span>
              <h3 className="mt-3 font-heading text-base font-semibold text-ink">
                Pantau Kode Pelacakan
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                Simpan kode laporan Anda (mis. UG-2026-00129) untuk memantau
                progres verifikasi hingga selesai.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Laporan Terbaru */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-semibold text-ink">
              Laporan Warga Terbaru
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Transparansi penanganan kondisi RTH yang masuk dari masyarakat
            </p>
          </div>
          <Link
            href="/lacak"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            Lacak dengan kode
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <Card className="mt-5 divide-y divide-line">
          {loading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : reports.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Belum ada laporan"
                description="Jadilah yang pertama melaporkan kondisi RTH di sekitar Anda."
              />
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-primary-tint/30 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-ink-muted">Laporan warga</span>
                    <StatusBadge status={rep.status} />
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                      {rep.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {rep.rth_name}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                    {rep.description}
                  </p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-4 text-xs text-ink-muted sm:flex-col sm:items-end">
                  <span>{formatDateId(rep.created_at)}</span>

                </div>
              </div>
            ))
          )}
        </Card>
      </section>

      {/* Green CTA Banner */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary px-6 py-8 text-white shadow-civic sm:flex-row sm:items-center sm:px-10">
          <div className="max-w-xl">
            <h2 className="font-heading text-xl font-semibold sm:text-2xl">
              Temukan Fasilitas Taman Rusak atau Sampah Menumpuk?
            </h2>
            <p className="mt-2 text-sm text-white/90">
              Bantu pengelola kota menjaga kenyamanan Ruang Terbuka Hijau
              Bandar Lampung dengan mengirimkan laporan kondisi secara langsung.
            </p>
          </div>
          <Link
            href="/lapor"
            className="min-h-[44px] shrink-0 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary-tint transition-colors"
          >
            <FilePlus2 className="h-4 w-4" />
            Buat Laporan Sekarang
          </Link>
        </div>
      </section>
    </div>
  );
}

