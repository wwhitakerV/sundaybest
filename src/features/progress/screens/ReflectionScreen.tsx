import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { ArrowLeft, NotebookPen } from "lucide-react-native";

import { usePinAnchors } from "@/hooks/use-pin-anchors";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { SkeletonLines } from "@/ui/molecules/SkeletonLines";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { PlanFolio } from "../components/PlanFolio";
import { ReflectionBody } from "../components/ReflectionBody";
import { ReflectionSheet } from "../components/ReflectionSheet";
import { useReflection } from "../hooks/use-reflection";

/** The folio's artwork: 44pt tall at its 16:9. */
const FOLIO_ARTWORK = Math.round((44 * 16) / 9);

/**
 * One reflection, from Your words: its plan, small, then the reflection — its
 * day and passage held at the top as it scrolls, what was asked, what was
 * written, the lines added since. One way on, in the dock: add today's line.
 * The tab bar steps away for it.
 */
export function ReflectionScreen() {
  const view = useReflection();
  const scrolled = useSharedValue(0);
  const pin = usePinAnchors(0);
  useHideTabBar(true);

  if (view.error) {
    return (
      <ScreenLoadError
        testID="reflection-load-error"
        title="Couldn't load this reflection"
        onRetry={view.retry}
        leave={{ label: "Back", onPress: view.back }}
      />
    );
  }
  if (view.missing) {
    return (
      <NotFoundScreen
        testID="reflection-not-found"
        title="This reflection isn't here"
        message="It may have been written on another phone, or its plan reset."
        actionLabel="Back"
        onAction={view.back}
      />
    );
  }

  const shown = view.shown;
  return (
    <ScrollScreen
      testID="reflection-screen"
      header={
        <ScreenHeader
          testID="reflection-header"
          title="Reflection"
          left={
            <HeaderIconButton
              testID="reflection-back-button"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
        />
      }
      onScroll={(y) => scrolled.set(y)}
      overlay={
        shown && (
          <>
            <PinnedHead
              testID="reflection-day-pinned"
              scrolled={scrolled}
              anchors={pin.anchors}
              title={shown.head}
              joins={[]}
            />
            <ReflectionSheet
              visible={view.writing}
              date={shown.date}
              question={shown.question}
              answer={shown.answer}
              lines={shown.earlierLines}
              text={view.todayLine}
              onChange={view.changeLine}
              onClose={view.endLine}
            />
          </>
        )
      }
      {...(shown && {
        footer: (
          <Button
            testID="reflection-dock-button"
            label={view.dockLabel}
            icon={NotebookPen}
            onPress={view.startLine}
          />
        ),
      })}
    >
      {!shown ? (
        <Skeleton testID="reflection-pending" style={styles.page}>
          <SkeletonLines count={2} />
          <SkeletonLines count={4} />
        </Skeleton>
      ) : (
        <View onLayout={pin.on.container} style={styles.page}>
          <PlanFolio
            testID="reflection-folio"
            title={shown.folio.title}
            thumbnailUrl={shown.folio.thumbnailUrl}
            width={FOLIO_ARTWORK}
          />
          <ReflectionBody
            head={shown.head}
            question={shown.question}
            answer={shown.answer}
            wrote={shown.wrote}
            lines={shown.lines}
            dayLabel={shown.dayLabel}
            onOpenDay={view.openDay}
            pin={pin.on}
          />
        </View>
      )}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space[24] },
});
