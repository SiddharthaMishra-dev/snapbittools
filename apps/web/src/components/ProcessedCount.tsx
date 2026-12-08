import { useEffect, useState } from "react";

import type { ProcessedCountSnapshot } from "@/lib/processedCount";
import { getProcessedCount } from "@/server/processedCount";

const POLL_MS = 20_000;
const STEP_MS = 700;

export function ProcessedCount({ initial }: { initial: ProcessedCountSnapshot }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [shown, setShown] = useState(initial.total);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const next = await getProcessedCount();
        if (cancelled) return;
        setSnapshot(next);
      } catch {
        // Keep the number already on screen if a later refresh fails.
      }
    };

    void load();
    const id = window.setInterval(() => void load(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!snapshot) return;

    const target = snapshot.total;
    const id = window.setInterval(() => {
      setShown((current) => {
        if (current === target) return current;
        // A refresh can paint the last build's total before Redis answers.
        // Jump to the stored total instead of ticking through the gap.
        if (Math.abs(target - current) > 1) return target;
        return current < target ? current + 1 : target;
      });
    }, STEP_MS);

    return () => window.clearInterval(id);
  }, [snapshot]);

  const formatted = shown.toLocaleString("en-US");
  const label = `${formatted} files processed`;
  const characters = formatted.split("");

  return (
    <div className="flex flex-col items-center gap-2" aria-label={label}>
      <div
        aria-hidden="true"
        className="flex items-baseline text-5xl sm:text-6xl font-bold leading-none tracking-tighter tabular-nums text-theme-heading"
      >
        {characters.map((character, index) => {
          const place = characters.length - index;
          if (character === ",") {
            return (
              <span key={`sep-${place}`} className="text-theme-subtle">
                ,
              </span>
            );
          }
          return <RollingDigit key={place} digit={Number(character)} />;
        })}
      </div>
      <p aria-hidden="true" className="flex items-center gap-2 text-sm font-medium text-theme-muted">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping [animation-duration:2s]" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
        files processed
      </p>
    </div>
  );
}

/** One odometer column: a 0–9 strip translated so `digit` shows. Rolls via CSS transition. */
function RollingDigit({ digit }: { digit: number }) {
  return (
    <span className="odo-digit">
      <span className="invisible">0</span>
      <span className="odo-strip" style={{ "--n": digit } as React.CSSProperties}>
        {DIGITS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
