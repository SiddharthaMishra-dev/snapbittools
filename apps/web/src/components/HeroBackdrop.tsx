import { useEffect, useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";

/**
 * Decorative hero background: a faint dot grid, a slow ambient glow, and a
 * brand-tinted copy of the grid that a spring-smoothed spotlight reveals under
 * the cursor. Listens on its parent so the spotlight never blocks clicks.
 * The spotlight only runs for fine pointers that hover, without reduced motion.
 */
export function HeroBackdrop() {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 180, damping: 26, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 180, damping: 26, mass: 0.6 });
  const visible = useSpring(0, { stiffness: 120, damping: 24 });
  const mask = useMotionTemplate`radial-gradient(220px circle at ${sx}px ${sy}px, black, transparent 75%)`;

  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;

    let rect = host.getBoundingClientRect();
    const measure = () => (rect = host.getBoundingClientRect());

    const onMove = (e: PointerEvent) => {
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      // First move after entering: jump there so the light doesn't sweep in from the corner.
      if (visible.get() < 0.05) {
        sx.jump(px);
        sy.jump(py);
      }
      x.set(px);
      y.set(py);
      visible.set(1);
    };
    const onEnter = () => measure();
    const onLeave = () => visible.set(0);

    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [x, y, sx, sy, visible]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="hero-glow absolute inset-x-0 top-0 h-[85vh]" />
      <div className="theme-dot-grid absolute inset-0" />
      <motion.div
        className="absolute inset-0"
        style={{
          opacity: visible,
          maskImage: mask,
          WebkitMaskImage: mask,
          backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--brand-primary) 70%, transparent) 1.2px, transparent 1.4px)",
          backgroundSize: "28px 28px",
        }}
      />
    </div>
  );
}
