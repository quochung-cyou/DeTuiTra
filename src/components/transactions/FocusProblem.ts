export type ProblemField = "description" | "amount" | "splits";

/** Scroll the first field that failed validation into the middle of the form, flash it and focus its input. */
export function focusProblem(field: ProblemField) {
  const el = document.querySelector<HTMLElement>(`[data-field="${field}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove("field-flash");
  void el.offsetWidth; // restart the animation when it is triggered twice in a row
  el.classList.add("field-flash");
  window.setTimeout(() => el.classList.remove("field-flash"), 2000);
  const input = el.querySelector<HTMLInputElement>("input:not([type=checkbox]):not([disabled])");
  if (field !== "splits") window.setTimeout(() => input?.focus({ preventScroll: true }), 350);
}

/** Which field to show first, from the validator's messages: the order follows the form on screen. */
export function firstProblem(errors: { field: string }[]): ProblemField | null {
  for (const f of ["amount", "description", "splits"] as ProblemField[]) if (errors.some((e) => e.field === f)) return f;
  return null;
}
