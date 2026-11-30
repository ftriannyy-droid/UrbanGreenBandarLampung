export type RthCondition = "baik" | "sedang" | "rusak";

export type ReportStatus =
  | "baru"
  | "terverifikasi"
  | "diproses"
  | "selesai"
  | "ditolak";

export type UserRole = "warga" | "admin";

export type ReportAction = "verifikasi" | "tolak" | "proses" | "selesai";

export interface District {
  id: number;
  name: string;
}

export interface GeoPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface Rth {
  id: string;
  name: string;
  category: string;
  district_id: number;
  district_name: string;
  address: string;
  area_m2: number;
  facilities: string[];
  condition: RthCondition;
  description: string;
  lat: number;
  lng: number;
  boundary: GeoPolygon | null;
  hours: string;
  is_active: boolean;
  updated_at: string;
  distance_km?: number;
  report_count?: number;
}

export interface ReportHistoryItem {
  id: string;
  report_id: string;
  status: ReportStatus;
  note: string;
  created_at: string;
}

export interface Report {
  id: string;
  tracking_code: string;
  rth_id: string;
  rth_name: string;
  district_name?: string;
  reporter_id: string | null;
  reporter_name?: string | null;
  category: string;
  description: string;
  lat: number;
  lng: number;
  is_anonymous: boolean;
  photos: string[];
  status: ReportStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
  history?: ReportHistoryItem[];
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface StoredUser extends SafeUser {
  password_hash: string;
}

export interface StatsResponse {
  totals: {
    total_rth: number;
    total_reports: number;
    reports_baru: number;
    reports_terverifikasi: number;
    reports_diproses: number;
    reports_selesai: number;
    reports_ditolak: number;
    pct_selesai: number;
    rth_baik: number;
    rth_sedang: number;
    rth_rusak: number;
  };
  per_month: Array<{
    month: string;
    label: string;
    total: number;
    selesai: number;
  }>;
  per_district: Array<{
    district_id: number;
    district_name: string;
    rth_count: number;
    report_count: number;
  }>;
  per_category: Array<{
    category: string;
    count: number;
  }>;
  condition_distribution: Array<{
    condition: RthCondition;
    label: string;
    count: number;
  }>;
  top_rth: Array<{
    id: string;
    name: string;
    district_name: string;
    condition: RthCondition;
    report_count: number;
  }>;
}

export const RTH_CATEGORIES = [
  "Taman Kota",
  "Hutan Kota",
  "Jalur Hijau",
  "Lapangan",
  "Taman Lingkungan",
] as const;

export const REPORT_CATEGORIES = [
  "Fasilitas Rusak",
  "Sampah",
  "Pohon Tumbang",
  "Lampu Mati",
  "Vandalisme",
  "Lainnya",
] as const;

export const CONDITION_LABEL: Record<RthCondition, string> = {
  baik: "Baik",
  sedang: "Sedang",
  rusak: "Rusak",
};

export const STATUS_LABEL: Record<ReportStatus, string> = {
  baru: "Baru",
  terverifikasi: "Terverifikasi",
  diproses: "Diproses",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

export const BANDAR_LAMPUNG_CENTER: [number, number] = [-5.4292, 105.261];

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function formatDateId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDateTimeId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

