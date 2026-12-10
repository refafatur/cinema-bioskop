"use client";

import { useEffect, useState } from "react";
import SidebarLayout, { SidebarItem } from "@/components/SidebarLayout";
import { apiFetch, Movie, Studio, uploadPoster, User } from "@/lib/api";

const ADMIN_MENU: SidebarItem[] = [
  { key: "movies", label: "Kelola Film" },
  { key: "studios", label: "Konfigurasi Studio" },
  { key: "schedules", label: "Jadwal & Harga" },
  { key: "cashiers", label: "Tambah Kasir" },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState("movies");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [cashiers, setCashiers] = useState<User[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [duration, setDuration] = useState(120);
  const [posterUrl, setPosterUrl] = useState("");
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [status, setStatus] = useState<"now_showing" | "coming_soon">("now_showing");

  const [studioName, setStudioName] = useState("");
  const [totalRows, setTotalRows] = useState(5);
  const [totalCols, setTotalCols] = useState(8);

  const [movieId, setMovieId] = useState<number>(0);
  const [studioId, setStudioId] = useState<number>(0);
  const [startTime, setStartTime] = useState("");
  const [price, setPrice] = useState(50000);

  const [cashierName, setCashierName] = useState("");
  const [cashierEmail, setCashierEmail] = useState("");
  const [cashierPassword, setCashierPassword] = useState("");

  const loadData = async () => {
    try {
      const [m, s] = await Promise.all([
        apiFetch<Movie[]>("/movies"),
        apiFetch<Studio[]>("/studios"),
      ]);
      setMovies(m);
      setStudios(s);
      if (m.length > 0 && movieId === 0) setMovieId(m[0].id);
      if (s.length > 0 && studioId === 0) setStudioId(s[0].id);
      const c = await apiFetch<User[]>("/admin/cashiers").catch(() => []);
      setCashiers(c);
    } catch {
      // ignore initial load error
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePosterChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadingPoster(true);
    try {
      const url = await uploadPoster(file);
      setPosterUrl(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal mengunggah poster");
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const created = await apiFetch<Movie>("/admin/movies", {
        method: "POST",
        body: JSON.stringify({
          title,
          synopsis,
          duration_minutes: Number(duration),
          poster_url: posterUrl,
          status,
        }),
      });
      setMsg(`Film "${created.title}" berhasil ditambahkan.`);
      setTitle("");
      setSynopsis("");
      await loadData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menambah film");
    }
  };

  const handleCreateStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const created = await apiFetch<Studio>("/admin/studios", {
        method: "POST",
        body: JSON.stringify({
          name: studioName,
          total_rows: Number(totalRows),
          total_cols: Number(totalCols),
        }),
      });
      setMsg(`Studio "${created.name}" (${totalRows * totalCols} kursi) berhasil dibuat.`);
      setStudioName("");
      await loadData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal membuat studio");
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      await apiFetch("/admin/schedules", {
        method: "POST",
        body: JSON.stringify({
          movie_id: Number(movieId),
          studio_id: Number(studioId),
          start_time: new Date(startTime).toISOString(),
          price: Number(price),
        }),
      });
      setMsg("Jadwal tayang berhasil dibuat!");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal membuat jadwal");
    }
  };

  const handleCreateCashier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    try {
      const created = await apiFetch<User>("/admin/cashiers", {
        method: "POST",
        body: JSON.stringify({
          name: cashierName,
          email: cashierEmail,
          password: cashierPassword,
        }),
      });
      setMsg(`Akun kasir "${created.name}" (${created.email}) berhasil dibuat.`);
      setCashierName("");
      setCashierEmail("");
      setCashierPassword("");
      await loadData();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal menambah kasir");
    }
  };

  return (
    <SidebarLayout
      title="Admin Panel"
      items={ADMIN_MENU}
      activeKey={activeTab}
      onSelect={(k) => {
        setActiveTab(k);
        setMsg("");
        setError("");
      }}
    >
      <div className="max-w-2xl space-y-4">
        <h1 className="text-2xl font-bold text-[#005350]">Dashboard Admin</h1>

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {msg}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {activeTab === "movies" && (
          <form
            onSubmit={handleCreateMovie}
            className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-semibold text-slate-900">Tambah Film Baru</h2>
            <input
              required
              placeholder="Judul Film"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
            <textarea
              placeholder="Sinopsis"
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              rows={3}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min={1}
                placeholder="Durasi (menit)"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "now_showing" | "coming_soon")
                }
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              >
                <option value="now_showing">Now Showing</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">
                Upload Poster Film (JPG / PNG / WebP)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterChange}
                  disabled={uploadingPoster}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#005350]/10 file:text-[#005350] hover:file:bg-[#005350]/20 cursor-pointer"
                />
                {uploadingPoster && (
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Mengunggah...
                  </span>
                )}
              </div>
              {posterUrl && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <img
                    src={posterUrl}
                    alt="Preview poster"
                    className="w-12 h-16 object-cover rounded-lg border border-slate-200"
                  />
                  <span className="text-xs text-emerald-700 font-medium">
                    Poster berhasil diunggah
                  </span>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={uploadingPoster}
              className="w-full py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] disabled:opacity-60 text-white font-medium text-sm"
            >
              Simpan Film
            </button>
          </form>
        )}

        {activeTab === "studios" && (
          <form
            onSubmit={handleCreateStudio}
            className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-semibold text-slate-900">Konfigurasi Studio & Kursi</h2>
            <input
              required
              placeholder="Nama Studio (misal: Studio 1 IMAX)"
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-600">Jumlah Baris (1-26)</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={26}
                  value={totalRows}
                  onChange={(e) => setTotalRows(Number(e.target.value))}
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Kursi per Baris</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={30}
                  value={totalCols}
                  onChange={(e) => setTotalCols(Number(e.target.value))}
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Total kursi otomatis: <strong>{totalRows * totalCols}</strong> kursi.
            </p>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] text-white font-medium text-sm"
            >
              Generate Studio
            </button>
          </form>
        )}

        {activeTab === "schedules" && (
          <form
            onSubmit={handleCreateSchedule}
            className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-semibold text-slate-900">Penjadwalan & Harga Tiket</h2>
            <select
              value={movieId}
              onChange={(e) => setMovieId(Number(e.target.value))}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            >
              {movies.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
            <select
              value={studioId}
              onChange={(e) => setStudioId(Number(e.target.value))}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            >
              {studios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.total_rows * s.total_cols} kursi)
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPrice(45000)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-medium"
              >
                Reguler (Rp 45.000)
              </button>
              <button
                type="button"
                onClick={() => setPrice(65000)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 font-medium"
              >
                Akhir Pekan (Rp 65.000)
              </button>
            </div>
            <input
              type="number"
              required
              min={1000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] text-white font-medium text-sm"
            >
              Simpan Jadwal Tayang
            </button>
          </form>
        )}

        {activeTab === "cashiers" && (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCashier}
              className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-semibold text-slate-900">Tambah Akun Kasir</h2>
              <input
                required
                placeholder="Nama Kasir"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <input
                type="email"
                required
                placeholder="Email Kasir"
                value={cashierEmail}
                onChange={(e) => setCashierEmail(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min. 6 karakter)"
                value={cashierPassword}
                onChange={(e) => setCashierPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] text-white font-medium text-sm"
              >
                Buat Akun Kasir
              </button>
            </form>

            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-5 space-y-3">
              <h3 className="font-semibold text-slate-900 text-sm">Daftar Kasir</h3>
              {cashiers.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada akun kasir.</p>
              ) : (
                <div className="space-y-2">
                  {cashiers.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                    >
                      <span className="font-medium text-slate-900">{c.name}</span>
                      <span className="text-xs text-slate-500">{c.email}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
