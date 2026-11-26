import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { HERO_ICON_COLORS } from "@/components/HeroCategoryIcon";

/**
 * Line-icon morph: every icon is a list of stroke sub-paths on a 24×24 grid.
 * At each transition the sub-paths are resampled into equal point counts,
 * aligned to minimise travel, and interpolated frame by frame.
 */
type MorphIcon = { label: string; paths: string[] };

const ICONS: MorphIcon[] = [
  {
    label: "Compress images",
    paths: [
      "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4v-10a4 4 0 0 1 4 -4z",
      "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5",
      "M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3",
      "M15 6.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0 -3",
    ],
  },
  {
    label: "Merge PDFs",
    paths: [
      "M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z",
      "M9 13h6",
      "M9 17h4",
      "M14 3v4a1 1 0 0 0 1 1h4",
    ],
  },
  {
    label: "Format JSON",
    paths: [
      "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12a3 3 0 0 1 3 -3z",
      "M10 8a1.5 1.5 0 0 0 -1.5 1.5v1a1.5 1.5 0 0 1 -1.5 1.5a1.5 1.5 0 0 1 1.5 1.5v1a1.5 1.5 0 0 0 1.5 1.5",
      "M14 8a1.5 1.5 0 0 1 1.5 1.5v1a1.5 1.5 0 0 0 1.5 1.5a1.5 1.5 0 0 0 -1.5 1.5v1a1.5 1.5 0 0 1 -1.5 1.5",
      "M11.5 12h1",
    ],
  },
  {
    label: "Convert spreadsheets",
    paths: [
      "M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2z",
      "M4 10h16",
      "M4 15h16",
      "M10 4v16",
    ],
  },
  {
    label: "Stay private",
    paths: [
      "M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z",
      "M8 11v-4a4 4 0 1 1 8 0v4",
      "M12 15v2",
    ],
  },
];

const SLOTS = Math.max(...ICONS.map((i) => i.paths.length));
const SAMPLES = 72;
const HOLD_MS = 2200;
const MORPH_MS = 1100;
const SQUIRCLE_PATH = "M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0Z";

type Pt = [number, number];

/** Matches the hero's relaxed ease (cubic-bezier(0.45, 0, 0.15, 1)). */
function relaxedEase(t: number) {
  const x1 = 0.45, y1 = 0, x2 = 0.15, y2 = 1;
  const bez = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let lo = 0, hi = 1, s = t;
  for (let i = 0; i < 24; i++) {
    s = (lo + hi) / 2;
    if (bez(x1, x2, s) < t) lo = s;
    else hi = s;
  }
  return bez(y1, y2, s);
}

function sample(el: SVGPathElement, closed: boolean): Pt[] {
  const len = el.getTotalLength();
  const steps = closed ? SAMPLES : SAMPLES - 1;
  return Array.from({ length: SAMPLES }, (_, i) => {
    const p = el.getPointAtLength((len * i) / steps);
    return [p.x, p.y];
  });
}

function isClosed(el: SVGPathElement) {
  const len = el.getTotalLength();
  const a = el.getPointAtLength(0);
  const b = el.getPointAtLength(len);
  return Math.hypot(a.x - b.x, a.y - b.y) < 0.25;
}

function cost(a: Pt[], b: Pt[]) {
  let c = 0;
  for (let i = 0; i < a.length; i++) c += (a[i][0] - b[i][0]) ** 2 + (a[i][1] - b[i][1]) ** 2;
  return c;
}

/** Reorders `b` (rotation for closed loops, direction for both) to sit closest to `a`. */
function align(a: Pt[], b: Pt[], cyclic: boolean): Pt[] {
  const candidates = [b, [...b].reverse()];
  let best = b;
  let bestCost = Infinity;
  for (const cand of candidates) {
    const shifts = cyclic ? cand.length : 1;
    for (let s = 0; s < shifts; s++) {
      const rotated = s === 0 ? cand : [...cand.slice(s), ...cand.slice(0, s)];
      const c = cost(a, rotated);
      if (c < bestCost) {
        bestCost = c;
        best = rotated;
      }
    }
  }
  return best;
}

