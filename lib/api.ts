import {
  District,
  Report,
  ReportAction,
  Rth,
  RthCondition,
  SafeUser,
  StatsResponse,
  UserRole,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    const msg =
      typeof data.error === "string"
        ? data.error
        : "Permintaan gagal diproses.";
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export async function fetchHealth(): Promise<{ ok: boolean; mode: "demo" | "postgres" }> {
  return request("/api/health", { cache: "no-store" });
}

export async function fetchDistricts(): Promise<District[]> {
  const res = await request<{ districts: District[] }>("/api/districts");
  return res.districts;
}

export async function fetchRths(params?: {
  q?: string;
  category?: string;
  district?: string;
  condition?: string;
}): Promise<Rth[]> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set("q", params.q);
  if (params?.category) sp.set("category", params.category);
  if (params?.district) sp.set("district", params.district);
  if (params?.condition) sp.set("condition", params.condition);
  const qs = sp.toString();
  const res = await request<{ items: Rth[] }>(`/api/rth${qs ? `?${qs}` : ""}`);
  return res.items;
}

export async function fetchRthDetail(
  id: string
): Promise<{ rth: Rth; reports: Report[] }> {
  return request(`/api/rth/${encodeURIComponent(id)}`);
}

export async function fetchNearbyRths(
  lat: number,
  lng: number,
  radiusKm = 5
): Promise<Rth[]> {
  const sp = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius_km: String(radiusKm),
  });
  const res = await request<{ items: Rth[] }>(`/api/rth/nearby?${sp.toString()}`);
  return res.items;
}

export async function fetchLatestReports(limit = 5): Promise<Report[]> {
  const res = await request<{ items: Report[] }>(`/api/reports?limit=${limit}`);
  return res.items;
}

export async function createReport(payload: {
  rth_id: string;
  category: string;
  description: string;
  lat: number;
  lng: number;
  is_anonymous: boolean;
  photos: string[];
}): Promise<{ report: Report; tracking_code: string }> {
  return request("/api/reports", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function trackReport(code: string): Promise<Report> {
  const res = await request<{ report: Report }>(
    `/api/reports/track?code=${encodeURIComponent(code)}`
  );
  return res.report;
}

export async function fetchStats(): Promise<StatsResponse> {
  return request("/api/stats", { cache: "no-store" });
}

export async function fetchMe(): Promise<SafeUser | null> {
  const res = await request<{ user: SafeUser | null }>("/api/auth/me", {
    cache: "no-store",
  });
  return res.user;
}

export async function loginUser(payload: {
  email: string;
  password: string;
}): Promise<SafeUser> {
  const res = await request<{ user: SafeUser }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function registerUser(payload: {
  name: string;
  email: string;
  password: string;
}): Promise<SafeUser> {
  const res = await request<{ user: SafeUser }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function logoutUser(): Promise<void> {
  await request("/api/auth/logout", { method: "POST" });
}

export async function fetchMyReports(): Promise<Report[]> {
  const res = await request<{ items: Report[] }>("/api/me/reports", {
    cache: "no-store",
  });
  return res.items;
}

export async function fetchAdminReports(params: {
  status?: string;
  category?: string;
  q?: string;
  page?: number;
  page_size?: number;
}): Promise<{
  items: Report[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}> {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.page) sp.set("page", String(params.page));
  if (params.page_size) sp.set("page_size", String(params.page_size));
  return request(`/api/admin/reports?${sp.toString()}`, { cache: "no-store" });
}

export async function updateAdminReportStatus(
  id: string,
  payload: { action: ReportAction; note?: string }
): Promise<Report> {
  const res = await request<{ report: Report }>(
    `/api/admin/reports/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.report;
}

export async function upsertAdminRth(payload: {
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
}): Promise<Rth> {
  const method = payload.id ? "PUT" : "POST";
  const res = await request<{ rth: Rth }>("/api/admin/rth", {
    method,
    body: JSON.stringify(payload),
  });
  return res.rth;
}

export async function deleteAdminRth(id: string): Promise<void> {
  await request(`/api/admin/rth?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function fetchAdminUsers(): Promise<SafeUser[]> {
  const res = await request<{ users: SafeUser[] }>("/api/admin/users", {
    cache: "no-store",
  });
  return res.users;
}

export async function updateAdminUserRole(
  id: string,
  role: UserRole
): Promise<SafeUser> {
  const res = await request<{ user: SafeUser }>(
    `/api/admin/users/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }
  );
  return res.user;
}

