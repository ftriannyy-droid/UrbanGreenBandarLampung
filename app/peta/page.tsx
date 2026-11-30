"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LocateFixed, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { fetchDistricts, fetchNearbyRths, fetchRths } from "@/lib/api";
import {
  BANDAR_LAMPUNG_CENTER,
  District,
  Rth,
  RTH_CATEGORIES,
} from "@/lib/types";
import { RthMap } from "@/components/DynamicMap";
import { useToast } from "@/components/Toast";
import {
  Button,
  Card,
  ConditionBadge,
  EmptyState,
  Skeleton,
} from "@/components/ui";

export default function PetaPage() {
  const { showToast } = useToast();
  const [rths, setRths] = useState<Rth[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [condition, setCondition] = useState("");

  const [selectedRth, setSelectedRth] = useState<Rth | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>(
    BANDAR_LAMPUNG_CENTER
  );
  const [mapZoom, setMapZoom] = useState(12);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null
  );
  const [locating, setLocating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchRths({
        q: q || undefined,
        category: category || undefined,
        district: district || undefined,
        condition: condition || undefined,
      });
      setRths(items);
    } catch {
      showToast("Gagal memuat data RTH.", "error");
    } finally {
      setLoading(false);
    }
  }, [q, category, district, condition, showToast]);

  useEffect(() => {
    fetchDistricts()
      .then(setDistricts)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSelectRth = (rth: Rth) => {
    setSelectedRth(rth);
    setMapCenter([rth.lat, rth.lng]);
    setMapZoom(15);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast("Browser Anda tidak mendukung geolokasi.", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserLocation([lat, lng]);
        setMapCenter([lat, lng]);
        setMapZoom(14);
        try {
          const nearby = await fetchNearbyRths(lat, lng, 15);
          if (nearby.length > 0) {
            setRths(nearby);
            showToast(
              `Menampilkan ${nearby.length} RTH terdekat dalam radius 15 km.`,
              "success"
            );
          } else {
            showToast(
              "Lokasi Anda ditandai, belum ada RTH dalam radius 15 km.",
              "info"
            );
          }
        } catch {
          showToast("Lokasi Anda berhasil ditandai pada peta.", "info");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast(
          "Gagal mendapatkan lokasi. Pastikan izin lokasi browser aktif.",
          "error"
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const resetFilters = () => {
    setQ("");
    setCategory("");
    setDistrict("");
    setCondition("");
    setSelectedRth(null);
    setMapCenter(BANDAR_LAMPUNG_CENTER);
    setMapZoom(12);
  };

  const hasFilter = Boolean(q || category || district || condition);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-ink sm:text-[28px]">
            Peta Sebaran RTH Bandar Lampung
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Cari dan filter lokasi Ruang Terbuka Hijau berdasarkan kategori,
            kecamatan, dan kondisi terkini.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={handleLocateMe}
          disabled={locating}
        >
          <LocateFixed className="h-4 w-4" />
          {locating ? "Mencari Lokasi..." : "Lokasi Saya"}
        </Button>
      </div>

      {/* Desktop: left sidebar + right map. Mobile: map first, list below */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Map Column (order-1 on mobile, order-2 on desktop) */}
        <div className="order-1 lg:order-2 lg:col-span-8">
          <RthMap
            rths={rths}
            selectedRthId={selectedRth?.id ?? null}
            onSelectRth={handleSelectRth}
            center={mapCenter}
            zoom={mapZoom}
            userLocation={userLocation}
            heightClass="h-[380px] sm:h-[480px] lg:h-[620px]"
            showLegend={true}
            showPopups={true}
          />
        </div>

        {/* Left Filter & List Panel (order-2 on mobile, order-1 on desktop) */}
        <div className="order-2 space-y-4 lg:order-1 lg:col-span-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Pencarian &amp; Filter
              </span>
              {hasFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama RTH atau alamat..."
                aria-label="Cari nama RTH atau alamat"
                className="min-h-[44px] w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter kategori"
                className="min-h-[44px] w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Semua Kategori</option>
                {RTH_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                aria-label="Filter kecamatan"
                className="min-h-[44px] w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Semua Kecamatan</option>
                {districts.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    Kec. {d.name}
                  </option>
                ))}
              </select>

              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                aria-label="Filter kondisi"
                className="min-h-[44px] w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Semua Kondisi</option>
                <option value="baik">Baik</option>
                <option value="sedang">Sedang</option>
                <option value="rusak">Rusak</option>
              </select>
            </div>

            <p className="text-xs font-medium text-ink-muted">
              Menampilkan <strong className="text-ink">{rths.length}</strong>{" "}
              lokasi RTH
            </p>
          </Card>

          <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1 lg:max-h-[380px]">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="mt-2 h-3 w-1/2" />
                </Card>
              ))
            ) : rths.length === 0 ? (
              <EmptyState
                title="Tidak ada RTH ditemukan"
                description="Coba ubah kata kunci pencarian atau hapus filter yang aktif."
              />
            ) : (
              rths.map((rth) => {
                const isSelected = selectedRth?.id === rth.id;
                return (
                  <Card
                    key={rth.id}
                    className={`cursor-pointer p-4 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary-tint/50"
                        : "hover:bg-primary-tint/20"
                    }`}
                  >
                    <div
                      onClick={() => handleSelectRth(rth)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectRth(rth);
                        }
                      }}
                      className="focus-visible:outline-none"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-heading text-sm font-semibold text-ink">
                          {rth.name}
                        </h2>
                        <ConditionBadge condition={rth.condition} />
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {rth.category} · Kec. {rth.district_name}
                      </p>
                      {rth.distance_km !== undefined && (
                        <p className="mt-1 text-xs font-medium text-info">
                          Jarak: {rth.distance_km} km dari lokasi Anda
                        </p>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-xs">
                      <Link
                        href={`/rth/${rth.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        Lihat Detail
                      </Link>
                      <span className="text-line">·</span>
                      <Link
                        href={`/lapor?rth=${rth.id}`}
                        className="font-medium text-ink-muted hover:text-primary hover:underline"
                      >
                        Laporkan Kondisi
                      </Link>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

