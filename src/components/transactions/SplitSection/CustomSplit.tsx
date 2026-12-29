import { useEffect, useRef, useState } from "react";
import { cn, formatNumberWithSeparators } from "@/lib/utils";
import { useRates } from "@/hooks/useRates";
import { resolveCustom, splitsFromEntries } from "@/utils/splitExplain";
import { commonCurrencies, type Currency } from "../AmountInput/CurrencySelector";
import { CustomOptions, type KnownTotal } from "./CustomOptions";
import { CustomResult } from "./CustomResult";
import { AmountPad } from "./AmountPad";
import { CustomRow, type Role } from "./CustomRow";
import type { SplitSectionProps } from "./types";

const VND = commonCurrencies[0];
const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (n: number) => formatNumberWithSeparators(r2(n));
const byCode = (code: string): Currency => commonCurrencies.find((c) => c.code === code) ?? VND;
/** quick buttons per currency size: "add" chips and "set to" chips */
const padFor = (code: string, rate: number | null): { steps: number[]; sets: number[] } =>
  code === "VND" ? { steps: [10000, 20000, 50000, 100000, 200000, 500000, 1000000, 2000000], sets: [50000, 100000, 200000, 500000, 1000000] }
    : rate && rate < 1000 ? { steps: [100, 500, 1000, 2000, 5000, 10000, 50000, 100000], sets: [1000, 5000, 10000, 50000, 100000] }
      : { steps: [1, 2, 5, 10, 20, 50, 100, 200, 500], sets: [5, 10, 20, 50, 100] };

/**
 * Custom split. Every person (you too) has a role, a currency of their own and an amount, built with chips or typed.
 * Your line balances itself by default; switch that off to set it by hand, the check card then shows any gap.
 * With a known bill total, people without an amount share the remainder. Everything is computed in VND (each row's
 * amount × that currency's rate); the form gets the VND splits plus the bill in the single currency used, or in VND.
 * `typed` (signed, in the row's currency) is the source of truth while editing; splits written by something else
 * (AI, the even mode) are read back into it.
 */
