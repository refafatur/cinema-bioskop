const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "customer" | "cashier";
}

export interface Movie {
  id: number;
  title: string;
  synopsis: string;
  duration_minutes: number;
  poster_url: string;
  status: "now_showing" | "coming_soon";
}

export interface Studio {
  id: number;
  name: string;
  total_rows: number;
  total_cols: number;
}

export interface SeatStatus {
  id: number;
  row_label: string;
  seat_number: number;
  status: "available" | "locked" | "sold";
}

export interface Schedule {
  id: number;
  movie_id: number;
  movie?: Movie;
  studio_id: number;
  studio?: Studio;
  start_time: string;
  price: number;
}

export interface FnbItem {
  id: number;
  name: string;
  price: number;
}

export interface Booking {
  id: number;
  booking_code: string;
  total_price: number;
  payment_method: string;
  status: "pending" | "paid" | "cancelled";
  checked_in: boolean;
  expires_at?: string;
  schedule?: Schedule;
  booking_seats?: { id: number; seat: { row_label: string; seat_number: number } }[];
}

export function getAuth(): { token: string | null; user: User | null } {
  if (typeof window === "undefined") return { token: null, user: null };
  const token = localStorage.getItem("cinema_token");
  const rawUser = localStorage.getItem("cinema_user");
  return {
    token,
    user: rawUser ? (JSON.parse(rawUser) as User) : null,
  };
}

export function setAuth(token: string, user: User) {
  localStorage.setItem("cinema_token", token);
  localStorage.setItem("cinema_user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("cinema_token");
  localStorage.removeItem("cinema_user");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { token } = getAuth();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function uploadPoster(file: File): Promise<string> {
  const { token } = getAuth();
  const formData = new FormData();
  formData.append("file", file);

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/admin/upload`, {
    method: "POST",
    headers,
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Upload failed (${res.status})`);
  }
  return data.url as string;
}
