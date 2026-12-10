"use client";

interface StepperProps {
  steps: string[];
  currentStep: number;
}

export default function Stepper({ steps, currentStep }: StepperProps) {
  return (
    <div className="flex items-center justify-between mb-8">
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const isActive = stepNum === currentStep;
        const isDone = stepNum < currentStep;

        return (
          <div key={label} className="flex-1 flex items-center">
            <div className="flex items-center gap-2.5">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
                  isDone
                    ? "bg-emerald-600 text-white"
                    : isActive
                    ? "bg-[#005350] text-white ring-4 ring-[#005350]/15"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {isDone ? "✓" : stepNum}
              </div>
              <span
                className={`text-sm font-medium hidden sm:inline ${
                  isActive
                    ? "text-[#005350] font-semibold"
                    : isDone
                    ? "text-emerald-700"
                    : "text-slate-400"
                }`}
              >
                {label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-3 ${
                  isDone ? "bg-emerald-600" : "bg-slate-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