function centroid(pts: Pt[]): Pt {
  const n = pts.length;
  return [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
}

function toD(pts: Pt[], close: boolean) {
  let d = `M${pts[0][0].toFixed(3)} ${pts[0][1].toFixed(3)}`;
  for (let i = 1; i < pts.length; i++) d += `L${pts[i][0].toFixed(3)} ${pts[i][1].toFixed(3)}`;
  return close ? `${d}Z` : d;
}

type SlotPlan = { from: Pt[]; to: Pt[]; close: boolean; fromOpacity: number; toOpacity: number };

/** Builds per-slot point pairs for morphing icon `a` → icon `b`. */
function plan(measure: SVGPathElement, a: MorphIcon, b: MorphIcon): SlotPlan[] {
  const read = (d: string | undefined) => {
    if (!d) return null;
    measure.setAttribute("d", d);
    const closed = isClosed(measure);
    return { closed, d };
  };

  return Array.from({ length: SLOTS }, (_, i) => {
    const ra = read(a.paths[i]);
    const rb = read(b.paths[i]);

    if (ra && rb) {
      const cyclic = ra.closed && rb.closed;
      measure.setAttribute("d", ra.d);
      const pa = sample(measure, cyclic);
      measure.setAttribute("d", rb.d);
      const pb = align(pa, sample(measure, cyclic), cyclic);
      return { from: pa, to: pb, close: cyclic, fromOpacity: 1, toOpacity: 1 };
    }

    // One side is missing: grow from / shrink to the sub-path's own centre.
    const only = (ra ?? rb)!;
    measure.setAttribute("d", only.d);
    const pts = sample(measure, only.closed);
    const c = centroid(pts);
    const dot = pts.map(() => c);
    return ra
      ? { from: pts, to: dot, close: only.closed, fromOpacity: 1, toOpacity: 0 }
      : { from: dot, to: pts, close: only.closed, fromOpacity: 0, toOpacity: 1 };
  });
}

export function MorphingToolIcon() {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const measureRef = useRef<SVGPathElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(true);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let current = 0;
    let cancelled = false;

    const setStatic = (icon: MorphIcon) => {
      pathRefs.current.forEach((el, i) => {
        if (!el) return;
        el.setAttribute("d", icon.paths[i] ?? "M12 12");
        el.style.opacity = icon.paths[i] ? "1" : "0";
      });
    };

    const step = () => {
      if (cancelled) return;
      if (!visibleRef.current || document.hidden) {
        timer = window.setTimeout(step, HOLD_MS);
        return;
      }
      const next = (current + 1) % ICONS.length;
      setIndex(next);

      if (reduceMotion || !measureRef.current) {
        setStatic(ICONS[next]);
        current = next;
        timer = window.setTimeout(step, HOLD_MS);
        return;
      }

      const slots = plan(measureRef.current, ICONS[current], ICONS[next]);
      const start = performance.now();

      const frame = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - start) / MORPH_MS);
        const e = relaxedEase(t);
        slots.forEach((slot, i) => {
          const el = pathRefs.current[i];
          if (!el) return;
          const pts = slot.from.map((p, k): Pt => [p[0] + (slot.to[k][0] - p[0]) * e, p[1] + (slot.to[k][1] - p[1]) * e]);
          el.setAttribute("d", toD(pts, slot.close));
          el.style.opacity = String(slot.fromOpacity + (slot.toOpacity - slot.fromOpacity) * e);
        });
        if (t < 1) {
          raf = requestAnimationFrame(frame);
        } else {
          setStatic(ICONS[next]); // snap to the crisp original paths
          current = next;
          timer = window.setTimeout(step, HOLD_MS);
        }
      };
      raf = requestAnimationFrame(frame);
    };

    timer = window.setTimeout(step, HOLD_MS);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [reduceMotion]);

  const color = HERO_ICON_COLORS[(index * 3 + 5) % HERO_ICON_COLORS.length];

  return (
    <div ref={rootRef} className="relative flex flex-col items-center gap-5" aria-hidden="true">
      <div className="relative size-44 sm:size-52">
        {/* soft glow that follows the tile colour */}
        <div
          className="absolute inset-4 rounded-full blur-2xl opacity-40 transition-colors duration-1000"
          style={{ backgroundColor: color }}
        />
        <svg viewBox="0 0 100 100" className="relative size-full drop-shadow-xl animate-[morph-float_6s_ease-in-out_infinite]">
          <path d={SQUIRCLE_PATH} style={{ fill: color, transition: "fill 1.1s cubic-bezier(0.45,0,0.15,1)" }} />
          <path d={SQUIRCLE_PATH} fill="url(#morph-sheen)" />
          <defs>
            <linearGradient id="morph-sheen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g transform="translate(22 22) scale(2.333)" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {Array.from({ length: SLOTS }, (_, i) => (
              <path
                key={i}
                ref={(el) => {
                  pathRefs.current[i] = el;
                }}
                d={ICONS[0].paths[i] ?? "M12 12"}
                style={{ opacity: ICONS[0].paths[i] ? 1 : 0 }}
              />
            ))}
          </g>
          {/* hidden path used only for length/point measurement */}
          <path ref={measureRef} d="M0 0" fill="none" stroke="none" visibility="hidden" />
        </svg>
      </div>

      <div className="h-6 relative w-56 text-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.6, ease: [0.45, 0, 0.15, 1] }}
            className="absolute inset-x-0 text-sm font-semibold text-theme-muted"
          >
            {ICONS[index].label}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
