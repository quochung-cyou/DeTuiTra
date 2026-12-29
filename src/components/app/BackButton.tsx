import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { IconButton } from "./IconButton";

/** Circular back button. `to` is a path, or a history delta (default: one step back). */
export function BackButton({ to = -1, className }: { to?: string | number; className?: string }) {
  const navigate = useNavigate();
  return (
    <IconButton aria-label="Quay lại" className={className} onClick={() => (typeof to === "number" ? navigate(to) : navigate(to))}>
      <ArrowLeft />
    </IconButton>
  );
}
