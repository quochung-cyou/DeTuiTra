import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BackButton, FundIcon, IconButton } from "@/components/app";
import { DeleteFundDialog } from "@/components/funds/DeleteFundDialog";
import { EditFundSheet } from "@/components/funds/EditFundSheet";
import type { Fund } from "@/types";

const menuItem = "gap-2.5 rounded-xl py-2.5";

/** Back button, fund identity, and the fund-level menu (edit / delete). */
export function FundHeader({ fund }: { fund: Fund }) {
  return (
    <div className="mb-5 flex items-center gap-3 md:mb-8">
      <BackButton to="/dashboard" />
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2.5 md:justify-start">
        <FundIcon id={fund.id} icon={fund.icon} className="h-9 w-9 rounded-xl text-lg" />
        <h1 className="truncate text-lg font-semibold md:text-2xl">{fund.name}</h1>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton aria-label="Tuỳ chọn quỹ"><MoreHorizontal /></IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 rounded-2xl p-1.5">
          <EditFundSheet fund={fund}>
            <DropdownMenuItem className={menuItem} onSelect={(e) => e.preventDefault()}><Pencil className="h-4 w-4" /> Chỉnh sửa quỹ</DropdownMenuItem>
          </EditFundSheet>
          <DropdownMenuSeparator />
          <DeleteFundDialog fund={fund}>
            <DropdownMenuItem className={`${menuItem} text-destructive focus:text-destructive`} onSelect={(e) => e.preventDefault()}><Trash2 className="h-4 w-4" /> Xoá quỹ</DropdownMenuItem>
          </DeleteFundDialog>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
