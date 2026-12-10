"use client";

import { useEffect, useState } from "react";
import SidebarLayout, { SidebarItem } from "@/components/SidebarLayout";
import SeatMap from "@/components/SeatMap";
import { apiFetch, Booking, Schedule, SeatStatus } from "@/lib/api";

const CASHIER_MENU: SidebarItem[] = [
  { key: "walkin", label: "Walk-In POS" },
  { key: "checkin", label: "Validasi / Check-In E-Tiket" },
];

export default function CashierPage() {
  const [tab, setTab] = useState("walkin");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [seats, setSeats] = useState<SeatStatus[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<number[]>([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [bookingCodeInput, setBookingCodeInput] = useState("");

  const [resultBooking, setResultBooking] = useState<Booking | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Schedule[]>("/schedules")
      .then(setSchedules)
      .catch(() => {});
  }, []);

  const selectSchedule = async (sch: Schedule) => {
    setError("");
    setMsg("");
    setResultBooking(null);
    try {
      const res = await apiFetch<{ seats: SeatStatus[] }>(`/schedules/${sch.id}/seats`);
      setSelectedSchedule(sch);
      setSeats(res.seats);
      setSelectedSeatIds([]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memuat kursi");
    }
  };

  const toggleSeat = (id: number) => {
    setSelectedSeatIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleWalkInPay = async () => {
    if (!selectedSchedule || selectedSeatIds.length === 0) return;
    setError("");
    setMsg("");
    try {
      const booking = await apiFetch<Booking>("/cashier/bookings", {
        method: "POST",
        body: JSON.stringify({
          schedule_id: selectedSchedule.id,
          seat_ids: selectedSeatIds,
          payment_method: paymentMethod,
        }),
      });
      setResultBooking(booking);
      setMsg(`Transaksi lunas! Kode: ${booking.booking_code}`);
      await selectSchedule(selectedSchedule);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Gagal memproses transaksi kasir");
    }
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setResultBooking(null);
    try {
      const res = await apiFetch<{ message: string; booking: Booking }>(
        "/cashier/checkin",
        {
          method: "POST",
          body: JSON.stringify({ booking_code: bookingCodeInput.trim() }),
        }
      );
      setMsg(res.message);
      setResultBooking(res.booking);
      setBookingCodeInput("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Check-in gagal");
    }
  };

  return (
    <SidebarLayout
      title="Kasir / POS"
      items={CASHIER_MENU}
      activeKey={tab}
      onSelect={(k) => {
        setTab(k);
        setMsg("");
        setError("");
      }}
    >
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[#005350]">Dashboard Kasir / POS</h1>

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

        {tab === "walkin" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-4 space-y-3">
              <h2 className="font-semibold text-slate-900 text-sm">Pilih Jadwal</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {schedules.map((sch) => (
                  <button
                    key={sch.id}
                    onClick={() => selectSchedule(sch)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                      selectedSchedule?.id === sch.id
                        ? "bg-[#005350]/5 border-[#005350] text-slate-900"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <p className="font-bold text-sm">{sch.movie?.title}</p>
                    <p className="text-slate-500 mt-1">
                      {sch.studio?.name} •{" "}
                      {new Date(sch.start_time).toLocaleString("id-ID", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </p>
                    <p className="text-[#005350] font-semibold mt-1">
                      Rp {sch.price.toLocaleString("id-ID")}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-6">
              {selectedSchedule ? (
                <>
                  <SeatMap
                    seats={seats}
                    selectedIds={selectedSeatIds}
                    onToggle={toggleSeat}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-3">
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="p-2 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900"
                      >
                        <option value="cash">Tunai</option>
                        <option value="qris">QRIS</option>
                      </select>
                      <span className="text-sm font-bold text-slate-900">
                        Total: Rp{" "}
                        {(selectedSchedule.price * selectedSeatIds.length).toLocaleString(
                          "id-ID"
                        )}
                      </span>
                    </div>
                    <button
                      disabled={selectedSeatIds.length === 0}
                      onClick={handleWalkInPay}
                      className="px-5 py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] disabled:opacity-40 text-sm font-semibold text-white"
                    >
                      Bayar & Cetak Tiket
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500 text-center py-12">
                  Pilih jadwal tayang di sebelah kiri untuk menampilkan kursi.
                </p>
              )}
            </div>
          </div>
        )}

        {tab === "checkin" && (
          <div className="max-w-md bg-white border border-slate-200 shadow-sm rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-slate-900">Validasi Kode Booking</h2>
            <form onSubmit={handleCheckIn} className="space-y-3">
              <input
                required
                placeholder="Masukkan Kode Booking (misal: TIX-173...)"
                value={bookingCodeInput}
                onChange={(e) => setBookingCodeInput(e.target.value)}
                className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 font-mono"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#005350] hover:bg-[#00413f] text-white font-medium text-sm"
              >
                Validasi & Check-In
              </button>
            </form>

            {resultBooking && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 text-slate-700">
                <p className="font-bold text-slate-900 text-sm">
                  {resultBooking.booking_code}
                </p>
                <p>Status: {resultBooking.status}</p>
                <p>
                  Total: Rp {resultBooking.total_price.toLocaleString("id-ID")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
