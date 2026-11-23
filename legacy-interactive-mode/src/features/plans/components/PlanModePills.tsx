import type { PlanMode } from "@/core/storage/plan-modes";
import { FilterPills } from "@/ui/molecules/FilterPills";

const OPTIONS = [{ label: "Interactive" }, { label: "Reader" }] as const;
type Label = (typeof OPTIONS)[number]["label"];

const LABELS: Readonly<Record<PlanMode, Label>> = { interactive: "Interactive", reader: "Reader" };

export type PlanModePillsProps = {
  mode: PlanMode;
  onChange: (mode: PlanMode) => void;
  testID: string;
};

/** The plan page's two views, centred in its header: its interactive board, or the Reader. */
export function PlanModePills({ mode, onChange, testID }: PlanModePillsProps) {
  return (
    <FilterPills
      testID={testID}
      tight
      options={OPTIONS}
      selected={LABELS[mode]}
      onSelect={(label) => onChange(label === "Reader" ? "reader" : "interactive")}
    />
  );
}