export function CustomSplit({ memberUsers, splits, currentUserId, currency, replaceSplits, setAmount, onCurrencyChange, onNote }: SplitSectionProps) {
  const me = currentUserId;
  const others = memberUsers.filter((m) => m.id !== me).map((m) => m.id);
  const ids = me ? [me, ...others] : others;

  const [defaultCur, setDefaultCur] = useState<Currency>(currency ?? VND);
  const [curOf, setCurOf] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<Record<string, number>>({});
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [meAuto, setMeAuto] = useState(true);
  const [known, setKnown] = useState<KnownTotal>({ on: false, text: "", meIn: true });
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);
  const [active, setActive] = useState<string | undefined>(others[0]);
  const lastPushed = useRef<string | null>(null);

  const codeOf = (id: string) => curOf[id] ?? defaultCur.code;
  const rateOf = useRates([defaultCur.code, ...Object.values(curOf)]);
  const vndOf = (id: string, t = typed) => Math.round((t[id] ?? 0) * (rateOf(codeOf(id)).value ?? 0));
  const defRate = rateOf(defaultCur.code).value;

  type State = { typed: Record<string, number>; known: KnownTotal; meAuto: boolean; curOf: Record<string, string>; defaultCur: Currency };
  const now = (): State => ({ typed, known, meAuto, curOf, defaultCur });

  /** write the result into the form */
  const push = (s: State) => {
    if (!me) return;
    const rate = (id: string) => rateOf(s.curOf[id] ?? s.defaultCur.code).value;
    const vnd = (id: string) => Math.round((s.typed[id] ?? 0) * (rate(id) ?? 0));
    const dRate = rateOf(s.defaultCur.code).value;
    const totalVnd = s.known.on && dRate ? Math.round((parseFloat(s.known.text) || 0) * dRate) : null;
    const res = resolveCustom({ typed: Object.fromEntries(others.map((id) => [id, vnd(id)])), others, roles, total: totalVnd, meIn: s.known.meIn, step: 1 });
    const entries: Record<string, number> = { ...res.amounts, ...(s.meAuto ? {} : { [me]: vnd(me) }) };
    const { splits: sp, total } = splitsFromEntries(entries, ids, me, s.meAuto);
    const billVnd = totalVnd !== null ? Math.max(totalVnd, total) : total;

    const used = new Set(ids.filter((id) => (id === me ? !s.meAuto && (s.typed[id] ?? 0) !== 0 : (entries[id] ?? 0) !== 0)).map((id) => s.curOf[id] ?? s.defaultCur.code));
    if (totalVnd !== null) used.add(s.defaultCur.code);
    const single = used.size === 1 ? [...used][0] : used.size === 0 ? s.defaultCur.code : null;
    const singleRate = single && single !== "VND" ? rateOf(single).value : null;
    const asForeign = single !== null && single !== "VND" && singleRate;

    lastPushed.current = JSON.stringify(sp);
    replaceSplits(sp);
    setAmount(billVnd > 0 ? String(asForeign ? r2(billVnd / singleRate) : billVnd) : "");
    onCurrencyChange(asForeign ? byCode(single) : VND, billVnd > 0 ? billVnd : null);
    const foreignParts = ids.filter((id) => (s.typed[id] ?? 0) !== 0 && (s.curOf[id] ?? s.defaultCur.code) !== "VND" && (id !== me || !s.meAuto))
      .map((id) => `${num(Math.abs(s.typed[id]))} ${s.curOf[id] ?? s.defaultCur.code}`);
    onNote(single === null && foreignParts.length ? `(gồm ${foreignParts.join(" + ")})` : "");
  };

  // read back splits written by something else (even mode, AI): VND in, the default currency out
  useEffect(() => {
    if (!me || !defRate) return;
    const sig = JSON.stringify(splits);
    if (sig === lastPushed.current) return;
    lastPushed.current = sig;
    setCurOf({}); setMeAuto(true);
    setTyped(Object.fromEntries(others.map((id) => [id, r2((splits.find((s) => s.userId === id)?.amount ?? 0) / defRate)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splits, defRate]);

  // a currency or a rate changed: the same numbers, converted again
  const rateSig = [defaultCur.code, ...Object.values(curOf)].map((c) => `${c}:${rateOf(c).value}`).join("|");
  useEffect(() => {
    if (Object.values(typed).some((v) => v !== 0) || known.on) push(now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rateSig]);

  if (!me) return null;
  const set = (patch: Partial<State>) => { const next = { ...now(), ...patch }; if (patch.typed) setTyped(patch.typed); if (patch.known) setKnown(patch.known); if (patch.meAuto !== undefined) setMeAuto(patch.meAuto); if (patch.curOf) setCurOf(patch.curOf); if (patch.defaultCur) setDefaultCur(patch.defaultCur); push(next); };
  const roleOf = (id: string): Role => ((typed[id] ?? 0) < 0 ? "debt" : (typed[id] ?? 0) > 0 ? "credit" : roles[id] ?? "debt");
  const commit = (id: string, magnitude: number, role: Role) => set({ typed: { ...typed, [id]: (role === "debt" ? -1 : 1) * Math.max(0, magnitude) } });

  const totalVndKnown = known.on && defRate ? Math.round((parseFloat(known.text) || 0) * defRate) : null;
  const res = resolveCustom({ typed: Object.fromEntries(others.map((id) => [id, vndOf(id)])), others, roles, total: totalVndKnown, meIn: known.meIn, step: 1 });
  const toDefault = (vnd: number) => (defRate ? vnd / defRate : 0);
  const mySplit = splits.find((s) => s.userId === me)?.amount ?? 0;
  const gap = Math.round(splits.reduce((a, s) => a + s.amount, 0));
  const foreignCodes = [...new Set([defaultCur.code, ...ids.map(codeOf)])].filter((c) => c !== "VND");
  const waiting = ids.some((id) => (typed[id] ?? 0) !== 0 && rateOf(codeOf(id)).value === null) || (known.on && !defRate);
  const notes = Object.fromEntries(ids.filter((id) => (typed[id] ?? 0) !== 0 && codeOf(id) !== "VND" && (id !== me || !meAuto)).map((id) => [id, `${num(Math.abs(typed[id]))} ${codeOf(id)}`]));
  const member = (id: string) => memberUsers.find((m) => m.id === id)!;
  // the quick buttons act on the selected person (never on your own line while it balances itself)
  const activeId = active && ids.includes(active) ? active : others[0];
  const padTarget = activeId && !(activeId === me && meAuto) ? activeId : others[0];

  const row = (id: string) => {
    const isMe = id === me;
    const code = codeOf(id);
    const mag = Math.abs(typed[id] ?? 0);
    const rate = rateOf(code).value;
    const auto = known.on && res.pool.includes(id) && res.poolShare > 0 ? num(res.poolShare / (rate ?? 1)) : undefined;
    const text = code === "VND" ? (mag > 0 ? formatNumberWithSeparators(mag) : "") : draft?.id === id ? draft.text : mag > 0 ? String(mag) : "";
    const converted = code !== "VND" && mag > 0 && rate ? `≈ ${formatNumberWithSeparators(Math.round(mag * rate))} ₫ (1 ${code} = ${num(rate)} ₫)` : undefined;
    return (
      <CustomRow
        key={id} member={member(id)} role={roleOf(id)} magnitude={mag} text={text} auto={auto} selected={activeId === id} converted={converted}
        currency={byCode(code)} disabled={rate === null}
        self={isMe ? { auto: meAuto, onAuto: (on) => set({ meAuto: on }), valueText: mySplit === 0 ? "0 ₫" : `${mySplit > 0 ? "+" : "−"}${formatNumberWithSeparators(Math.abs(mySplit))} ₫`, tone: mySplit > 0 ? "plus" : mySplit < 0 ? "minus" : "zero" } : undefined}
        onCurrency={(c) => set({ curOf: { ...curOf, [id]: c.code } })}
        onSelect={() => setActive(id)}
        onBlur={() => setDraft(null)}
        onRole={(r) => { setRoles((p) => ({ ...p, [id]: r })); setActive(id); if (mag > 0) commit(id, mag, r); }}
        onText={(t) => {
          const clean = code === "VND" ? t.replace(/\D/g, "") : t.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
          setDraft({ id, text: clean });
          commit(id, parseFloat(clean) || 0, roleOf(id));
        }}
      />
    );
  };

  return (
    <div className="space-y-3">
      <CustomOptions
        defaultCurrency={defaultCur} onDefaultCurrency={(c) => set({ defaultCur: c })}
        rates={foreignCodes.map((c) => ({ currency: byCode(c), rate: rateOf(c) }))}
        known={known} onKnown={(k) => set({ known: k })} steps={padFor(defaultCur.code, defRate).steps}
        rest={toDefault(res.rest)} poolSize={res.pool.length + (known.meIn ? 1 : 0)} poolShare={toDefault(res.poolShare)}
      />

      <ul className="space-y-1.5">{ids.map(row)}</ul>

      {gap !== 0 && !meAuto && (
        <div role="alert" className="space-y-2 rounded-2xl bg-tint-yellow p-3 text-[13px] leading-snug">
          <p>Chưa khớp: {gap > 0 ? "số được trả đang lớn hơn số nợ" : "số nợ đang lớn hơn số được trả"} <b>{formatNumberWithSeparators(Math.abs(gap))} ₫</b>. Chỉnh lại số tiền, hoặc để dòng của bạn tự cân bằng.</p>
          <button type="button" className="press rounded-full bg-card px-3 py-1.5 text-xs font-semibold" onClick={() => set({ meAuto: true })}>Dồn phần lệch vào dòng của tôi</button>
        </div>
      )}
      {waiting && <p className={cn("text-center text-xs text-muted-foreground")}>Đang chờ tỷ giá...</p>}

      <CustomResult members={memberUsers} splits={splits} meId={me} notes={notes} />

      {padTarget && (
        <AmountPad
          name={member(padTarget).displayName} code={codeOf(padTarget)} value={Math.abs(typed[padTarget] ?? 0)} tone={roleOf(padTarget)}
          {...padFor(codeOf(padTarget), rateOf(codeOf(padTarget)).value)} zeros={codeOf(padTarget) === "VND"} disabled={rateOf(codeOf(padTarget)).value === null}
          onChange={(n) => { setDraft(null); commit(padTarget, n, roleOf(padTarget)); }}
        />
      )}
    </div>
  );
}
