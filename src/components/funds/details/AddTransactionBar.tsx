import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateTransactionSheet } from "@/components/transactions/CreateTransactionSheet";
import type { Fund } from "@/types";

/** Sticky primary action - the thing people do most in a fund. */
export function AddTransactionBar({ fund }: { fund: Fund }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-background via-background/90 to-transparent pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
      <div className="mx-auto flex max-w-5xl px-4 md:justify-end md:px-6">
        <CreateTransactionSheet fund={fund}>
          <Button size="lg" className="pointer-events-auto w-full shadow-float md:w-auto md:px-10"><PlusIcon /> Thêm giao dịch</Button>
        </CreateTransactionSheet>
      </div>
    </div>
  );
}
