import { StyleSheet, View, useWindowDimensions } from "react-native";
import { ArrowLeft } from "lucide-react-native";

import { hasDevMenu } from "@/core/dev-menu/dev-menu";
import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { FLOATING_NAV_BAR_CLEARANCE } from "@/ui/organisms/floatingNavBar";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { GalleryContactSheet } from "../components/GalleryContactSheet";
import { GalleryControls } from "../components/GalleryControls";
import { PlanObject } from "../components/PlanObject";
import { useSculptureGallery } from "../hooks/use-sculpture-gallery";
import { PLANET_WHITENESS } from "../logic/planet-surface";

/**
 * The sculpture gallery, for tuning how plans' sculptures look on the phone
 * (development builds only; the wordmark's menu opens it): one plan's
 * sculpture, turning as on Progress, grown to the stage picked — its newest
 * stage growing in — and the controls under it (`GalleryControls`); with the
 * sheet on, the dozen plans finished (`GalleryContactSheet`).
 */
export function SculptureGalleryScreen() {
  const view = useSculptureGallery();
  const { width } = useWindowDimensions();
  if (!hasDevMenu()) {
    return (
      <NotFoundScreen
        testID="gallery-not-found"
        title="This page isn't here"
        message="It's only in development builds."
        actionLabel="Back"
        onAction={view.back}
      />
    );
  }

  return (
    <ScrollScreen
      testID="sculpture-gallery"
      header={
        <ScreenHeader
          title="Sculpture gallery"
          left={
            <HeaderIconButton
              testID="gallery-back"
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={view.back}
            />
          }
        />
      }
      contentStyle={styles.content}
    >
      <View style={styles.page}>
        <View style={styles.planet}>
          <PlanObject
            testID="gallery-sculpture"
            lit={view.lit}
            size={width - PAGE_INSET * 2}
            whiteness={PLANET_WHITENESS}
            parts={view.parts}
            {...(view.grownFrom && { grownFrom: view.grownFrom })}
            reliefDepth={view.depth}
            inscription={view.inscription}
            {...(view.inscribedFrom && { inscribedFrom: view.inscribedFrom })}
            textDepth={view.textDepth}
            bandAxis={view.bandAxis}
            cracked={view.cracked}
            {...(view.crackedFrom !== undefined && { crackedFrom: view.crackedFrom })}
            crackTurn={view.crackTurn}
            opened={view.opened}
            {...(view.openedFrom !== undefined && { openedFrom: view.openedFrom })}
            onTrouble={view.onTrouble}
            crossStyle={view.crossStyle}
            marks={view.marks}
            growKey={view.growKey}
          />
          {view.trouble && (
            <SFProBody testID="gallery-trouble" tone="accent">
              {view.trouble}
            </SFProBody>
          )}
          <SFProBody tone="text">{view.stageLabel}</SFProBody>
          <MonoLabel variant="labelTracked" tone="textSupporting">
            {`${view.planId} · v${view.version}`}
          </MonoLabel>
        </View>
        <GalleryControls view={view} />
        {view.sheet && (
          <GalleryContactSheet
            marks={view.marks}
            plans={view.finished}
            depth={view.depth}
            textDepth={view.textDepth}
          />
        )}
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: FLOATING_NAV_BAR_CLEARANCE },
  page: { gap: space[32] },
  planet: { alignItems: "center", gap: space[12] },
});
