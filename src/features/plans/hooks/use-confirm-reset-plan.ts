import { Alert } from "react-native";

import { useResetPlanMutation } from "@/core/api/plan-reset";
import { errorFeedback, tapFeedback } from "@/core/haptics/haptics";

/**
 * Resetting a plan, asked first — it can't be undone — from About this plan
 * or Plan complete: once it's confirmed, the plan's taken back to its start
 * (`onReset` after), or it says it couldn't be. While one's out, asking
 * again does nothing (`resetting`).
 */
export function useConfirmResetPlan() {
  const mutation = useResetPlanMutation();
  const resetting = mutation.isPending;

  const confirm = (planId: string, onReset?: () => void) => {
    if (resetting) return;
    Alert.alert(
      "Reset this plan?",
      "Your progress, answers, and quiz scores will be cleared. The plan itself stays.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: () => {
            tapFeedback();
            mutation.mutate(planId, {
              ...(onReset && { onSuccess: onReset }),
              onError: () => {
                errorFeedback();
                Alert.alert(
                  "Couldn't reset this plan",
                  "SundayBest couldn’t reach the server. Check your connection and try again.",
                );
              },
            });
          },
        },
      ],
    );
  };

  return { confirm, resetting };
}
