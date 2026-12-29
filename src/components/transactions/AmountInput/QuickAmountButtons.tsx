interface QuickAmountButtonsProps {
  setPresetAmount: (amount: number) => void;
}

const PRESETS = [
  { value: 10000, label: "10.000" },
  { value: 50000, label: "50.000" },
  { value: 100000, label: "100.000" },
  { value: 200000, label: "200.000" },
  { value: 500000, label: "500.000" },
  { value: 1000000, label: "1 triệu" },
  { value: 2000000, label: "2 triệu" },
  { value: 5000000, label: "5 triệu" },
];

export function QuickAmountButtons({ setPresetAmount }: QuickAmountButtonsProps) {
  return (
    <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
      {PRESETS.map((preset) => (
        <button
          key={preset.value}
          type="button"
          onClick={() => setPresetAmount(preset.value)}
          className="press shrink-0 rounded-full bg-secondary px-3.5 py-2 text-sm font-medium text-foreground/80 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}
