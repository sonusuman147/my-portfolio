import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export default function DataBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let width = 0;
    let height = 0;
    let colors: string[] = [];
    const palette = () => {
      const style = getComputedStyle(document.documentElement);
      colors = ["--accent", "--accent-2", "--accent-3"].map(key => style.getPropertyValue(key).trim());
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const count = width < 768 ? 35 : 65;
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = colors[row];
        for (let i = 0; i < count; i++) {
          const x = i / (count - 1) * width;
          const y = height * (0.3 + row * 0.22) + Math.sin(i * 0.16 + (reduced ? 0 : time * 0.00018) + row) * 48;
          ctx.globalAlpha = 0.15 + (Math.sin(i * 0.3) + 1) * 0.12;
          ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (!reduced && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const restart = () => { cancelAnimationFrame(frame); draw(performance.now()); };
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      restart();
    };
    palette(); resize();
    const observer = new MutationObserver(() => { palette(); restart(); });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-color-theme"] });
    document.addEventListener("visibilitychange", restart);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", restart); };
  }, [reduced]);
  return <div className="aurora-background" aria-hidden="true"><div className="aurora-mesh" /><canvas ref={ref} className="absolute inset-0 w-full h-full" /></div>;
}
