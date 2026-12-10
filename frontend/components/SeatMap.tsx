"use client";

import { SeatStatus } from "@/lib/api";

interface SeatMapProps {
  seats: SeatStatus[];
  selectedIds: number[];
  onToggle: (seatId: number) => void;
}

export default function SeatMap({ seats, selectedIds, onToggle }: SeatMapProps) {
  const rows = Array.from(new Set(seats.map((s) => s.row_label))).sort();

  return (
    <div className="space-y-6">
      <div className="w-full max-w-lg mx-auto">
        <div className="h-2 bg-gradient-to-r from-transparent via-[#005350] to-transparent rounded-full mb-1" />
        <p className="text-center text-xs uppercase tracking-widest text-slate-500 font-semibold">
          Layar Bioskop
        </p>
      </div>

      <div className="flex flex-col items-center gap-2 overflow-x-auto py-2">
        {rows.map((row) => {
          const rowSeats = seats
            .filter((s) => s.row_label === row)
            .sort((a, b) => a.seat_number - b.seat_number);

          return (
            <div key={row} className="flex items-center gap-2">
              <span className="w-6 text-xs font-bold text-slate-500 text-right">
                {row}
              </span>
              <div className="flex gap-1.5">
                {rowSeats.map((seat) => {
                  const isSelected = selectedIds.includes(seat.id);
                  const isDisabled = seat.status !== "available";

                  let colorClass =
                    "bg-white hover:bg-slate-100 text-slate-800 border-slate-300";
                  if (seat.status === "sold") {
                    colorClass =
                      "bg-rose-100 text-rose-700 border-rose-300 cursor-not-allowed";
                  } else if (seat.status === "locked") {
                    colorClass =
                      "bg-amber-100 text-amber-800 border-amber-300 cursor-not-allowed";
                  } else if (isSelected) {
                    colorClass =
                      "bg-[#005350] text-white border-[#005350] ring-2 ring-[#005350]/30";
                  }

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => onToggle(seat.id)}
                      title={`${seat.row_label}${seat.seat_number} (${seat.status})`}
                      className={`w-9 h-9 rounded-lg border text-xs font-semibold transition ${colorClass}`}
                    >
                      {seat.row_label}
                      {seat.seat_number}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-5 text-xs text-slate-600 pt-2">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-white border border-slate-300 inline-block" />
          Tersedia
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-[#005350] border border-[#005350] inline-block" />
          Dipilih
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-amber-100 border border-amber-300 inline-block" />
          Terkunci Sementara
        </div>
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-rose-100 border border-rose-300 inline-block" />
          Terjual
        </div>
      </div>
    </div>
  );
}
