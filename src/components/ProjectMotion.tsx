import { useRef, type ReactNode, type PointerEvent } from "react";
import { usePointerFine } from "../hooks/usePointerFine";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export default function ProjectMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const fine = usePointerFine();
  const reduced = usePrefersReducedMotion();

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!fine || reduced || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    ref.current.style.setProperty("--tilt-x", `${(0.5 - y) * 5}deg`);
    ref.current.style.setProperty("--tilt-y", `${(x - 0.5) * 5}deg`);
    ref.current.style.setProperty("--spot-x", `${x * 100}%`);
    ref.current.style.setProperty("--spot-y", `${y * 100}%`);
  };

  const leave = () => {
    ref.current?.style.setProperty("--tilt-x", "0deg");
    ref.current?.style.setProperty("--tilt-y", "0deg");
  };

  return <div ref={ref} className="project-motion h-full" onPointerMove={move} onPointerLeave={leave}>
    <div className="project-spotlight pointer-events-none absolute inset-0 rounded-2xl" aria-hidden="true" />
    {children}
  </div>;
}
