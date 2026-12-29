interface QuickZerosButtonsProps {
  addZeros: (count: number) => void;
}

const ZERO_OPTIONS = [
  { count: 3, label: "+ 000" },
  { count: 4, label: "+ 0000" },
  { count: 5, label: "+ 00000" },
];

export function QuickZerosButtons({ addZeros }: QuickZerosButtonsProps) {
  return (
    <div className="mt-2 flex gap-2">
      {ZERO_OPTIONS.map((option) => (
        <button
          key={option.count}
          type="button"
          onClick={() => addZeros(option.count)}
          className="press flex-1 rounded-full border border-border py-1.5 text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
