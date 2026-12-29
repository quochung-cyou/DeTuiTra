import { UserPlus } from "lucide-react";
import { AvatarStack } from "@/components/app";
import { ManageMembersSheet } from "@/components/funds/ManageMembersSheet";
import type { Fund } from "@/types";

/** Members live on the fund page itself (not in a menu): avatars + a one-tap path to invite by email. */
export function MembersRow({ fund }: { fund: Fund }) {
  return (
    <ManageMembersSheet fund={fund}>
      <button className="press flex w-full items-center gap-3 rounded-2xl bg-card p-3.5 text-left shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring/40">
        <AvatarStack ids={fund.members || []} max={5} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{fund.members.length} thành viên</span>
          <span className="block text-xs text-muted-foreground">Xem và mời bằng email</span>
        </span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary"><UserPlus className="h-4 w-4" /></span>
      </button>
    </ManageMembersSheet>
  );
}
