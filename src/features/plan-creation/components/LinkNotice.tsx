import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { cardStyle, radius, space, useTheme } from "@/theme";
import { Bone } from "@/ui/atoms/Bone";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SFProBody } from "@/ui/typography/SFProBody";
import { firstSentence } from "@/utils/text/firstSentence";
import type { LinkStatus } from "../logic/new-plan-flow";
import { NO_LINK_TO_PASTE } from "../logic/sermon-link";

/** A found sermon's thumbnail, the shape it's waiting to be: 16:9 at the results' own width. */
const THUMBNAIL = { width: 116, height: 65 } as const;
const LINE = 14;
/** The steps' numbers, so the words after them line up. */
const NUMBER_WIDTH = 24;

export type LinkNoticeProps = {
  status: Exclude<LinkStatus, { status: "idle" }>;
  onRetry: () => void;
};

/**
 * What New Plan has to say about a link, floating just above the field it's
 * in: a sermon's shape while it's looked up, then why it can't be used — with
 * Try again when that could help — or, when Paste finds no link, how to copy
 * one. What it says is white on black, so it's read at a glance over the
 * thumbnails; the first line semibold. The gallery behind it never moves.
 */
export function LinkNotice({ status, onRetry }: LinkNoticeProps) {
  if (status.status === "checking") {
    return (
      <Notice>
        <Skeleton testID="new-plan-link-checking" style={styles.pending}>
          <Bone width={THUMBNAIL.width} height={THUMBNAIL.height} radius={radius[14]} />
          <View style={styles.lines}>
            <Bone height={LINE} />
            <Bone height={LINE} width="60%" />
          </View>
        </Skeleton>
      </Notice>
    );
  }

  if (status.status === "nothingToPaste") {
    return (
      <Notice testID="new-plan-nothing-to-paste" dark>
        <SFProBody variant="bodyStrong" tone="onControlPrimary">
          {NO_LINK_TO_PASTE.title}
        </SFProBody>
        <View style={styles.steps}>
          {NO_LINK_TO_PASTE.steps.map((step, index) => (
            <View key={step} style={styles.step}>
              <SFProBody variant="bodyLoose" tone="onControlPrimary" style={styles.number}>
                {index + 1}
              </SFProBody>
              <SFProBody variant="bodyLoose" tone="onControlPrimary" style={styles.words}>
                {step}
              </SFProBody>
            </View>
          ))}
        </View>
      </Notice>
    );
  }

  const problem = firstSentence(status.message);
  const remedy = status.message.slice(problem.length).trim();
  return (
    <Notice testID="new-plan-link-notice" dark>
      <View style={styles.why}>
        <SFProBody variant="bodyStrong" tone="onControlPrimary">
          {problem}
        </SFProBody>
        {remedy !== "" && (
          <SFProBody variant="bodyLoose" tone="onControlPrimary">
            {remedy}
          </SFProBody>
        )}
      </View>
      {status.canRetry && (
        <CompactButton
          testID="new-plan-link-retry"
          label="Try again"
          tone="light"
          align="start"
          onPress={onRetry}
        />
      )}
    </Notice>
  );
}

/** Its shell, on the search's own soft shadow: black for something said, the page's white for a sermon on its way. */
function Notice({
  testID,
  dark = false,
  children,
}: {
  testID?: string;
  dark?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View
      {...(testID && { testID })}
      style={[
        styles.notice,
        {
          backgroundColor: dark ? theme.colors.controlPrimary : theme.colors.background,
          borderColor: dark ? theme.colors.controlPrimary : theme.colors.containerBorder,
          shadowColor: theme.colors.shadow,
          ...theme.elevation.floating,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    borderWidth: 1,
    borderRadius: cardStyle.list.radius,
    padding: space[20],
    gap: space[12],
  },
  pending: { flexDirection: "row", alignItems: "center", gap: space[12] },
  lines: { flex: 1, gap: space[10] },
  steps: { gap: space[8] },
  step: { flexDirection: "row" },
  number: { width: NUMBER_WIDTH },
  words: { flex: 1 },
  why: { gap: space[4] },
});
