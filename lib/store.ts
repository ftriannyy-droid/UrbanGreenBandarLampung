import crypto from "crypto";
import { neon, NeonQueryFunction } from "@neondatabase/serverless";
import { SEED_DISTRICTS, SEED_REPORTS, SEED_RTH } from "./seed";
import {
  CONDITION_LABEL,
  District,
  GeoPolygon,
  haversineKm,
  Report,
  ReportAction,
  ReportHistoryItem,
  ReportStatus,
  Rth,
  RthCondition,
  SafeUser,
  StatsResponse,
  StoredUser,
  UserRole,
} from "./types";

export class StoreError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface ListRthFilters {
  q?: string;
  category?: string;
  district?: string;
  condition?: string;
  includeInactive?: boolean;
}

export interface ListReportsFilters {
  status?: string;
  category?: string;
  q?: string;
  page?: number;
  pageSize?: number;
  reporterId?: string;
}

export interface CreateReportInput {
  rth_id: string;
  reporter_id: string | null;
  category: string;
  description: string;
  lat: number;
  lng: number;
  is_anonymous: boolean;
  photos: string[];
}

export interface UpsertRthInput {
  id?: string;
  name: string;
  category: string;
  district_id: number;
  address: string;
  area_m2: number;
  facilities: string[];
  condition: RthCondition;
  description: string;
  lat: number;
  lng: number;
  hours: string;
}

