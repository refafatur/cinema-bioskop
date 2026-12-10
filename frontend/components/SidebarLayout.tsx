"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearAuth, getAuth, User } from "@/lib/api";

export interface SidebarItem {
  key: string;
  label: string;
}

interface SidebarLayoutProps {
  title: string;
  items: SidebarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  children: React.ReactNode;
}

export default function SidebarLayout({
  title,
  items,
  activeKey,
  onSelect,
  children,
}: SidebarLayoutProps) {
  const [open, setOpen] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    setUser(getAuth().user);
  }, []);

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen gap-6 max-w-7xl mx-auto p-4 sm:p-6">
      {open && (
        <aside className="w-60 shrink-0 bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {title}
            </div>
            <nav className="flex flex-col gap-1">
              {items.map((item) => (
                <button
                  key={item.key}
                  onClick={() => onSelect(item.key)}
                  className={`text-left px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    activeKey === item.key
                      ? "bg-[#005350] text-white"
                      : "text-slate-700 hover:bg-slate-200/70 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            {user && (
              <div className="px-2">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {user.name}
                </div>
                <div className="text-xs text-slate-500 capitalize">
                  {user.role}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle Sidebar"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 transition shadow-sm"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <span className="text-sm text-slate-500">
            {open ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
          </span>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
