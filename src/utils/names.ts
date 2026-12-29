export interface Person {
  id: string;
  displayName: string;
  email?: string;
}

const words = (name: string) => name.trim().split(/\s+/).filter(Boolean);

/**
 * Short, unambiguous labels for a group of people (a fund, a list of payers...).
 * Vietnamese convention: people are called by their given name, the LAST word ("Nguyễn Văn Hùng" -> "Hùng").
 * Whenever two people would get the same label it grows by one word on the left ("Văn Hùng"), up to the
 * full name; if even the full names are identical the e-mail prefix is appended so they can still be told apart.
 */
export function shortNames(people: Person[]): Record<string, string> {
  const out: Record<string, string> = {};
  let rest = people.map((p) => ({ ...p, w: words(p.displayName) }));
  const maxWords = Math.max(1, ...rest.map((p) => p.w.length));

  for (let k = 1; rest.length > 0 && k <= maxWords; k++) {
    const label = (p: (typeof rest)[number]) => (p.w.length ? p.w.slice(-Math.min(k, p.w.length)).join(" ") : "Thành viên");
    const groups = new Map<string, typeof rest>();
    for (const p of rest) {
      const key = label(p).toLowerCase();
      groups.set(key, [...(groups.get(key) ?? []), p]);
    }
    const next: typeof rest = [];
    for (const group of groups.values()) {
      if (group.length === 1) out[group[0].id] = label(group[0]);
      else if (k < maxWords) next.push(...group);
      else group.forEach((p, i) => { out[p.id] = `${label(p)} (${p.email?.split("@")[0] || i + 1})`; });
    }
    rest = next;
  }
  return out;
}
