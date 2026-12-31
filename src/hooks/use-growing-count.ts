import { useEffect, useState } from "react";

/**
 * How many of `total` things to draw: `first` until it's `running`, then
 * `step` more every `everyMs` until it's all of them — a long list built in
 * small batches with room between, so no moment does all the work.
 */
export function useGrowingCount(
  total: number,
  {
    first,
    step,
    everyMs,
    running,
  }: { first: number; step: number; everyMs: number; running: boolean },
): number {
  const [grown, setGrown] = useState(first);
  const shown = Math.min(total, grown);

  useEffect(() => {
    if (!running || shown >= total) return;
    const timer = setTimeout(() => setGrown((current) => current + step), everyMs);
    return () => clearTimeout(timer);
  }, [running, shown, total, step, everyMs]);

  return shown;
}
