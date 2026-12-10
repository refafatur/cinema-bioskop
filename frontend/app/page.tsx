"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Stepper from "@/components/Stepper";
import SeatMap from "@/components/SeatMap";
import {
  apiFetch,
  Booking,
  clearAuth,
  FnbItem,
  getAuth,
  Movie,
  Schedule,
  SeatStatus,
  User,
} from "@/lib/api";

const STEPS = ["Pilih Film & Jadwal", "Pilih Kursi", "F&B (Opsional)", "Pembayaran"];
const CITIES = ["JABODETABEK", "BANDUNG", "SURABAYA", "MEDAN", "BALI"];

export default function CustomerBookingPage() {
  const [step, setStep] = useState(1);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [seats, setSeats] = useState<SeatStatus[]>([]);
  const [fnbItems, setFnbItems] = useState<FnbItem[]>([]);

  const [city, setCity] = useState("JABODETABEK");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);
  const [fnbCart, setFnbCart] = useState<Record<number, number>>({});
  const [paymentMethod, setPaymentMethod] = useState("qris");

  const [loading, setLoading] = useState(false);
  const [moviesLoading, setMoviesLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setUser(getAuth().user);
    apiFetch<Movie[]>("/movies")
      .then(setMovies)
      .catch((e) => setError(e.message))
      .finally(() => setMoviesLoading(false));
    apiFetch<FnbItem[]>("/fnb")
      .then(setFnbItems)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedMovieId) return;
    apiFetch<Schedule[]>(`/schedules?movie_id=${selectedMovieId}`)
      .then(setSchedules)
      .catch((e) => setError(e.message));
  }, [selectedMovieId]);

  const loadSeats = async (schedule: Schedule) => {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ seats: SeatStatus[] }>(
        `/schedules/${schedule.id}/seats`
      );
      setSeats(res.seats);
      setSelectedSchedule(schedule);
      setSelectedSeatIds([]);
      setStep(2);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat kursi");
    } finally {
      setLoading(false);
    }
  };

  const toggleSeat = (seatId: number) => {
    setSelectedSeatIds((prev) =>
      prev.includes(seatId) ? prev.filter((id) => id !== seatId) : [...prev, seatId]
    );
  };

  const updateFnbQty = (id: number, delta: number) => {
    setFnbCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const ticketTotal = (selectedSchedule?.price || 0) * selectedSeatIds.length;
  const fnbTotal = fnbItems.reduce(
    (sum, item) => sum + item.price * (fnbCart[item.id] || 0),
    0
  );
  const grandTotal = ticketTotal + fnbTotal;

  const handleCheckout = async () => {
    if (!selectedSchedule || selectedSeatIds.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const fnbPayload = Object.entries(fnbCart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ fnb_item_id: Number(id), quantity: qty }));

      const booking = await apiFetch<Booking>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          schedule_id: selectedSchedule.id,
          seat_ids: selectedSeatIds,
          payment_method: paymentMethod,
          fnb_items: fnbPayload,
        }),
      });

      const paid = await apiFetch<Booking>(`/bookings/${booking.booking_code}/pay`, {
        method: "POST",
      });
      setConfirmedBooking(paid);
      setStep(4);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Pembayaran gagal");
    } finally {
      setLoading(false);
    }
  };

  const resetBooking = () => {
    setStep(1);
    setSelectedMovieId(null);
    setSelectedSchedule(null);
    setSelectedSeatIds([]);
    setFnbCart({});
    setConfirmedBooking(null);
    setError("");
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
  };

  const filteredMovies = movies.filter((m) =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const nowShowing = filteredMovies.filter((m) => m.status === "now_showing");
  const comingSoon = filteredMovies.filter((m) => m.status === "coming_soon");
  const selectedMovie = movies.find((m) => m.id === selectedMovieId) || null;

  const renderNavbar = () => (
    <header className="xxi-navbar">
      <div className="xxi-navbar-inner">
        <div className="flex items-center gap-4">
          <button onClick={resetBooking} className="xxi-brand">
            <span className="xxi-brand-italic">Cinema</span>
            <span className="xxi-brand-accent">XXI</span>
          </button>

          <div className="hidden sm:inline-flex xxi-city-pill">
            <svg className="w-3.5 h-3.5 text-[#006863]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="xxi-city-select"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm font-medium">
          <a href="#promo" className="hidden md:inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 px-2 py-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
            Promo
          </a>
          {user ? (
            <>
              <span className="text-slate-700 hidden sm:inline">
                Halo, <strong>{user.name}</strong>
              </span>
              {user.role === "admin" && (
                <Link href="/admin" className="xxi-btn-outline">
                  Admin
                </Link>
              )}
              {(user.role === "cashier" || user.role === "admin") && (
                <Link href="/cashier" className="xxi-btn-outline">
                  Kasir
                </Link>
              )}
              <button onClick={handleLogout} className="xxi-btn-outline cursor-pointer">
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-slate-700 hover:text-slate-900 px-3 py-1.5 font-semibold">
                Login
              </Link>
              <Link href="/login" className="xxi-btn-primary">
                Buat akun
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );

  if (selectedMovieId !== null) {
    return (
      <div className="min-h-screen bg-[#F5F7F9] text-slate-900">
        {renderNavbar()}
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <button
            onClick={resetBooking}
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#006863] hover:underline cursor-pointer"
          >
            ← Kembali ke Beranda
          </button>

          <Stepper steps={STEPS} currentStep={step} />

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {step === 1 && selectedMovie && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row gap-6">
                {selectedMovie.poster_url ? (
                  <img
                    src={selectedMovie.poster_url}
                    alt={selectedMovie.title}
                    className="w-36 h-52 object-cover rounded-xl border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-36 h-52 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs shrink-0">
                    No Poster
                  </div>
                )}
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#006863]/10 text-[#006863]">
                    {selectedMovie.status === "now_showing" ? "Lagi Tayang" : "Segera Tayang"}
                  </span>
                  <h1 className="text-2xl font-bold text-slate-900">{selectedMovie.title}</h1>
                  <p className="text-sm text-slate-600">{selectedMovie.synopsis || "Tidak ada sinopsis."}</p>
                  <p className="text-xs font-medium text-slate-500">
                    Durasi: {selectedMovie.duration_minutes} menit
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  Pilih Jadwal Tayang ({city})
                </h2>
                {schedules.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Belum ada jadwal tayang untuk film ini.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {schedules.map((sch) => (
                      <button
                        key={sch.id}
                        disabled={loading}
                        onClick={() => loadSeats(sch)}
                        className="p-4 rounded-xl border border-slate-200 hover:border-[#006863] hover:bg-[#006863]/5 text-left transition cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#006863]">
                          {sch.studio?.name || `Studio #${sch.studio_id}`}
                        </div>
                        <div className="text-base font-bold text-slate-900 mt-1">
                          {new Date(sch.start_time).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {new Date(sch.start_time).toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          })}
                        </div>
                        <div className="text-sm font-semibold text-slate-800 mt-2">
                          Rp {sch.price.toLocaleString("id-ID")}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && selectedSchedule && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Pilih Kursi</h2>
                  <p className="text-xs text-slate-500">
                    {selectedMovie?.title} • {selectedSchedule.studio?.name}
                  </p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Ganti Jadwal
                </button>
              </div>

              <SeatMap
                seats={seats}
                selectedIds={selectedSeatIds}
                onToggle={toggleSeat}
              />

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="text-sm">
                  Kursi dipilih:{" "}
                  <strong className="text-[#006863]">{selectedSeatIds.length}</strong>{" "}
                  (Rp {ticketTotal.toLocaleString("id-ID")})
                </div>
                <button
                  disabled={selectedSeatIds.length === 0}
                  onClick={() => setStep(3)}
                  className="xxi-btn-primary disabled:opacity-40"
                >
                  Lanjut ke m.food
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  m.food & Pembayaran
                </h2>
                <button
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Kembali ke Kursi
                </button>
              </div>

              {fnbItems.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {fnbItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
                    >
                      <div>
                        <div className="font-semibold text-sm">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          Rp {item.price.toLocaleString("id-ID")}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateFnbQty(item.id, -1)}
                          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 font-bold"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">
                          {fnbCart[item.id] || 0}
                        </span>
                        <button
                          onClick={() => updateFnbQty(item.id, 1)}
                          className="w-7 h-7 rounded-full bg-[#006863]/10 text-[#006863] hover:bg-[#006863]/20 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold text-slate-600">
                  Metode Pembayaran
                </label>
                <div className="flex gap-3">
                  {["qris", "va_bca", "gopay"].map((m) => (
                    <button
                      key={m}
                      onClick={() => setPaymentMethod(m)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                        paymentMethod === m
                          ? "border-[#006863] bg-[#006863]/10 text-[#006863]"
                          : "border-slate-200 text-slate-600"
                      }`}
                    >
                      {m.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Total Pembayaran</div>
                  <div className="text-xl font-bold text-[#006863]">
                    Rp {grandTotal.toLocaleString("id-ID")}
                  </div>
                </div>
                <button
                  disabled={loading}
                  onClick={handleCheckout}
                  className="xxi-btn-primary disabled:opacity-50"
                >
                  {loading ? "Memproses..." : "Bayar Sekarang"}
                </button>
              </div>
            </div>
          )}

          {step === 4 && confirmedBooking && (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl">
                ✓
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Pembayaran Berhasil!
              </h2>
              <p className="text-sm text-slate-600">
                Kode Booking Anda:{" "}
                <strong className="text-[#006863] text-base">
                  {confirmedBooking.booking_code}
                </strong>
              </p>
              <button onClick={resetBooking} className="xxi-btn-primary">
                Pesan Tiket Lainnya
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="xxi-page">
      {renderNavbar()}

      <section className="xxi-hero">
        <div className="xxi-hero-inner">
          <h1 className="xxi-hero-title">Feel the memories beyond</h1>

          <div className="xxi-search-wrap">
            <svg className="xxi-search-icon w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari film atau bioskop"
              className="xxi-search-input"
            />
          </div>

          <div className="xxi-quick-grid">
            <a href="#lagi-tayang" className="xxi-quick-item">
              <div className="xxi-quick-icon">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <span>Bioskop</span>
            </a>
            <a href="#lagi-tayang" className="xxi-quick-item">
              <div className="xxi-quick-icon">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                </svg>
              </div>
              <span>Film</span>
            </a>
            <a href="#mfood" className="xxi-quick-item">
              <div className="xxi-quick-icon">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <span>m.food</span>
            </a>
            <a href="#studio" className="xxi-quick-item">
              <div className="xxi-quick-icon">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <span>Sewa Tempat</span>
            </a>
          </div>

          <div className="xxi-promo-row">
            <div className="xxi-promo-banner bg-gradient-to-r from-[#221242] to-[#4c1d95]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                XXI Cafe
              </span>
              <div>
                <div className="font-extrabold text-base leading-tight">POPCORN PARTY</div>
                <div className="text-[11px] text-white/80 mt-0.5">Hemat hingga 30% tiap weekend</div>
              </div>
            </div>

            <div className="xxi-promo-banner bg-gradient-to-r from-[#0284c7] to-[#22d3ee]">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 w-fit px-2 py-0.5 rounded-full">
                gopay
              </span>
              <div>
                <div className="font-extrabold text-base leading-tight">Gratis Biaya Admin XXI</div>
                <div className="text-[11px] text-white/90 mt-0.5">Pakai GoPay tiap hari</div>
              </div>
            </div>

            <div className="xxi-promo-banner bg-gradient-to-r from-[#064e3b] to-[#047857]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                XXI Cafe
              </span>
              <div>
                <div className="font-extrabold text-base leading-tight">HALAL INDONESIA</div>
                <div className="text-[11px] text-white/85 mt-0.5">Tersertifikasi Halal di seluruh outlet</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="xxi-main">
        {/* Lagi Tayang */}
        <section id="lagi-tayang">
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Lagi tayang</h2>
            <a href="#advance-ticket" className="xxi-see-all-gold">
              See All
            </a>
          </div>

          {moviesLoading ? (
            <div className="xxi-movie-grid-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2.5">
                  <div className="xxi-poster-box xxi-skeleton" />
                  <div className="h-4 w-3/4 xxi-skeleton" />
                  <div className="h-3 w-1/3 xxi-skeleton" />
                </div>
              ))}
            </div>
          ) : nowShowing.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
              Belum ada film yang sedang tayang. Tambahkan film melalui halaman Admin.
            </div>
          ) : (
            <div className="xxi-movie-grid-4">
              {nowShowing.slice(0, 4).map((movie) => (
                <button
                  key={movie.id}
                  onClick={() => setSelectedMovieId(movie.id)}
                  className="xxi-movie-card group"
                >
                  <div className="xxi-poster-box">
                    {movie.poster_url ? (
                      <img src={movie.poster_url} alt={movie.title} className="xxi-poster-img" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        No Poster
                      </div>
                    )}
                  </div>
                  <h3 className="mt-2.5 font-bold text-sm text-slate-900 line-clamp-1 group-hover:text-[#006863]">
                    {movie.title}
                  </h3>
                  <p className="text-xs text-slate-500">{movie.duration_minutes} menit</p>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Advance ticket sales */}
        <section id="advance-ticket">
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Advance ticket sales</h2>
            <a href="#lagi-tayang" className="xxi-btn-outline">
              Lihat semua &gt;
            </a>
          </div>

          <div className="xxi-movie-grid-6">
            {(nowShowing.length > 0 ? nowShowing : movies).slice(0, 6).map((movie) => (
              <button
                key={`adv-${movie.id}`}
                onClick={() => setSelectedMovieId(movie.id)}
                className="xxi-movie-card group"
              >
                <div className="xxi-poster-box xxi-poster-box-sm">
                  <span className="xxi-badge-advance">Advance ticket sales</span>
                  {movie.poster_url ? (
                    <img src={movie.poster_url} alt={movie.title} className="xxi-poster-img" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                      No Poster
                    </div>
                  )}
                </div>
                <h3 className="mt-2 font-bold text-xs text-slate-900 uppercase line-clamp-2 group-hover:text-[#006863]">
                  {movie.title}
                </h3>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">2D</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 font-semibold text-amber-800">R13+</span>
                  <span>{movie.duration_minutes}m</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Bentar lagi tayang di XXI */}
        <section>
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Bentar lagi tayang di XXI</h2>
            <a href="#lagi-tayang" className="xxi-btn-outline">
              Lihat semua &gt;
            </a>
          </div>

          {moviesLoading ? (
            <div className="xxi-movie-grid-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="xxi-poster-box xxi-poster-box-sm xxi-skeleton" />
                  <div className="h-3 w-4/5 xxi-skeleton" />
                  <div className="h-2.5 w-1/2 xxi-skeleton" />
                </div>
              ))}
            </div>
          ) : comingSoon.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada daftar film yang akan datang.</p>
          ) : (
            <div className="xxi-movie-grid-6">
              {comingSoon.slice(0, 6).map((movie) => (
                <button
                  key={`cs-${movie.id}`}
                  onClick={() => setSelectedMovieId(movie.id)}
                  className="xxi-movie-card group"
                >
                  <div className="xxi-poster-box xxi-poster-box-sm">
                    {movie.poster_url ? (
                      <img src={movie.poster_url} alt={movie.title} className="xxi-poster-img" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        No Poster
                      </div>
                    )}
                  </div>
                  <div className="mt-2 text-[10px] font-semibold text-[#006863]">
                    Tayang : Segera
                  </div>
                  <h3 className="font-bold text-xs text-slate-900 uppercase line-clamp-2 group-hover:text-[#006863]">
                    {movie.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">2D</span>
                    <span>{movie.duration_minutes}m</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Promo menarik untuk kamu */}
        <section id="promo">
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Promo menarik untuk kamu</h2>
            <span className="xxi-btn-outline">Lihat semua &gt;</span>
          </div>

          <div className="xxi-promo-row">
            <div className="xxi-promo-banner bg-gradient-to-br from-slate-900 to-slate-800">
              <div className="text-xs font-semibold text-amber-300">XXI SCREEN JOURNAL</div>
              <div className="text-sm font-bold">Koleksi eksklusif merchandise XXI</div>
            </div>
            <div className="xxi-promo-banner bg-gradient-to-br from-indigo-900 to-purple-800">
              <div className="text-xs font-semibold text-indigo-200">CINEMA COLLECTIBLES</div>
              <div className="text-sm font-bold">Dapatkan tiket & kartu edisi terbatas</div>
            </div>
            <div className="xxi-promo-banner bg-gradient-to-br from-sky-900 to-blue-700">
              <div className="text-xs font-semibold text-sky-200">BCA</div>
              <div className="text-sm font-bold">Diskon 50% Tiket Nonton tiap Jumat</div>
            </div>
          </div>
        </section>

        {/* Yuk, nyemil di m.food */}
        <section id="mfood">
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Yuk, nyemil di m.food</h2>
          </div>
          <div className="xxi-mfood-banner">
            <div className="space-y-3 max-w-md">
              <h3 className="text-xl font-bold text-slate-900">
                Makanan & minuman enak siap nemenin nonton!
              </h3>
              <a href="#lagi-tayang" className="xxi-btn-dark">
                Pesan m.food
              </a>
            </div>
          </div>
        </section>

        {/* Cari tau studio XXI, yuk! */}
        <section id="studio">
          <div className="xxi-section-header">
            <h2 className="xxi-section-title">Cari tau studio XXI, yuk!</h2>
          </div>
          <div className="xxi-studio-grid">
            {[
              {
                name: "Studio Deluxe",
                desc: "Nikmati tontonan dengan kursi yang nyaman dan harga terjangkau.",
                bg: "from-rose-950 to-slate-900",
              },
              {
                name: "Studio The Premiere",
                desc: "Rasakan kemewahan kursi premium serta makanan istimewa dengan servis terbaik.",
                bg: "from-amber-950 to-slate-900",
              },
              {
                name: "Studio IMAX",
                desc: "Rasakan bedanya nonton film high-definition dengan sistem proyeksi laser 4K.",
                bg: "from-blue-950 to-slate-900",
              },
            ].map((st) => (
              <div key={st.name} className={`xxi-studio-card bg-gradient-to-br ${st.bg}`}>
                <div className="space-y-2">
                  <h3 className="font-bold text-base">{st.name}</h3>
                  <p className="text-xs text-white/80 leading-relaxed">{st.desc}</p>
                </div>
                <button
                  onClick={() =>
                    document.getElementById("lagi-tayang")?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="mt-4 w-fit px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
                >
                  Baca lebih lanjut
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Download m.tix banner */}
        <section>
          <div className="xxi-download-banner">
            <h3 className="text-lg sm:text-xl font-bold max-w-md">
              Download m.tix dan nikmati semua fitur dengan maksimal!
            </h3>
            <span className="px-5 py-2.5 rounded-full bg-white text-[#0c3537] text-xs font-bold">
              Tersedia di App Store & Play Store
            </span>
          </div>
        </section>
      </main>

      <footer className="xxi-footer">
        <div className="xxi-footer-inner">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="xxi-brand">
              <span className="xxi-brand-italic">Cinema</span>
              <span className="xxi-brand-accent">XXI</span>
            </div>

            <div className="px-4 py-1.5 rounded-full border border-slate-300 text-xs font-medium text-slate-700">
              Bahasa Indonesia ⌄
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-600 pt-2">
            {["Tentang kami", "FAQ", "Syarat penggunaan", "Relasi Investor", "Lowongan", "Kebijakan privasi", "Hubungi kami"].map(
              (link) => (
                <a key={link} href="#" className="hover:text-slate-900">
                  {link}
                </a>
              )
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Copyrights © 1999-2026 PT Nusantara Sejahtera Raya Tbk. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
