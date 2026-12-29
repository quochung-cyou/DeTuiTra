import { useMemo } from "react";
import { useApp } from "@/context/AppContext";
import { shortNames } from "@/utils/names";

/**
 * `nameOf(id)`: short, unique-within-this-group label for compact rows (transfers, legends, chips).
 * The current user is "Bạn". Pass every id that can appear next to each other so collisions are resolved together.
 */
export function useShortNames(ids: string[]) {
  const { getUserById, currentUser } = useApp();
  const key = [...new Set(ids)].sort().join(",");
  return useMemo(() => {
    const people = key ? key.split(",").map((id) => getUserById(id)).filter((u): u is NonNullable<typeof u> => !!u) : [];
    const map = shortNames(people);
    return (id: string, opts?: { plain?: boolean }) => (!opts?.plain && id === currentUser?.id ? "Bạn" : map[id] ?? getUserById(id)?.displayName ?? "Thành viên");
  }, [key, getUserById, currentUser?.id]);
}
