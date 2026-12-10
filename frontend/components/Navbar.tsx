"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearAuth, getAuth, User } from "@/lib/api";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(getAuth().user);
  }, []);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <header className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-[#005350]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#005350] text-[#d4af37] text-sm font-extrabold">
            21
          </span>
          <span>Cinema Bioskop</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link href="/" className="hover:text-[#005350] transition">
            Film & Jadwal
          </Link>
          {user?.role === "admin" && (
            <Link href="/admin" className="hover:text-[#005350] transition">
              Dashboard Admin
            </Link>
          )}
          {(user?.role === "cashier" || user?.role === "admin") && (
            <Link href="/cashier" className="hover:text-[#005350] transition">
              Kasir / POS
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                {user.name} ({user.role})
              </span>
              <button
                onClick={handleLogout}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition"
              >
                Keluar
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="text-xs px-4 py-2 rounded-lg bg-[#005350] hover:bg-[#00413f] text-white font-medium transition"
            >
              Masuk / Daftar
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
