import { memo, useMemo, useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, Check, ChevronDown, Copy, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useApp } from "@/context/AppContext";
import { Transaction } from "@/types";
import { categoryById } from "@/utils/categories";
import { useShortNames } from "@/hooks/useShortNames";
import { cn } from "@/lib/utils";
import { feedback } from "@/utils/feedback";

const vnd = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const money = (n: number) => vnd.format(n);

interface TransactionRowProps {
  transaction: Transaction;
}

function TransactionRowImpl({ transaction }: TransactionRowProps) {
  const { getUserById, deleteTransaction, currentUser } = useApp();
  const payer = getUserById(transaction.paidBy);
  const nameOf = useShortNames([transaction.paidBy, ...transaction.splits.map((s) => s.userId)]);
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  // Non-zero split sum means the stored data is inconsistent: surface it, never hide it.
  const splitSumError = useMemo(() => {
    const sum = transaction.splits.reduce((acc, s) => acc + s.amount, 0);
    return Math.abs(sum) < 0.01 ? null : sum;
  }, [transaction.splits]);

  // What this transaction means for *me*: + I'm owed, - I owe.
  const myShare = useMemo(() => transaction.splits.find((s) => s.userId === currentUser?.id)?.amount ?? 0, [transaction.splits, currentUser?.id]);

  if (!payer) return null;
  const foreign = transaction.currencyCode && transaction.originalAmount && transaction.currencyCode !== "VND";

  const copyId = () => {
    navigator.clipboard.writeText(transaction.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mb-2 rounded-2xl bg-card shadow-soft [content-visibility:auto] [contain-intrinsic-size:auto_72px]">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen((o) => !o))}
        className="press flex cursor-pointer items-center gap-3 rounded-2xl p-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <Avatar className="h-11 w-11 shrink-0">
          <AvatarImage src={payer.photoURL} alt={payer.displayName} />
          <AvatarFallback className="bg-tint-blue font-semibold">{payer.displayName.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <p className={cn("text-[15px] font-medium leading-snug", open ? "break-words" : "truncate")}>{categoryById(transaction.category)?.emoji && <span aria-hidden className="mr-1.5">{categoryById(transaction.category)?.emoji}</span>}{transaction.description}</p>
          <p className="truncate text-[13px] text-muted-foreground">
            {nameOf(payer.id)} đã trả · {format(transaction.createdAt, "HH:mm")}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[15px] font-semibold num">{money(transaction.amount)}</p>
          {foreign && <p className="text-xs text-muted-foreground num">{transaction.originalAmount} {transaction.currencyCode}</p>}
          {myShare !== 0 ? (
            <p className={cn("text-xs font-medium num", myShare > 0 ? "text-success" : "text-destructive")}>
              {myShare > 0 ? "+" : "−"}{money(Math.abs(myShare))}
            </p>
          ) : (
            !foreign && <p className="text-xs text-muted-foreground">Không liên quan</p>
          )}
        </div>

        <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform duration-200", open && "rotate-180")} />
      </div>

      {splitSumError !== null && (
        <div className="mx-3.5 mb-3 flex items-center gap-2 rounded-xl bg-tint-yellow/40 px-3 py-2 text-xs text-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Tổng chia không bằng 0 ({money(splitSumError)})</span>
        </div>
      )}

      {open && (
        <div className="animate-in fade-in-0 slide-in-from-top-1 duration-150 px-3.5 pb-3.5">
          <div className="space-y-1 rounded-2xl bg-secondary p-2">
            {transaction.splits.map((split, i) => {
              const u = getUserById(split.userId);
              if (!u) return null;
              return (
                <div key={`${u.id}-${i}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={u.photoURL} alt={u.displayName} />
                    <AvatarFallback className="bg-card text-xs font-semibold">{u.displayName.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 break-words text-sm leading-snug">
                    {u.id === currentUser?.id ? "Bạn" : u.displayName}
                    {u.id === payer.id && <span className="ml-1.5 rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground">Người trả</span>}
                  </span>
                  <span className={cn("text-sm font-semibold num", split.amount > 0 ? "text-success" : split.amount < 0 ? "text-destructive" : "text-muted-foreground")}>
                    {split.amount > 0 ? "+" : split.amount < 0 ? "−" : ""}{money(Math.abs(split.amount))}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button onClick={copyId} className="press flex min-w-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs text-muted-foreground">
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="truncate font-mono">{copied ? "Đã sao chép" : transaction.id}</span>
            </button>
            <Button size="sm" variant="soft" className="text-destructive" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Xoá
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá giao dịch?</AlertDialogTitle>
            <AlertDialogDescription>
              "{transaction.description}" sẽ bị xoá và số dư của mọi người được tính lại. Không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => { if (await deleteTransaction(transaction.id)) feedback.undo(); setConfirmDelete(false); }}
            >
              Xoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export const TransactionRow = memo(TransactionRowImpl);
