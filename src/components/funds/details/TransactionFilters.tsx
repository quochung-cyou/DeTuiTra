import { CalendarIcon, SearchIcon, XIcon } from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IconButton } from "@/components/app";

export type DateRange = { from: Date | undefined; to: Date | undefined } | undefined;

interface Props {
  query: string;
  onQuery: (q: string) => void;
  range: DateRange;
  onRange: (r: DateRange) => void;
}

/** Search + date-range filter shared by the transaction and personal-balance views. */
export function TransactionFilters({ query, onQuery, range, onRange }: Props) {
  const active = !!query || !!range?.from;
  return (
    <>
      <div className="mt-4 flex items-center gap-2">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm mô tả, số tiền, tên..." className="h-11 rounded-full pl-11" value={query} onChange={(e) => onQuery(e.target.value)} />
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <IconButton tone={range?.from ? "ink" : "card"} aria-label="Lọc theo ngày"><CalendarIcon /></IconButton>
          </PopoverTrigger>
          <PopoverContent className="w-auto rounded-3xl p-0" align="end">
            <Calendar mode="range" selected={range} onSelect={(v) => onRange(v ? { from: v.from, to: v.to } : undefined)} initialFocus locale={vi} className="pointer-events-auto p-3" />
          </PopoverContent>
        </Popover>
      </div>
      {active && (
        <button onClick={() => { onQuery(""); onRange(undefined); }} className="press mt-3 inline-flex items-center gap-1.5 rounded-full bg-card px-3.5 py-1.5 text-[13px] font-medium shadow-soft">
          {range?.from && <span className="num">{format(range.from, "dd/MM")}{range.to ? ` – ${format(range.to, "dd/MM")}` : ""}</span>}
          {query && <span>“{query}”</span>}
          <XIcon className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      )}
    </>
  );
}
