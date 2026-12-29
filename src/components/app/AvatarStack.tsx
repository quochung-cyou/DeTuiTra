import { useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

/** Overlapping avatars with a "+N" overflow chip. Resolves users from the app context. */
export function AvatarStack({ ids, max = 4, size = 28, className }: { ids: string[]; max?: number; size?: number; className?: string }) {
  const { getUserById } = useApp();
  const shown = useMemo(() => ids.slice(0, max), [ids, max]);
  const px = { width: size, height: size };
  return (
    <div className={cn("flex items-center -space-x-1.5", className)}>
      {shown.map((id) => {
        const u = getUserById(id);
        return (
          <Avatar key={id} style={px} className="ring-2 ring-card">
            <AvatarImage src={u?.photoURL} alt={u?.displayName} />
            <AvatarFallback className="bg-secondary text-[11px] font-semibold text-foreground/70">{(u?.displayName || "?").charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        );
      })}
      {ids.length > max && (
        <div style={px} className="grid place-items-center rounded-full bg-secondary text-[11px] font-semibold text-foreground/70 ring-2 ring-card">
          +{ids.length - max}
        </div>
      )}
    </div>
  );
}