export interface PaginatedReports {
  items: Report[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

const DEFAULT_ACTION_NOTES: Record<ReportAction, string> = {
  verifikasi: "Laporan telah diverifikasi oleh admin.",
  tolak: "Laporan ditolak.",
  proses: "Laporan sedang dalam penanganan petugas.",
  selesai: "Penanganan laporan telah diselesaikan.",
};

const ACTION_TARGET_STATUS: Record<ReportAction, ReportStatus> = {
  verifikasi: "terverifikasi",
  tolak: "ditolak",
  proses: "diproses",
  selesai: "selesai",
};

function validateTransition(
  currentStatus: ReportStatus,
  action: ReportAction
): ReportStatus {
  if (currentStatus === "ditolak" || currentStatus === "selesai") {
    throw new StoreError(
      `Laporan berstatus "${currentStatus}" bersifat final dan tidak dapat diubah lagi.`,
      400
    );
  }
  const allowed: Record<ReportStatus, ReportAction[]> = {
    baru: ["verifikasi", "tolak"],
    terverifikasi: ["proses"],
    diproses: ["selesai"],
    selesai: [],
    ditolak: [],
  };
  if (!allowed[currentStatus].includes(action)) {
    throw new StoreError(
      `Aksi "${action}" tidak valid untuk laporan berstatus "${currentStatus}".`,
      400
    );
  }
  return ACTION_TARGET_STATUS[action];
}

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function buildMonthBuckets(): Array<{
  month: string;
  label: string;
  total: number;
  selesai: number;
}> {
  const now = new Date();
  const buckets: Array<{
    month: string;
    label: string;
    total: number;
    selesai: number;
  }> = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const yy = String(yyyy).slice(-2);
    buckets.push({
      month: `${yyyy}-${mm}`,
      label: `${MONTH_SHORT_ID[d.getUTCMonth()]} ${yy}`,
      total: 0,
      selesai: 0,
    });
  }
  return buckets;
}

function computeStatsFromData(
  districts: District[],
  rths: Rth[],
  reports: Report[]
): StatsResponse {
  const activeRths = rths.filter((r) => r.is_active);
  const rthMap = new Map(rths.map((r) => [r.id, r]));

  const reportsBaru = reports.filter((r) => r.status === "baru").length;
  const reportsTerverifikasi = reports.filter((r) => r.status === "terverifikasi").length;
  const reportsDiproses = reports.filter((r) => r.status === "diproses").length;
  const reportsSelesai = reports.filter((r) => r.status === "selesai").length;
  const reportsDitolak = reports.filter((r) => r.status === "ditolak").length;

  const totalReports = reports.length;
  const pctSelesai =
    totalReports > 0 ? Math.round((reportsSelesai / totalReports) * 100) : 0;

  const rthBaik = activeRths.filter((r) => r.condition === "baik").length;
  const rthSedang = activeRths.filter((r) => r.condition === "sedang").length;
  const rthRusak = activeRths.filter((r) => r.condition === "rusak").length;

  const monthBuckets = buildMonthBuckets();
  const monthMap = new Map(monthBuckets.map((b) => [b.month, b]));
  for (const rep of reports) {
    const key = rep.created_at.slice(0, 7);
    const bucket = monthMap.get(key);
    if (bucket) {
      bucket.total += 1;
      if (rep.status === "selesai") {
        bucket.selesai += 1;
      }
    }
  }

  const districtCounts = new Map<number, { rth: number; report: number }>();
  for (const d of districts) {
    districtCounts.set(d.id, { rth: 0, report: 0 });
  }
  for (const r of activeRths) {
    const c = districtCounts.get(r.district_id);
    if (c) c.rth += 1;
  }
  for (const rep of reports) {
    const r = rthMap.get(rep.rth_id);
    if (r) {
      const c = districtCounts.get(r.district_id);
      if (c) c.report += 1;
    }
  }

  const perDistrict = districts.map((d) => {
    const c = districtCounts.get(d.id) ?? { rth: 0, report: 0 };
    return {
      district_id: d.id,
      district_name: d.name,
      rth_count: c.rth,
      report_count: c.report,
    };
  });

  const catMap = new Map<string, number>();
  for (const rep of reports) {
    catMap.set(rep.category, (catMap.get(rep.category) ?? 0) + 1);
  }
  const perCategory = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const conditionDistribution: StatsResponse["condition_distribution"] = [
    { condition: "baik", label: CONDITION_LABEL.baik, count: rthBaik },
    { condition: "sedang", label: CONDITION_LABEL.sedang, count: rthSedang },
    { condition: "rusak", label: CONDITION_LABEL.rusak, count: rthRusak },
  ];

  const rthReportCount = new Map<string, number>();
  for (const rep of reports) {
    rthReportCount.set(rep.rth_id, (rthReportCount.get(rep.rth_id) ?? 0) + 1);
  }
  const topRth = activeRths
    .map((r) => ({
      id: r.id,
      name: r.name,
      district_name: r.district_name,
      condition: r.condition,
      report_count: rthReportCount.get(r.id) ?? 0,
    }))
    .sort((a, b) => b.report_count - a.report_count || a.name.localeCompare(b.name))
    .slice(0, 10);

  return {
    totals: {
      total_rth: activeRths.length,
      total_reports: totalReports,
      reports_baru: reportsBaru,
      reports_terverifikasi: reportsTerverifikasi,
      reports_diproses: reportsDiproses,
      reports_selesai: reportsSelesai,
      reports_ditolak: reportsDitolak,
      pct_selesai: pctSelesai,
      rth_baik: rthBaik,
      rth_sedang: rthSedang,
      rth_rusak: rthRusak,
    },
    per_month: monthBuckets,
    per_district: perDistrict,
    per_category: perCategory,
    condition_distribution: conditionDistribution,
    top_rth: topRth,
  };
}

function shouldBeAdmin(existingUserCount: number): UserRole {
  // Keep first-account convenience only for local development. In production,
  // administrator privileges must be granted out-of-band by the database owner;
  // a public registration form must never be able to claim an admin email.
  if (process.env.NODE_ENV !== "production" && existingUserCount === 0) {
    return "admin";
  }
  return "warga";
}

function stripPassword(user: StoredUser): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

function sanitizePublicReport(rep: Report): Report {
  // Public endpoints never disclose account identifiers or registered names.
  return {
    ...rep,
    reporter_id: null,
    reporter_name: rep.is_anonymous ? "Anonim" : "Warga",
  };
}

// ============================================================================
// MEMORY STORE (Mode Demo — zero config, persists across Next.js HMR reloads)
// ============================================================================

interface MemoryState {
  districts: District[];
  users: StoredUser[];
  rths: Array<Omit<Rth, "district_name" | "report_count">>;
  reports: Array<Omit<Report, "rth_name" | "district_name" | "reporter_name" | "history">>;
  history: ReportHistoryItem[];
}

declare global {
  // eslint-disable-next-line no-var
  var __ugMemoryState: MemoryState | undefined;
}

function getMemoryState(): MemoryState {
  if (!globalThis.__ugMemoryState) {
    const baseReports: MemoryState["reports"] = [];
    const baseHistory: ReportHistoryItem[] = [];
    for (const r of SEED_REPORTS) {
      const { history, ...rest } = r;
      baseReports.push({ ...rest, photos: [...rest.photos] });
      baseHistory.push(...history.map((h) => ({ ...h })));
    }
    globalThis.__ugMemoryState = {
      districts: SEED_DISTRICTS.map((d) => ({ ...d })),
      users: [],
      rths: SEED_RTH.map((r) => ({ ...r, facilities: [...r.facilities] })),
      reports: baseReports,
      history: baseHistory,
    };
  }
  return globalThis.__ugMemoryState;
}

function hydrateMemoryRth(
  state: MemoryState,
  raw: MemoryState["rths"][number]
): Rth {
  const district = state.districts.find((d) => d.id === raw.district_id);
  const reportCount = state.reports.filter((rep) => rep.rth_id === raw.id).length;
  return {
    ...raw,
    district_name: district?.name ?? "Bandar Lampung",
    report_count: reportCount,
  };
}

function hydrateMemoryReport(
  state: MemoryState,
  raw: MemoryState["reports"][number],
  includeHistory = false
): Report {
  const rth = state.rths.find((r) => r.id === raw.rth_id);
  const district = rth
    ? state.districts.find((d) => d.id === rth.district_id)
    : undefined;
  const user = raw.reporter_id
    ? state.users.find((u) => u.id === raw.reporter_id)
    : undefined;
  const history = includeHistory
    ? state.history
        .filter((h) => h.report_id === raw.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
    : undefined;

  return {
    ...raw,
    rth_name: rth?.name ?? "RTH Tidak Diketahui",
    district_name: district?.name ?? "Bandar Lampung",
    reporter_name: raw.is_anonymous
      ? "Anonim"
      : user?.name ?? "Warga Bandar Lampung",
    history,
  };
}

const memoryStore = {
  async listDistricts(): Promise<District[]> {
    return getMemoryState().districts.map((d) => ({ ...d }));
  },

  async listRth(filters: ListRthFilters = {}): Promise<Rth[]> {
    const state = getMemoryState();
    const q = filters.q?.trim().toLowerCase() ?? "";
    const category = filters.category?.trim() ?? "";
    const district = filters.district?.trim() ?? "";
    const condition = filters.condition?.trim() ?? "";

    return state.rths
      .filter((r) => (filters.includeInactive ? true : r.is_active))
      .map((r) => hydrateMemoryRth(state, r))
      .filter((r) => {
        if (q) {
          const haystack = `${r.name} ${r.address} ${r.district_name} ${r.category}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        if (category && r.category !== category) return false;
        if (district && String(r.district_id) !== district && r.district_name !== district) {
          return false;
        }
        if (condition && r.condition !== condition) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  async getRth(id: string): Promise<{ rth: Rth; reports: Report[] } | null> {
    const state = getMemoryState();
    const raw = state.rths.find((r) => r.id === id && r.is_active);
    if (!raw) return null;
    const rth = hydrateMemoryRth(state, raw);
    const reports = state.reports
      .filter((rep) => rep.rth_id === id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 20)
      .map((rep) => sanitizePublicReport(hydrateMemoryReport(state, rep, false)));
    return { rth, reports };
  },

  async nearby(lat: number, lng: number, radiusKm: number): Promise<Rth[]> {
    const state = getMemoryState();
    return state.rths
      .filter((r) => r.is_active)
      .map((r) => {
        const hydrated = hydrateMemoryRth(state, r);
        return {
          ...hydrated,
          distance_km: haversineKm(lat, lng, r.lat, r.lng),
        };
      })
      .filter((r) => (r.distance_km ?? 0) <= radiusKm)
      .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
  },

  async createReport(input: CreateReportInput): Promise<Report> {
    const state = getMemoryState();
    const rth = state.rths.find((r) => r.id === input.rth_id && r.is_active);
    if (!rth) {
      throw new StoreError("Lokasi RTH tidak ditemukan.", 404);
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const trackingCode = `UG-2026-${crypto.randomBytes(10).toString("hex").toUpperCase()}`;

    const newReport: MemoryState["reports"][number] = {
      id,
      tracking_code: trackingCode,
      rth_id: input.rth_id,
      reporter_id: input.reporter_id,
      category: input.category,
      description: input.description,
      lat: input.lat,
      lng: input.lng,
      is_anonymous: input.is_anonymous,
      photos: input.photos,
      status: "baru",
      admin_note: "",
      created_at: now,
      updated_at: now,
    };
    const historyRow: ReportHistoryItem = {
      id: crypto.randomUUID(),
      report_id: id,
      status: "baru",
      note: "Laporan diterima",
      created_at: now,
    };
    state.reports.unshift(newReport);
    state.history.push(historyRow);
    return hydrateMemoryReport(state, newReport, true);
  },

  async trackReport(code: string): Promise<Report | null> {
    const state = getMemoryState();
    const normalized = code.trim().toUpperCase();
    const found = state.reports.find(
      (r) => r.tracking_code.toUpperCase() === normalized
    );
    if (!found) return null;
    return sanitizePublicReport(hydrateMemoryReport(state, found, true));
  },

  async listReports(filters: ListReportsFilters = {}): Promise<PaginatedReports> {
    const state = getMemoryState();
    const status = filters.status?.trim() ?? "";
    const category = filters.category?.trim() ?? "";
    const q = filters.q?.trim().toLowerCase() ?? "";
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 10));

    const filtered = state.reports
      .filter((r) => {
        if (filters.reporterId && r.reporter_id !== filters.reporterId) return false;
        if (status && r.status !== status) return false;
        if (category && r.category !== category) return false;
        return true;
      })
      .map((r) => hydrateMemoryReport(state, r, true))
      .filter((r) => {
        if (!q) return true;
        const hay = `${r.tracking_code} ${r.rth_name} ${r.description} ${r.category}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const offset = (page - 1) * pageSize;
    return {
      items: filtered.slice(offset, offset + pageSize),
      total,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    };
  },

  async listAllReportsForExport(): Promise<Report[]> {
    const state = getMemoryState();
    return state.reports
      .map((r) => hydrateMemoryReport(state, r, false))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async updateReportStatus(
    id: string,
    action: ReportAction,
    note?: string
  ): Promise<Report> {
    const state = getMemoryState();
    const idx = state.reports.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new StoreError("Laporan tidak ditemukan.", 404);
    }
    const rep = state.reports[idx];
    const nextStatus = validateTransition(rep.status, action);
    const cleanNote = note?.trim() || DEFAULT_ACTION_NOTES[action];
    const now = new Date().toISOString();

    rep.status = nextStatus;
    rep.admin_note = cleanNote;
    rep.updated_at = now;

    state.history.push({
      id: crypto.randomUUID(),
      report_id: rep.id,
      status: nextStatus,
      note: cleanNote,
      created_at: now,
    });

    return hydrateMemoryReport(state, rep, true);
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<SafeUser> {
    const state = getMemoryState();
    const email = input.email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      throw new StoreError("Email sudah terdaftar.", 409);
    }
    const role = shouldBeAdmin(state.users.length);
    const newUser: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email,
      password_hash: input.passwordHash,
      role,
      created_at: new Date().toISOString(),
    };
    state.users.push(newUser);
    return stripPassword(newUser);
  },

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const state = getMemoryState();
    const norm = email.trim().toLowerCase();
    return state.users.find((u) => u.email.toLowerCase() === norm) ?? null;
  },

  async findUserById(id: string): Promise<SafeUser | null> {
    const state = getMemoryState();
    const found = state.users.find((u) => u.id === id);
    return found ? stripPassword(found) : null;
  },

  async listUsers(): Promise<SafeUser[]> {
    const state = getMemoryState();
    return state.users
      .map(stripPassword)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async setUserRole(id: string, role: UserRole): Promise<SafeUser | null> {
    const state = getMemoryState();
    const user = state.users.find((u) => u.id === id);
    if (!user) return null;
    user.role = role;
    return stripPassword(user);
  },

  async upsertRth(input: UpsertRthInput): Promise<Rth> {
    const state = getMemoryState();
    const districtExists = state.districts.some((d) => d.id === input.district_id);
    if (!districtExists) {
      throw new StoreError("Kecamatan tidak valid.", 400);
    }
    const now = new Date().toISOString();

    if (input.id) {
      const existing = state.rths.find((r) => r.id === input.id);
      if (!existing) {
        throw new StoreError("Data RTH tidak ditemukan.", 404);
      }
      existing.name = input.name;
      existing.category = input.category;
      existing.district_id = input.district_id;
      existing.address = input.address;
      existing.area_m2 = input.area_m2;
      existing.facilities = input.facilities;
      existing.condition = input.condition;
      existing.description = input.description;
      existing.lat = input.lat;
      existing.lng = input.lng;
      existing.hours = input.hours;
      existing.updated_at = now;
      return hydrateMemoryRth(state, existing);
    }

    const created: MemoryState["rths"][number] = {
      id: crypto.randomUUID(),
      name: input.name,
      category: input.category,
      district_id: input.district_id,
      address: input.address,
      area_m2: input.area_m2,
      facilities: input.facilities,
      condition: input.condition,
      description: input.description,
      lat: input.lat,
      lng: input.lng,
      boundary: null,
      hours: input.hours,
      is_active: true,
      updated_at: now,
    };
    state.rths.push(created);
    return hydrateMemoryRth(state, created);
  },

  async softDeleteRth(id: string): Promise<boolean> {
    const state = getMemoryState();
    const existing = state.rths.find((r) => r.id === id);
    if (!existing) return false;
    existing.is_active = false;
    existing.updated_at = new Date().toISOString();
    return true;
  },

  async stats(): Promise<StatsResponse> {
    const state = getMemoryState();
    const rths = state.rths.map((r) => hydrateMemoryRth(state, r));
    const reports = state.reports.map((r) => hydrateMemoryReport(state, r, false));
    return computeStatsFromData(state.districts, rths, reports);
  },
};

// ============================================================================
// POSTGRES STORE (Neon serverless — lazy init + one-time auto-migrate & seed)
// ============================================================================

let sqlClient: NeonQueryFunction<false, false> | null = null;
let migratePromise: Promise<boolean> | null = null;

function getSqlClient(): NeonQueryFunction<false, false> {
  if (!sqlClient) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url) {
      throw new Error("DATABASE_URL tidak tersedia");
    }
    sqlClient = neon(url);
  }
  return sqlClient;
}

async function runPgMigrateAndSeed(): Promise<boolean> {
  try {
    const sql = getSqlClient();

    await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;

    await sql`
      CREATE TABLE IF NOT EXISTS districts (
        id INT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'warga' CHECK (role IN ('warga', 'admin')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS rth (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        district_id INT NOT NULL REFERENCES districts(id),
        address TEXT NOT NULL,
        area_m2 NUMERIC(12, 2) NOT NULL DEFAULT 0,
        facilities TEXT[] NOT NULL DEFAULT '{}',
        condition TEXT NOT NULL DEFAULT 'baik' CHECK (condition IN ('baik', 'sedang', 'rusak')),
        description TEXT NOT NULL DEFAULT '',
        lat DOUBLE PRECISION NOT NULL,
        lng DOUBLE PRECISION NOT NULL,
        boundary JSONB,
        hours TEXT NOT NULL DEFAULT '06.00 - 18.00 WIB',
        is_active BOOLEAN NOT NULL DEFAULT true,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS reports (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tracking_code TEXT NOT NULL UNIQUE,
        rth_id UUID NOT NULL REFERENCES rth(id),
        reporter_id UUID REFERENCES users(id),
        category TEXT NOT NULL,
        description TEXT NOT NULL CHECK (char_length(description) <= 2000),
        lat DOUBLE PRECISION NOT NULL,
        lng DOUBLE PRECISION NOT NULL,
        is_anonymous BOOLEAN NOT NULL DEFAULT false,
        photos TEXT[] NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'terverifikasi', 'diproses', 'selesai', 'ditolak')),
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS report_history (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
        status TEXT NOT NULL CHECK (status IN ('baru', 'terverifikasi', 'diproses', 'selesai', 'ditolak')),
        note TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;

    await sql`CREATE INDEX IF NOT EXISTS rth_coord_idx ON rth (lat, lng)`;
    await sql`CREATE INDEX IF NOT EXISTS rth_district_idx ON rth (district_id, is_active)`;
    await sql`CREATE INDEX IF NOT EXISTS reports_status_idx ON reports (status, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS reports_rth_idx ON reports (rth_id)`;
    await sql`CREATE INDEX IF NOT EXISTS report_history_rep_idx ON report_history (report_id, created_at ASC)`;

    const distCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM districts`;
    if (Number(distCountRows[0]?.cnt ?? 0) === 0) {
      for (const d of SEED_DISTRICTS) {
        await sql`
          INSERT INTO districts (id, name)
          VALUES (${d.id}, ${d.name})
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }

    const rthCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM rth`;
    if (Number(rthCountRows[0]?.cnt ?? 0) === 0) {
      for (const r of SEED_RTH) {
        const boundaryJson = r.boundary ? JSON.stringify(r.boundary) : null;
        await sql`
          INSERT INTO rth (
            id, name, category, district_id, address, area_m2,
            facilities, condition, description, lat, lng, boundary,
            hours, is_active, updated_at
          )
          VALUES (
            ${r.id}::uuid, ${r.name}, ${r.category}, ${r.district_id},
            ${r.address}, ${r.area_m2}, ${r.facilities}, ${r.condition},
            ${r.description}, ${r.lat}, ${r.lng}, ${boundaryJson}::jsonb,
            ${r.hours}, ${r.is_active}, ${r.updated_at}::timestamptz
          )
          ON CONFLICT (id) DO NOTHING
        `;
      }

      for (const rep of SEED_REPORTS) {
        await sql`
          INSERT INTO reports (
            id, tracking_code, rth_id, reporter_id, category, description,
            lat, lng, is_anonymous, photos, status, admin_note, created_at, updated_at
          )
          VALUES (
            ${rep.id}::uuid, ${rep.tracking_code}, ${rep.rth_id}::uuid, ${rep.reporter_id},
            ${rep.category}, ${rep.description}, ${rep.lat}, ${rep.lng},
            ${rep.is_anonymous}, ${rep.photos}, ${rep.status}, ${rep.admin_note},
            ${rep.created_at}::timestamptz, ${rep.updated_at}::timestamptz
          )
          ON CONFLICT (id) DO NOTHING
        `;
        for (const h of rep.history) {
          await sql`
            INSERT INTO report_history (id, report_id, status, note, created_at)
            VALUES (
              ${h.id}::uuid, ${h.report_id}::uuid, ${h.status},
              ${h.note}, ${h.created_at}::timestamptz
            )
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }
    }

    return true;
  } catch (err) {
    if (process.env.NODE_ENV === "production") {
      console.error("Inisialisasi database production gagal.");
      throw new Error("Database production tidak tersedia. Periksa DATABASE_URL dan koneksi Neon.");
    }
    console.error("PostgreSQL tidak dapat dijangkau, beralih ke Mode Demo:", err);
    return false;
  }
}

async function ensurePgReady(): Promise<boolean> {
  if (!process.env.DATABASE_URL?.trim()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL wajib dikonfigurasi pada production.");
    }
    return false;
  }
  if (!migratePromise) {
    migratePromise = runPgMigrateAndSeed();
  }
  return migratePromise;
}

function mapPgRthRow(row: Record<string, unknown>): Rth {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category),
    district_id: Number(row.district_id),
    district_name: String(row.district_name ?? "Bandar Lampung"),
    address: String(row.address ?? ""),
    area_m2: Number(row.area_m2 ?? 0),
    facilities: Array.isArray(row.facilities)
      ? row.facilities.map((f) => String(f))
      : [],
    condition: (row.condition as RthCondition) ?? "baik",
    description: String(row.description ?? ""),
    lat: Number(row.lat),
    lng: Number(row.lng),
    boundary: (row.boundary as GeoPolygon | null) ?? null,
    hours: String(row.hours ?? "06.00 - 18.00 WIB"),
    is_active: Boolean(row.is_active ?? true),
    updated_at: new Date(String(row.updated_at ?? new Date().toISOString())).toISOString(),
    distance_km:
      row.distance_km !== undefined && row.distance_km !== null
        ? Math.round(Number(row.distance_km) * 100) / 100
        : undefined,
    report_count:
      row.report_count !== undefined && row.report_count !== null
        ? Number(row.report_count)
        : undefined,
  };
}

function mapPgReportRow(
  row: Record<string, unknown>,
  history?: ReportHistoryItem[]
): Report {
  const isAnon = Boolean(row.is_anonymous);
  return {
    id: String(row.id),
    tracking_code: String(row.tracking_code),
    rth_id: String(row.rth_id),
    rth_name: String(row.rth_name ?? "RTH Tidak Diketahui"),
    district_name: row.district_name ? String(row.district_name) : undefined,
    reporter_id: isAnon ? null : row.reporter_id ? String(row.reporter_id) : null,
    reporter_name: isAnon
      ? "Anonim"
      : row.reporter_name
        ? String(row.reporter_name)
        : "Warga Bandar Lampung",
    category: String(row.category),
    description: String(row.description),
    lat: Number(row.lat),
    lng: Number(row.lng),
    is_anonymous: isAnon,
    photos: Array.isArray(row.photos) ? row.photos.map((p) => String(p)) : [],
    status: row.status as ReportStatus,
    admin_note: String(row.admin_note ?? ""),
    created_at: new Date(String(row.created_at)).toISOString(),
    updated_at: new Date(String(row.updated_at)).toISOString(),
    history,
  };
}

const pgStore = {
  async listDistricts(): Promise<District[]> {
    const sql = getSqlClient();
    const rows = await sql`SELECT id, name FROM districts ORDER BY id ASC`;
    return rows.map((r) => ({ id: Number(r.id), name: String(r.name) }));
  },

  async listRth(filters: ListRthFilters = {}): Promise<Rth[]> {
    const sql = getSqlClient();
    const q = filters.q?.trim() ? `%${filters.q.trim().toLowerCase()}%` : null;
    const category = filters.category?.trim() || null;
    const district = filters.district?.trim() || null;
    const condition = filters.condition?.trim() || null;
    const includeInactive = Boolean(filters.includeInactive);

    const rows = await sql`
      SELECT
        r.*,
        d.name AS district_name,
        (SELECT COUNT(*)::int FROM reports rep WHERE rep.rth_id = r.id) AS report_count
      FROM rth r
      JOIN districts d ON d.id = r.district_id
      WHERE (${includeInactive}::boolean OR r.is_active = true)
        AND (${q}::text IS NULL OR (
          LOWER(r.name) LIKE ${q} OR
          LOWER(r.address) LIKE ${q} OR
          LOWER(d.name) LIKE ${q} OR
          LOWER(r.category) LIKE ${q}
        ))
        AND (${category}::text IS NULL OR r.category = ${category})
        AND (${district}::text IS NULL OR r.district_id::text = ${district} OR d.name = ${district})
        AND (${condition}::text IS NULL OR r.condition = ${condition})
      ORDER BY r.name ASC
    `;
    return rows.map(mapPgRthRow);
  },

  async getRth(id: string): Promise<{ rth: Rth; reports: Report[] } | null> {
    const sql = getSqlClient();
    const rthRows = await sql`
      SELECT
        r.*,
        d.name AS district_name,
        (SELECT COUNT(*)::int FROM reports rep WHERE rep.rth_id = r.id) AS report_count
      FROM rth r
      JOIN districts d ON d.id = r.district_id
      WHERE r.id = ${id}::uuid AND r.is_active = true
      LIMIT 1
    `;
    if (rthRows.length === 0) return null;
    const rth = mapPgRthRow(rthRows[0]);

    const repRows = await sql`
      SELECT
        rep.*,
        r.name AS rth_name,
        d.name AS district_name,
        u.name AS reporter_name
      FROM reports rep
      JOIN rth r ON r.id = rep.rth_id
      JOIN districts d ON d.id = r.district_id
      LEFT JOIN users u ON u.id = rep.reporter_id
      WHERE rep.rth_id = ${id}::uuid
      ORDER BY rep.created_at DESC
      LIMIT 20
    `;
    return {
      rth,
      reports: repRows.map((row) => ({
        ...sanitizePublicReport(mapPgReportRow(row)),
        tracking_code: "",
        admin_note: "",
        history: undefined,
      })),
    };
  },

  async nearby(lat: number, lng: number, radiusKm: number): Promise<Rth[]> {
    const sql = getSqlClient();
    const rows = await sql`
      SELECT * FROM (
        SELECT
          r.*,
          d.name AS district_name,
          (SELECT COUNT(*)::int FROM reports rep WHERE rep.rth_id = r.id) AS report_count,
          (6371 * acos(
            LEAST(1.0, GREATEST(-1.0,
              cos(radians(${lat})) * cos(radians(r.lat)) *
              cos(radians(r.lng) - radians(${lng})) +
              sin(radians(${lat})) * sin(radians(r.lat))
            ))
          )) AS distance_km
        FROM rth r
        JOIN districts d ON d.id = r.district_id
        WHERE r.is_active = true
      ) sub
      WHERE sub.distance_km <= ${radiusKm}
      ORDER BY sub.distance_km ASC
    `;
    return rows.map(mapPgRthRow);
  },

  async createReport(input: CreateReportInput): Promise<Report> {
    const sql = getSqlClient();
    const rthCheck = await sql`
      SELECT id FROM rth WHERE id = ${input.rth_id}::uuid AND is_active = true LIMIT 1
    `;
    if (rthCheck.length === 0) {
      throw new StoreError("Lokasi RTH tidak ditemukan.", 404);
    }

    const trackingCode = `UG-2026-${crypto.randomBytes(10).toString("hex").toUpperCase()}`;

    const inserted = await sql`
      INSERT INTO reports (
        tracking_code, rth_id, reporter_id, category, description,
        lat, lng, is_anonymous, photos, status, admin_note
      )
      VALUES (
        ${trackingCode},
        ${input.rth_id}::uuid,
        ${input.reporter_id}::uuid,
        ${input.category},
        ${input.description},
        ${input.lat},
        ${input.lng},
        ${input.is_anonymous},
        ${input.photos},
        'baru',
        ''
      )
      RETURNING id
    `;
    const newId = String(inserted[0].id);

    await sql`
      INSERT INTO report_history (report_id, status, note)
      VALUES (${newId}::uuid, 'baru', 'Laporan diterima')
    `;

    const full = await pgStore.trackReport(trackingCode);
    if (!full) {
      throw new StoreError("Gagal memuat laporan yang baru dibuat.", 500);
    }
    return full;
  },

  async trackReport(code: string): Promise<Report | null> {
    const sql = getSqlClient();
    const normalized = code.trim().toUpperCase();
    const rows = await sql`
      SELECT
        rep.*,
        r.name AS rth_name,
        d.name AS district_name,
        u.name AS reporter_name
      FROM reports rep
      JOIN rth r ON r.id = rep.rth_id
      JOIN districts d ON d.id = r.district_id
      LEFT JOIN users u ON u.id = rep.reporter_id
      WHERE UPPER(rep.tracking_code) = ${normalized}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const repId = String(rows[0].id);
    const histRows = await sql`
      SELECT id, report_id, status, note, created_at
      FROM report_history
      WHERE report_id = ${repId}::uuid
      ORDER BY created_at ASC
    `;
    const history: ReportHistoryItem[] = histRows.map((h) => ({
      id: String(h.id),
      report_id: String(h.report_id),
      status: h.status as ReportStatus,
      note: String(h.note ?? ""),
      created_at: new Date(String(h.created_at)).toISOString(),
    }));
    return sanitizePublicReport(mapPgReportRow(rows[0], history));
  },

  async listReports(filters: ListReportsFilters = {}): Promise<PaginatedReports> {
    const sql = getSqlClient();
    const status = filters.status?.trim() || null;
    const category = filters.category?.trim() || null;
    const reporterId = filters.reporterId?.trim() || null;
    const q = filters.q?.trim() ? `%${filters.q.trim().toLowerCase()}%` : null;
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 10));
    const offset = (page - 1) * pageSize;

    const countRows = await sql`
      SELECT COUNT(*)::int AS total
      FROM reports rep
      JOIN rth r ON r.id = rep.rth_id
      WHERE (${status}::text IS NULL OR rep.status = ${status})
        AND (${category}::text IS NULL OR rep.category = ${category})
        AND (${reporterId}::uuid IS NULL OR rep.reporter_id = ${reporterId}::uuid)
        AND (${q}::text IS NULL OR (
          LOWER(rep.tracking_code) LIKE ${q} OR
          LOWER(r.name) LIKE ${q} OR
          LOWER(rep.description) LIKE ${q} OR
          LOWER(rep.category) LIKE ${q}
        ))
    `;
    const total = Number(countRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const rows = await sql`
      SELECT
        rep.*,
        r.name AS rth_name,
        d.name AS district_name,
        u.name AS reporter_name
      FROM reports rep
      JOIN rth r ON r.id = rep.rth_id
      JOIN districts d ON d.id = r.district_id
      LEFT JOIN users u ON u.id = rep.reporter_id
      WHERE (${status}::text IS NULL OR rep.status = ${status})
        AND (${category}::text IS NULL OR rep.category = ${category})
        AND (${reporterId}::uuid IS NULL OR rep.reporter_id = ${reporterId}::uuid)
        AND (${q}::text IS NULL OR (
          LOWER(rep.tracking_code) LIKE ${q} OR
          LOWER(r.name) LIKE ${q} OR
          LOWER(rep.description) LIKE ${q} OR
          LOWER(rep.category) LIKE ${q}
        ))
      ORDER BY rep.created_at DESC
      LIMIT ${pageSize} OFFSET ${offset}
    `;

    const items: Report[] = [];
    for (const row of rows) {
      const repId = String(row.id);
      const histRows = await sql`
        SELECT id, report_id, status, note, created_at
        FROM report_history
        WHERE report_id = ${repId}::uuid
        ORDER BY created_at ASC
      `;
      const history: ReportHistoryItem[] = histRows.map((h) => ({
        id: String(h.id),
        report_id: String(h.report_id),
        status: h.status as ReportStatus,
        note: String(h.note ?? ""),
        created_at: new Date(String(h.created_at)).toISOString(),
      }));
      items.push(mapPgReportRow(row, history));
    }

    return {
      items,
      total,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    };
  },

  async listAllReportsForExport(): Promise<Report[]> {
    const sql = getSqlClient();
    const rows = await sql`
      SELECT
        rep.*,
        r.name AS rth_name,
        d.name AS district_name,
        u.name AS reporter_name
      FROM reports rep
      JOIN rth r ON r.id = rep.rth_id
      JOIN districts d ON d.id = r.district_id
      LEFT JOIN users u ON u.id = rep.reporter_id
      ORDER BY rep.created_at DESC
    `;
    return rows.map((row) => mapPgReportRow(row));
  },

  async updateReportStatus(
    id: string,
    action: ReportAction,
    note?: string
  ): Promise<Report> {
    const sql = getSqlClient();
    const existing = await sql`
      SELECT id, status, tracking_code FROM reports WHERE id = ${id}::uuid LIMIT 1
    `;
    if (existing.length === 0) {
      throw new StoreError("Laporan tidak ditemukan.", 404);
    }
    const currentStatus = existing[0].status as ReportStatus;
    const nextStatus = validateTransition(currentStatus, action);
    const cleanNote = note?.trim() || DEFAULT_ACTION_NOTES[action];

    await sql`
      UPDATE reports
      SET status = ${nextStatus}, admin_note = ${cleanNote}, updated_at = now()
      WHERE id = ${id}::uuid
    `;
    await sql`
      INSERT INTO report_history (report_id, status, note)
      VALUES (${id}::uuid, ${nextStatus}, ${cleanNote})
    `;

    const updated = await pgStore.trackReport(String(existing[0].tracking_code));
    if (!updated) {
      throw new StoreError("Gagal memuat ulang laporan.", 500);
    }
    return updated;
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<SafeUser> {
    const sql = getSqlClient();
    const email = input.email.trim().toLowerCase();
    const existing = await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1
    `;
    if (existing.length > 0) {
      throw new StoreError("Email sudah terdaftar.", 409);
    }
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM users`;
    const role = shouldBeAdmin(Number(countRows[0]?.cnt ?? 0));

    const inserted = await sql`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (${input.name.trim()}, ${email}, ${input.passwordHash}, ${role})
      RETURNING id, name, email, role, created_at
    `;
    const u = inserted[0];
    return {
      id: String(u.id),
      name: String(u.name),
      email: String(u.email),
      role: u.role as UserRole,
      created_at: new Date(String(u.created_at)).toISOString(),
    };
  },

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const sql = getSqlClient();
    const norm = email.trim().toLowerCase();
    const rows = await sql`
      SELECT id, name, email, password_hash, role, created_at
      FROM users
      WHERE LOWER(email) = ${norm}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const u = rows[0];
    return {
      id: String(u.id),
      name: String(u.name),
      email: String(u.email),
      password_hash: String(u.password_hash),
      role: u.role as UserRole,
      created_at: new Date(String(u.created_at)).toISOString(),
    };
  },

  async findUserById(id: string): Promise<SafeUser | null> {
    const sql = getSqlClient();
    const rows = await sql`
      SELECT id, name, email, role, created_at
      FROM users
      WHERE id = ${id}::uuid
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const u = rows[0];
    return {
      id: String(u.id),
      name: String(u.name),
      email: String(u.email),
      role: u.role as UserRole,
      created_at: new Date(String(u.created_at)).toISOString(),
    };
  },

  async listUsers(): Promise<SafeUser[]> {
    const sql = getSqlClient();
    const rows = await sql`
      SELECT id, name, email, role, created_at
      FROM users
      ORDER BY created_at DESC
    `;
    return rows.map((u) => ({
      id: String(u.id),
      name: String(u.name),
      email: String(u.email),
      role: u.role as UserRole,
      created_at: new Date(String(u.created_at)).toISOString(),
    }));
  },

  async setUserRole(id: string, role: UserRole): Promise<SafeUser | null> {
    const sql = getSqlClient();
    const rows = await sql`
      UPDATE users
      SET role = ${role}
      WHERE id = ${id}::uuid
      RETURNING id, name, email, role, created_at
    `;
    if (rows.length === 0) return null;
    const u = rows[0];
    return {
      id: String(u.id),
      name: String(u.name),
      email: String(u.email),
      role: u.role as UserRole,
      created_at: new Date(String(u.created_at)).toISOString(),
    };
  },

  async upsertRth(input: UpsertRthInput): Promise<Rth> {
    const sql = getSqlClient();
    const dist = await sql`
      SELECT id FROM districts WHERE id = ${input.district_id} LIMIT 1
    `;
    if (dist.length === 0) {
      throw new StoreError("Kecamatan tidak valid.", 400);
    }

    let rthId = input.id;
    if (rthId) {
      const updated = await sql`
        UPDATE rth
        SET
          name = ${input.name},
          category = ${input.category},
          district_id = ${input.district_id},
          address = ${input.address},
          area_m2 = ${input.area_m2},
          facilities = ${input.facilities},
          condition = ${input.condition},
          description = ${input.description},
          lat = ${input.lat},
          lng = ${input.lng},
          hours = ${input.hours},
          updated_at = now()
        WHERE id = ${rthId}::uuid
        RETURNING id
      `;
      if (updated.length === 0) {
        throw new StoreError("Data RTH tidak ditemukan.", 404);
      }
    } else {
      const inserted = await sql`
        INSERT INTO rth (
          name, category, district_id, address, area_m2,
          facilities, condition, description, lat, lng, hours, is_active
        )
        VALUES (
          ${input.name}, ${input.category}, ${input.district_id}, ${input.address},
          ${input.area_m2}, ${input.facilities}, ${input.condition}, ${input.description},
          ${input.lat}, ${input.lng}, ${input.hours}, true
        )
        RETURNING id
      `;
      rthId = String(inserted[0].id);
    }

    const rows = await sql`
      SELECT
        r.*,
        d.name AS district_name,
        (SELECT COUNT(*)::int FROM reports rep WHERE rep.rth_id = r.id) AS report_count
      FROM rth r
      JOIN districts d ON d.id = r.district_id
      WHERE r.id = ${rthId}::uuid
      LIMIT 1
    `;
    return mapPgRthRow(rows[0]);
  },

  async softDeleteRth(id: string): Promise<boolean> {
    const sql = getSqlClient();
    const rows = await sql`
      UPDATE rth
      SET is_active = false, updated_at = now()
      WHERE id = ${id}::uuid
      RETURNING id
    `;
    return rows.length > 0;
  },

  async stats(): Promise<StatsResponse> {
    const [districts, rths, reports] = await Promise.all([
      pgStore.listDistricts(),
      pgStore.listRth({ includeInactive: false }),
      pgStore.listAllReportsForExport(),
    ]);
    return computeStatsFromData(districts, rths, reports);
  },
};

async function getStore() {
  const usePg = await ensurePgReady();
  return usePg ? pgStore : memoryStore;
}

export const store = {
  async getMode(): Promise<"postgres" | "demo"> {
    const usePg = await ensurePgReady();
    return usePg ? "postgres" : "demo";
  },
  async listDistricts() {
    return (await getStore()).listDistricts();
  },
  async listRth(filters?: ListRthFilters) {
    return (await getStore()).listRth(filters);
  },
  async getRth(id: string) {
    return (await getStore()).getRth(id);
  },
  async nearby(lat: number, lng: number, radiusKm: number) {
    return (await getStore()).nearby(lat, lng, radiusKm);
  },
  async createReport(input: CreateReportInput) {
    return (await getStore()).createReport(input);
  },
  async trackReport(code: string) {
    return (await getStore()).trackReport(code);
  },
  async listReports(filters?: ListReportsFilters) {
    return (await getStore()).listReports(filters);
  },
  async listAllReportsForExport() {
    return (await getStore()).listAllReportsForExport();
  },
  async updateReportStatus(id: string, action: ReportAction, note?: string) {
    return (await getStore()).updateReportStatus(id, action, note);
  },
  async createUser(input: { name: string; email: string; passwordHash: string }) {
    return (await getStore()).createUser(input);
  },
  async findUserByEmail(email: string) {
    return (await getStore()).findUserByEmail(email);
  },
  async findUserById(id: string) {
    return (await getStore()).findUserById(id);
  },
  async listUsers() {
    return (await getStore()).listUsers();
  },
  async setUserRole(id: string, role: UserRole) {
    return (await getStore()).setUserRole(id, role);
  },
  async upsertRth(input: UpsertRthInput) {
    return (await getStore()).upsertRth(input);
  },
  async softDeleteRth(id: string) {
    return (await getStore()).softDeleteRth(id);
  },
  async stats() {
    return (await getStore()).stats();
  },
};

