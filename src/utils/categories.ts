export interface Category {
  id: string;
  label: string;
  emoji: string;
  /** gradient used by charts */
  color: [string, string];
  /** lowercase, accent-free keywords used to guess the category from a description */
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  { id: "food", label: "Ăn uống", emoji: "🍜", color: ["#FBBF24", "#F59E0B"], keywords: ["an ", "com", "pho", "bun", "bia", "nhau", "cafe", "ca phe", "tra sua", "tra ", "nuoc", "lau", "nuong", "pizza", "banh", "quan", "nha hang", "do an", "bbq", "buffet", "sinh to"] },
  { id: "transport", label: "Di chuyển", emoji: "🚕", color: ["#38BDF8", "#2563EB"], keywords: ["grab", "taxi", "xang", "xe ", "gui xe", "ve xe", "tau", "may bay", "bus", "be ", "gojek", "cao toc", "phi duong"] },
  { id: "home", label: "Nhà ở", emoji: "🏠", color: ["#C4B5FD", "#8B5CF6"], keywords: ["tien nha", "thue nha", "phong", "dien", "nuoc sinh hoat", "wifi", "internet", "gas", "ve sinh", "chung cu", "nha tro"] },
  { id: "shopping", label: "Mua sắm", emoji: "🛍️", color: ["#FB7185", "#F0541E"], keywords: ["mua", "shopee", "lazada", "tiki", "quan ao", "giay", "sieu thi", "coop", "winmart", "bach hoa", "do dung", "do nhau"] },
  { id: "fun", label: "Giải trí", emoji: "🎬", color: ["#F472B6", "#DB2777"], keywords: ["phim", "cinema", "game", "karaoke", "nhac", "concert", "netflix", "spotify", "bowling", "bida"] },
  { id: "travel", label: "Du lịch", emoji: "✈️", color: ["#34D399", "#10A36B"], keywords: ["du lich", "khach san", "hotel", "resort", "homestay", "tour", "vung tau", "da lat", "da nang", "phu quoc", "nha trang", "sapa"] },
  { id: "bills", label: "Hóa đơn", emoji: "🧾", color: ["#94A3B8", "#475569"], keywords: ["hoa don", "bao hiem", "hoc phi", "thue", "dien thoai", "sim ", "4g", "phi "] },
  { id: "other", label: "Khác", emoji: "✨", color: ["#A1A1AA", "#71717A"], keywords: [] },
];

export const OTHER: Category = CATEGORIES[CATEGORIES.length - 1];
export const categoryById = (id?: string): Category | undefined => CATEGORIES.find((c) => c.id === id);

const fold = (s: string) => ` ${s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d")} `;

/** Best-effort category from a free-text description; undefined when nothing matches. */
export function guessCategory(description: string): string | undefined {
  const text = fold(description);
  let best: { id: string; score: number } | undefined;
  for (const c of CATEGORIES) {
    const score = c.keywords.reduce((n, k) => (text.includes(k.startsWith(" ") || k.endsWith(" ") ? k : ` ${k}`) ? n + k.length : n), 0);
    if (score > 0 && (!best || score > best.score)) best = { id: c.id, score };
  }
  return best?.id;
}
