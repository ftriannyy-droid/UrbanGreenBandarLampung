"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  FilePlus2,
  MapPin,
  Maximize2,
  TreePine,
} from "lucide-react";
import { ApiError, fetchRthDetail } from "@/lib/api";
import { formatDateId, Report, Rth } from "@/lib/types";
import { RthMap } from "@/components/DynamicMap";
import {
  Card,
  ConditionBadge,
  EmptyState,
  Skeleton,
  StatusBadge,
} from "@/components/ui";

export default function RthDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const [rth, setRth] = useState<Rth | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    fetchRthDetail(id)
      .then((res) => {
        if (!active) return;
        setRth(res.rth);
        setReports(res.reports);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat detail Ruang Terbuka Hijau."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (errorMsg || !rth) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
        <EmptyState
          icon={<TreePine className="h-10 w-10" />}
          title="RTH Tidak Ditemukan"
          description={
            errorMsg ?? "Data Ruang Terbuka Hijau tidak tersedia."
          }
          action={
            <Link
              href="/peta"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Peta RTH
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/peta"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Peta RTH
        </Link>
        <Link
          href={`/lapor?rth=${rth.id}`}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark transition-colors"
        >
          <FilePlus2 className="h-4 w-4" />
          Laporkan Kondisi
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-primary-tint px-2.5 py-0.5 text-xs font-medium text-primary">
                {rth.category}
              </span>
              <ConditionBadge condition={rth.condition} />
            </div>

            <h1 className="mt-3 font-heading text-2xl font-semibold text-ink sm:text-3xl">
              {rth.name}
            </h1>

            <p className="mt-2 flex items-start gap-2 text-sm text-ink-muted">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {rth.address} (Kec. {rth.district_name})
              </span>
            </p>

            <p className="mt-4 text-sm leading-relaxed text-ink">
              {rth.description}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-tint text-primary">
                  <Maximize2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Luas Area</p>
                  <p className="font-heading text-sm font-semibold text-ink">
                    {rth.area_m2.toLocaleString("id-ID")} m²
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-tint text-primary">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-ink-muted">Jam Operasional</p>
                  <p className="font-heading text-sm font-semibold text-ink">
                    {rth.hours}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-line pt-5">
              <h2 className="font-heading text-sm font-semibold text-ink">
                Fasilitas Tersedia
              </h2>
              {rth.facilities.length === 0 ? (
                <p className="mt-2 text-xs text-ink-muted">
                  Belum ada data fasilitas tercatat.
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {rth.facilities.map((fac) => (
                    <span
                      key={fac}
                      className="rounded-full border border-line bg-surface-canvas px-3 py-1 text-xs font-medium text-ink"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-semibold text-ink">
                Riwayat Laporan pada RTH Ini
              </h2>
              <span className="text-xs font-medium text-ink-muted">
                {reports.length} laporan
              </span>
            </div>

            {reports.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">
                Belum ada laporan warga untuk lokasi RTH ini.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-line">
                {reports.map((rep) => (
                  <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-ink-muted">Laporan warga</span>
                        <StatusBadge status={rep.status} />
                        <span className="text-xs text-ink-muted">
                          {rep.category}
                        </span>
                      </div>
                      <span className="text-xs text-ink-muted">
                        {formatDateId(rep.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-ink">{rep.description}</p>
                    {rep.admin_note && (
                      <p className="mt-1 text-xs text-ink-muted">
                        Catatan pengelola: {rep.admin_note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="p-4">
            <h2 className="mb-3 font-heading text-sm font-semibold text-ink">
              Lokasi di Peta
            </h2>
            <RthMap
              rths={[rth]}
              selectedRthId={rth.id}
              center={[rth.lat, rth.lng]}
              zoom={16}
              heightClass="h-[340px]"
              showPopups={false}
              showLegend={false}
            />
            <p className="mt-3 text-xs text-ink-muted">
              Koordinat: {rth.lat.toFixed(5)}, {rth.lng.toFixed(5)}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

