"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, setAuth, User } from "@/lib/api";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = isRegister ? "/auth/register" : "/auth/login";
      const body = isRegister
        ? { name, email, password }
        : { email, password };

      const res = await apiFetch<{ token: string; user: User }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });

      setAuth(res.token, res.user);
      if (res.user.role === "admin") {
        window.location.href = "/admin";
      } else if (res.user.role === "cashier") {
        window.location.href = "/cashier";
      } else {
        window.location.href = "/";
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Autentikasi gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background:
          "radial-gradient(circle at 50% 0%, #cce8e4 0%, #e9f5f3 45%, #ffffff 100%)",
      }}
    >
      <Link href="/" className="xxi-brand mb-6">
        <span className="xxi-brand-italic">Cinema</span>
        <span className="xxi-brand-accent">XXI</span>
      </Link>

      <div className="w-full max-w-md bg-white border border-slate-200/80 shadow-lg shadow-[#006863]/5 rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">
            {isRegister ? "Buat akun m.tix" : "Masuk ke m.tix"}
          </h1>
          <p className="text-xs text-slate-500">
            {isRegister
              ? "Daftar akun untuk memesan tiket bioskop lebih mudah."
              : "Nikmati kemudahan pesan tiket & m.food di Cinema XXI."}
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-slate-100 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setError("");
            }}
            className={`py-2 rounded-full transition cursor-pointer ${
              !isRegister
                ? "bg-white text-[#006863] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setError("");
            }}
            className={`py-2 rounded-full transition cursor-pointer ${
              isRegister
                ? "bg-white text-[#006863] shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Daftar
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Nama Lengkap
              </label>
              <input
                required
                placeholder="Masukkan nama lengkap"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 outline-none focus:border-[#006863] focus:bg-white transition"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              required
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 outline-none focus:border-[#006863] focus:bg-white transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 outline-none focus:border-[#006863] focus:bg-white transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#006863] hover:bg-[#004e4a] disabled:opacity-50 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
          >
            {loading
              ? "Memproses..."
              : isRegister
              ? "Buat akun"
              : "Masuk"}
          </button>
        </form>

        <div className="text-center pt-2">
          <Link
            href="/"
            className="text-xs font-medium text-slate-500 hover:text-[#006863]"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
