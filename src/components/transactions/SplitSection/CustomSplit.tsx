import { useEffect, useRef, useState } from "react";
import { cn, formatNumberWithSeparators } from "@/lib/utils";
import { resolveCustom, splitsFromEntries } from "@/utils/splitExplain";
import { commonCurrencies } from "../AmountInput/CurrencySelector";
import { CustomResult } from "./CustomResult";
import { CustomRow, type Role } from "./CustomRow";
import { CustomTotalCard, type KnownTotal } from "./CustomTotalCard";
import type { SplitSectionProps } from "./types";

const VND = commonCurrencies[0];
const r2 = (n: number) => Math.round(n * 100) / 100;
const fx = (n: number) => formatNumberWithSeparators(r2(n));

/**
 * Custom split, any currency. Per other person: a role (Nợ tiền by default), an amount built with chips or typed
 * (cents allowed for foreign currencies). With a known bill total, people without an amount share what is left.
 * Your own line is computed so everything adds to 0. The form receives exactly what the even split gives it:
 * the foreign total, the VND total and VND splits. `typed` (signed, in the chosen currency) is the source of truth
 * while editing; splits written by anything else (AI, the even mode) are read back into it.
 */
export function CustomSplit({ memberUsers, splits, currentUserId, currency, replaceSplits, setAmount, onCurrencyChange, rate }: SplitSectionProps) {
  const cur = currency ?? VND;
  const isVnd = cur.code === "VND";
  const step = isVnd ? 1 : 0.01;
  const others = memberUsers.filter((m) => m.id !== currentUserId).map((m) => m.id);

  const [typed, setTyped] = useState<Record<string, number>>({});
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [known, setKnown] = useState<KnownTotal>({ on: false, text: "", meIn: true });
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  const [active, setActive] = useState<string | undefined>(others[0]);
  const lastPushed = useRef<string | null>(null);

  const resolve = (t: Record<string, number>, k: KnownTotal) =>
    resolveCustom({ typed: t, others, roles, total: k.on ? parseFloat(k.text) || 0 : null, meIn: k.meIn, step });

  /** write the result into the form: VND splits, the foreign total as `amount`, and its VND value */
  const push = (t: Record<string, number>, k: KnownTotal) => {
    if (!currentUserId || !rate.value) return;
    const res = resolve(t, k);
    const vnd = Object.fromEntries(others.map((id) => [id, Math.round(res.amounts[id] * rate.value!)]));
    const { splits: sp, total } = splitsFromEntries(vnd, [currentUserId, ...others], currentUserId);
    // money that moves, in the chosen currency: everything positive, my own balancing line included
    const moving = others.reduce((a, id) => a + Math.max(0, res.amounts[id]), 0) + Math.max(0, -others.reduce((a, id) => a + res.amounts[id], 0));
    const billFx = k.on ? Math.max(parseFloat(k.text) || 0, moving) : sp.reduce((a, s) => a + Math.max(0, s.amount), 0) / rate.value;
    lastPushed.current = JSON.stringify(sp);
    replaceSplits(sp);
    setAmount(billFx > 0 ? String(r2(billFx)) : "");
    onCurrencyChange(cur, billFx > 0 ? (k.on ? Math.round(billFx * rate.value) : total) : null);
  };

  // read back splits written by something else (even mode, AI): they are VND, `typed` is in the chosen currency
  useEffect(() => {
    if (!rate.value || !currentUserId) return;
    const sig = JSON.stringify(splits);
    if (sig === lastPushed.current) return;
    lastPushed.current = sig;
    setTyped(Object.fromEntries(others.map((id) => [id, r2((splits.find((s) => s.userId === id)?.amount ?? 0) / rate.value!)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splits, rate.value]);

  // another currency or a new rate: the same numbers, converted again
  useEffect(() => {
    if (rate.value && (known.on || Object.values(typed).some((v) => v !== 0))) push(typed, known);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rate.value, cur.code]);

  if (!currentUserId) return null;
  const res = resolve(typed, known);
  const roleOf = (id: string): Role => ((typed[id] ?? 0) < 0 ? "debt" : (typed[id] ?? 0) > 0 ? "credit" : roles[id] ?? "debt");
  const commit = (id: string, magnitude: number, role: Role) => {
    const next = { ...typed, [id]: (role === "debt" ? -1 : 1) * Math.max(0, magnitude) };
    setTyped(next);
    push(next, known);
  };
  const changeKnown = (k: KnownTotal) => { setKnown(k); push(typed, k); };

  const meVnd = splits.find((s) => s.userId === currentUserId)?.amount ?? 0;
  const sum = rate.value ? splits.reduce((a, s) => a + Math.max(0, s.amount), 0) / rate.value : 0;
  const big = !isVnd && !!rate.value && rate.value < 1000; // JPY, KRW, THB…
  const steps = isVnd ? [10000, 50000, 100000, 200000, 500000, 1000000] : big ? [100, 500, 1000, 5000, 10000, 50000] : [1, 5, 10, 50, 100, 500];
  const waiting = !rate.value;

  return (
    <div className="space-y-3">
      <CustomTotalCard
        currency={cur} rate={rate} onCurrency={(c) => onCurrencyChange(c, null)} sum={sum} known={known} onKnown={changeKnown}
        steps={steps} zeros={isVnd} rest={res.rest} poolSize={res.pool.length + (known.meIn ? 1 : 0)} poolShare={res.poolShare}
      />

      <ul className="space-y-1.5">
        {memberUsers.filter((m) => m.id !== currentUserId).map((m) => {
          const role = roleOf(m.id);
          const mag = Math.abs(typed[m.id] ?? 0);
          const auto = known.on && res.pool.includes(m.id) && res.poolShare > 0 ? fx(res.poolShare) : undefined;
          const text = isVnd ? (mag > 0 ? formatNumberWithSeparators(mag) : "") : draft?.id === m.id ? draft.text : mag > 0 ? String(mag) : "";
          return (
            <CustomRow
              key={m.id} member={m} role={role} magnitude={mag} text={text} auto={auto} open={active === m.id} disabled={waiting} steps={steps} zeros={isVnd}
              onFocus={() => setActive(m.id)}
              onBlur={() => setDraft(null)}
              onRole={(r) => { setRoles((p) => ({ ...p, [m.id]: r })); setActive(m.id); if (mag > 0) commit(m.id, mag, r); }}
              onText={(t) => {
                const clean = isVnd ? t.replace(/\D/g, "") : t.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
                setDraft({ id: m.id, text: clean });
                commit(m.id, parseFloat(clean) || 0, role);
              }}
              onMagnitude={(n) => { setDraft(null); commit(m.id, n, role); }}
            />
          );
        })}
      </ul>

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-3 py-2.5 text-sm">
        <span className="min-w-0 text-muted-foreground">Bạn (tự tính cho khớp)</span>
        <span className={cn("shrink-0 whitespace-nowrap font-bold num", meVnd > 0 ? "text-success" : meVnd < 0 ? "text-destructive" : "text-muted-foreground")}>
          {meVnd === 0 ? "0 ₫" : `${meVnd > 0 ? "+" : "−"}${formatNumberWithSeparators(Math.round(Math.abs(meVnd)))} ₫`}
        </span>
      </div>

      <CustomResult members={memberUsers} splits={splits} meId={currentUserId} foreign={!isVnd && rate.value ? { code: cur.code, rate: rate.value } : undefined} />
    </div>
  );
}
