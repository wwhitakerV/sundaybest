import { Toggle } from "@/ui/atoms/Toggle";
import { SFProBody } from "@/ui/typography/SFProBody";
import { PlanChoice } from "./PlanChoice";

export type QuickCheckToggleProps = {
  value: boolean;
  onChange: (enabled: boolean) => void;
  testID: string;
};

/** Whether the plan has a Quick Check, and what that is. */
export function QuickCheckToggle({ value, onChange, testID }: QuickCheckToggleProps) {
  return (
    <PlanChoice
      testID={`${testID}-section`}
      title="QUICK CHECK"
      aside={
        <Toggle
          testID={testID}
          value={value}
          onValueChange={onChange}
          accessibilityLabel="Quick Check, a short quiz after each day’s study"
        />
      }
    >
      <SFProBody variant="rowDetail">A short quiz after each day’s study.</SFProBody>
    </PlanChoice>
  );
}
