import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { getToolsByCategory, type ToolCategory } from "@/data/tools";

/** Poppy, high-saturation backgrounds. Each slot reads from a different offset so neighbours never match. */
export const HERO_ICON_COLORS = ["#FF5A5F", "#FFB400", "#00C2A8", "#7B61FF", "#FF7A00", "#1E90FF", "#FF4FA3", "#22C55E"];

/** iOS-style continuous-curvature squircle in a 100×100 box. */
const SQUIRCLE_PATH = "M50 0C88 0 100 12 100 50S88 100 50 100 0 88 0 50 12 0 50 0Z";

/** Relaxed ease-in-out: soft start, long gentle settle. */
const RELAXED_EASE = [0.45, 0, 0.15, 1] as const;
const DURATION = 0.9;

type HeroCategoryIconProps = {
  category: ToolCategory;
  /** Shared clock from the parent; advances every few seconds. */
  tick: number;
  /** Offset into HERO_ICON_COLORS so slots get distinct colours. */
  colorOffset: number;
  /** Small per-slot delay so the three icons change as a wave. */
  delay?: number;
};

export function HeroCategoryIcon({ category, tick, colorOffset, delay = 0 }: HeroCategoryIconProps) {
  const reduceMotion = useReducedMotion();
  const tools = getToolsByCategory(category);
  const tool = tools[tick % tools.length];
  const color = HERO_ICON_COLORS[(tick + colorOffset) % HERO_ICON_COLORS.length];
  const Icon = tool.icon;

  const transition = { duration: reduceMotion ? 0.3 : DURATION, ease: RELAXED_EASE, delay };
  const hidden = reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.4, filter: "blur(10px)" };
  const shown = reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" };

  return (
    <span
      aria-hidden="true"
      className="relative mx-[0.18em] inline-flex size-[0.9em] shrink-0 items-center justify-center align-[-0.12em]"
    >
      {/* Squircle background with Tailwind shadow-md equivalent (drop-shadow follows the SVG shape) */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full overflow-visible [filter:drop-shadow(0_4px_6px_rgb(0_0_0/0.1))_drop-shadow(0_2px_4px_rgb(0_0_0/0.1))]"
      >
        <motion.path d={SQUIRCLE_PATH} initial={false} animate={{ fill: color }} transition={transition} />
        {/* subtle top sheen for depth */}
        <path d={SQUIRCLE_PATH} fill="url(#hero-icon-sheen)" />
        <defs>
          <linearGradient id="hero-icon-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Outgoing icon shrinks + blurs while incoming grows + unblurs — overlapping, not sequential */}
      <AnimatePresence initial={false}>
        <motion.span
          key={tool.slug}
          initial={hidden}
          animate={shown}
          exit={hidden}
          transition={transition}
          className="absolute inset-0 flex items-center justify-center text-white will-change-[transform,filter,opacity]"
        >
          <Icon className="size-[55%]" stroke={2} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
