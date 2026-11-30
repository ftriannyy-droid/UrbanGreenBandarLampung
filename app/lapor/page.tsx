"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Copy,
  LocateFixed,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import {
  ApiError,
  createReport,
  fetchNearbyRths,
  fetchRths,
} from "@/lib/api";
import { compressImageToDataUrl } from "@/lib/image-compress";
import {
  BANDAR_LAMPUNG_CENTER,
  REPORT_CATEGORIES,
  Rth,
} from "@/lib/types";
import { RthMap } from "@/components/DynamicMap";
import { useToast } from "@/components/Toast";
import { Button, Card, Skeleton } from "@/components/ui";

function LaporFormInner() {
  const searchParams = useSearchParams();
  const initialRthId = searchParams.get("rth") ?? "";
  const { showToast } = useToast();

  const [rths, setRths] = useState<Rth[]>([]);
  const [loadingRths, setLoadingRths] = useState(true);
  const [rthQuery, setRthQuery] = useState("");
  const [selectedRthId, setSelectedRthId] = useState(initialRthId);

  const [pinPos, setPinPos] = useState<[number, number]>(BANDAR_LAMPUNG_CENTER);
  const [mapCenter, setMapCenter] = useState<[number, number]>(
    BANDAR_LAMPUNG_CENTER
  );
  const [mapZoom, setMapZoom] = useState(13);

  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;
    fetchRths()
      .then((items) => {
        if (!active) return;
        setRths(items);
        const match =
          items.find((r) => r.id === initialRthId) ?? items[0] ?? null;
        if (match) {
          setSelectedRthId(match.id);
          setPinPos([match.lat, match.lng]);
          setMapCenter([match.lat, match.lng]);
          setMapZoom(15);
        }
      })
      .catch(() => {
        showToast("Gagal memuat daftar RTH.", "error");
      })
      .finally(() => {
        if (active) setLoadingRths(false);
      });
    return () => {
      active = false;
    };
  }, [initialRthId, showToast]);

  const filteredRths = useMemo(() => {
    const q = rthQuery.trim().toLowerCase();
    if (!q) return rths;
    return rths.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.district_name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [rths, rthQuery]);

  const handleSelectRth = (id: string) => {
    setSelectedRthId(id);
    const found = rths.find((r) => r.id === id);
    if (found) {
      setPinPos([found.lat, found.lng]);
      setMapCenter([found.lat, found.lng]);
      setMapZoom(15);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast("Browser tidak mendukung fitur GPS.", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPinPos([lat, lng]);
        setMapCenter([lat, lng]);
        setMapZoom(16);
        try {
          const nearby = await fetchNearbyRths(lat, lng, 25);
          if (nearby.length > 0) {
            setSelectedRthId(nearby[0].id);
            showToast(
              `Lokasi ditemukan. RTH terdekat dipilih: ${nearby[0].name}.`,
              "success"
            );
          } else {
            showToast("Koordinat lokasi Anda berhasil diterapkan.", "success");
          }
        } catch {
          showToast("Koordinat lokasi Anda berhasil diterapkan.", "success");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        showToast(
          "Tidak dapat mengakses lokasi. Silakan geser atau klik pin pada peta.",
          "error"
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const remaining = 2 - photos.length;
    if (remaining <= 0) {
      showToast("Maksimal 2 foto per laporan.", "error");
      return;
    }

    const toProcess = files.slice(0, remaining);
    setCompressing(true);
    try {
      const compressed: string[] = [];
      for (const file of toProcess) {
        const dataUrl = await compressImageToDataUrl(file);
        compressed.push(dataUrl);
      }
      setPhotos((prev) => [...prev, ...compressed].slice(0, 2));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memproses foto.",
        "error"
      );
    } finally {
      setCompressing(false);
    }
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!selectedRthId) {
      nextErrors.rth_id = "Pilih lokasi RTH terlebih dahulu.";
    }
    if (!category) {
      nextErrors.category = "Pilih kategori masalah.";
    }
    const cleanDesc = description.trim();
    if (cleanDesc.length < 10) {
      nextErrors.description = "Deskripsi minimal 10 karakter.";
    } else if (cleanDesc.length > 2000) {
      nextErrors.description = "Deskripsi maksimal 2000 karakter.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await createReport({
        rth_id: selectedRthId,
        category,
        description: description.trim(),
        lat: pinPos[0],
        lng: pinPos[1],
        is_anonymous: isAnonymous,
        photos,
      });
      setTrackingCode(res.tracking_code);
      showToast("Laporan berhasil dikirim!", "success");
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Gagal mengirim laporan.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!trackingCode) return;
    try {
      await navigator.clipboard.writeText(trackingCode);
      showToast("Kode pelacakan disalin.", "success");
    } catch {
      showToast("Silakan salin kode secara manual.", "info");
    }
  };

  const resetForm = () => {
    setTrackingCode(null);
    setDescription("");
    setPhotos([]);
    setIsAnonymous(false);
    setErrors({});
  };

  if (trackingCode) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-tint text-primary">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-semibold text-ink">
            Laporan Berhasil Dikirim
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Simpan kode pelacakan di bawah ini untuk memantau status verifikasi
            dan penanganan oleh tim pengelola RTH.
          </p>

          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-primary/25 bg-primary-tint px-4 py-4">
            <span className="font-mono text-xl font-bold tracking-wide text-primary">
              {trackingCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Salin kode pelacakan"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white text-primary shadow-sm hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/lacak?code=${encodeURIComponent(trackingCode)}`}
              className="min-h-[44px] inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-dark"
            >
              Lacak Laporan Ini
            </Link>
            <Button variant="secondary" onClick={resetForm}>
              Kirim Laporan Lain
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-semibold text-ink sm:text-[28px]">
          Laporkan Kondisi Ruang Terbuka Hijau
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Sampaikan laporan kerusakan fasilitas, sampah, pohon tumbang, atau
          lampu mati agar segera ditangani.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Pilih RTH */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading text-base font-semibold text-ink">
            1. Pilih Lokasi RTH
          </h2>
          {loadingRths ? (
            <Skeleton className="mt-3 h-11 w-full" />
          ) : (
            <div className="mt-3 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="text"
                  value={rthQuery}
                  onChange={(e) => setRthQuery(e.target.value)}
                  placeholder="Ketik untuk mencari nama RTH atau kecamatan..."
                  aria-label="Cari RTH"
                  className="min-h-[44px] w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <select
                value={selectedRthId}
                onChange={(e) => handleSelectRth(e.target.value)}
                aria-label="Pilih RTH"
                className="min-h-[44px] w-full rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">-- Pilih RTH ({filteredRths.length} tersedia) --</option>
                {filteredRths.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} — Kec. {r.district_name} ({r.category})
                  </option>
                ))}
              </select>
              {errors.rth_id && (
                <p className="text-xs font-medium text-danger">{errors.rth_id}</p>
              )}
            </div>
          )}

          {/* Pin Peta */}
          <div className="mt-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">
                Klik pada peta atau seret titik biru untuk menentukan koordinat
                persis lokasi masalah.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleUseMyLocation}
                disabled={locating}
              >
                <LocateFixed className="h-4 w-4" />
                {locating ? "Mendeteksi..." : "Gunakan Lokasi Saya"}
              </Button>
            </div>
            <RthMap
              rths={rths}
              selectedRthId={selectedRthId}
              onSelectRth={(r) => handleSelectRth(r.id)}
              center={mapCenter}
              zoom={mapZoom}
              heightClass="h-[300px]"
              showPopups={false}
              pickerPosition={pinPos}
              onPickPosition={(lat, lng) => setPinPos([lat, lng])}
            />
            <p className="mt-2 text-xs text-ink-muted">
              Koordinat terpilih:{" "}
              <span className="font-mono font-medium text-ink">
                {pinPos[0].toFixed(5)}, {pinPos[1].toFixed(5)}
              </span>
            </p>
          </div>
        </Card>

        {/* 2. Kategori Masalah */}
        <Card className="p-5 sm:p-6">
          <h2 className="font-heading text-base font-semibold text-ink">
            2. Kategori Kondisi
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {REPORT_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "border-primary bg-primary-tint text-primary"
                      : "border-line bg-white text-ink hover:bg-gray-50"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          {errors.category && (
            <p className="mt-2 text-xs font-medium text-danger">{errors.category}</p>
          )}
        </Card>

        {/* 3. Deskripsi & Foto */}
        <Card className="p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="report-description"
                className="font-heading text-base font-semibold text-ink"
              >
                3. Deskripsi Kondisi
              </label>
              <span
                className={`text-xs font-medium ${
                  description.length > 2000 ? "text-danger" : "text-ink-muted"
                }`}
              >
                {description.length}/2000
              </span>
            </div>
            <textarea
              id="report-description"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi yang Anda temukan secara singkat dan jelas (minimal 10 karakter)..."
              className="mt-2 w-full rounded-lg border border-line bg-white p-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-danger">
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <p className="font-heading text-sm font-semibold text-ink">
              Foto Pendukung (Opsional, maksimal 2 foto)
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Foto otomatis dikompresi di browser agar ringan dikirim (JPEG/PNG/WebP).
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              {photos.map((photo, idx) => (
                <div
                  key={idx}
                  className="relative h-24 w-32 overflow-hidden rounded-lg border border-line"
                >
                  <Image
                    src={photo}
                    alt={`Lampiran foto ${idx + 1}`}
                    width={128}
                    height={96}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Hapus foto"
                    className="absolute right-1 top-1 rounded-md bg-black/60 p-1 text-white hover:bg-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {photos.length < 2 && (
                <label className="min-h-[44px] inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-primary/50 bg-primary-tint/40 px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary-tint">
                  <Camera className="h-4 w-4" />
                  {compressing ? "Mengompresi..." : "Tambah Foto"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoChange}
                    disabled={compressing}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-line bg-surface-canvas p-3.5">
            <input
              id="anonymous-toggle"
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-line text-primary focus:ring-primary"
            />
            <label htmlFor="anonymous-toggle" className="text-sm text-ink">
              <span className="font-medium">Kirim sebagai pelapor anonim</span>
              <span className="block text-xs text-ink-muted">
                Nama Anda tidak akan ditampilkan di daftar laporan publik maupun
                halaman pelacakan.
              </span>
            </label>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={submitting || compressing}>
            <Send className="h-4 w-4" />
            {submitting ? "Mengirim Laporan..." : "Kirim Laporan"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function LaporPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1000px] space-y-4 px-4 py-8 sm:px-6">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <LaporFormInner />
    </Suspense>
  );
}

