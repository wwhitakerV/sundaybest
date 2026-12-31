import { StyleSheet, View } from "react-native";
import { Sparkles } from "lucide-react-native";
import Animated from "react-native-reanimated";

import { useKeyboardOverlap } from "@/hooks/use-keyboard-overlap";
import { useStepTransition } from "@/hooks/use-step-transition";
import { Button } from "@/ui/atoms/Button";
import { ScrollFrame } from "@/ui/organisms/ScrollFrame";
import { FindSermon } from "../components/FindSermon";
import { FindSermonBar } from "../components/FindSermonBar";
import { PlanCreationHeader } from "../components/PlanCreationHeader";
import { SermonPage } from "../components/SermonPage";
import { useNewPlanFlow } from "../hooks/use-new-plan-flow";
import { useThumbnailZoom } from "../hooks/use-thumbnail-zoom";
import { ZoomLayer } from "../components/ZoomLayer";
import { NEW_PLAN_STEPS } from "../logic/new-plan-steps";

/**
 * New Plan: the gallery, its search at the foot, and a tapped sermon's own
 * page over it, where the plan is made. The gallery stays drawn behind that
 * page, out of sight, touch and VoiceOver, so Back finds every scroll, shelf
 * and search exactly where it was left.
 */
export function NewPlanScreen() {
  const flow = useNewPlanFlow();
  const { renderedStep, bodyStyle } = useStepTransition(flow.stepIndex);
  // The search moves itself with the keys; only the room under the page follows this.
  const keyboard = useKeyboardOverlap({ animated: false });
  const { shownChecked } = flow;
  const step = NEW_PLAN_STEPS.at(flow.stepIndex) ?? NEW_PLAN_STEPS[0];
  // Which page is drawn follows the fade; which can be touched changes at the tap.
  const finding = renderedStep === 0;
  const opened = flow.stepIndex > 0;
  // A tapped thumbnail grows into its page's artwork, and on Back shrinks home.
  const zoom = useThumbnailZoom();

  return (
    <ScrollFrame
      testID="new-plan-screen"
      header={
        <PlanCreationHeader
          testID={step.key}
          leading={step.leading}
          step={step.counter}
          onPress={() => (opened ? zoom.returnHome(flow.leading) : flow.leading())}
        />
      }
      // The search's bar brings its own tint.
      bottomFadeHidden={finding}
      {...(!finding && {
        footer: (
          <Button
            testID="link-preview-create-plan-button"
            label="Create my plan"
            icon={Sparkles}
            onPress={flow.createMyPlan}
          />
        ),
      })}
      overlay={
        <>
          {finding && (
            <Animated.View
              pointerEvents={opened ? "none" : "box-none"}
              style={[StyleSheet.absoluteFill, bodyStyle]}
            >
              <FindSermonBar flow={flow} typing={keyboard > 0} />
            </Animated.View>
          )}
          <ZoomLayer
            layerRef={zoom.layer}
            flight={zoom.flight}
            flightStyle={zoom.flightStyle}
            placeLayer={zoom.placeLayer}
            placePage={zoom.placePage}
          />
        </>
      }
    >
      <View
        testID="find-sermon-layer"
        pointerEvents={opened ? "none" : "auto"}
        accessibilityElementsHidden={opened}
        style={[StyleSheet.absoluteFill, !finding && styles.unseen]}
      >
        <Animated.View testID="find-sermon-body" style={[styles.fill, bodyStyle]}>
          <FindSermon
            flow={flow}
            keyboard={keyboard}
            onOpen={(sermon, place, radius) => {
              zoom.launch(sermon.id, sermon.sermon.thumbnailUrl, place, radius);
              flow.openSermon(sermon);
            }}
            hiddenId={zoom.hiddenId}
            still={zoom.still}
          />
        </Animated.View>
      </View>
      {!finding && shownChecked && (
        <Animated.View testID="link-preview-body" style={[styles.fill, bodyStyle]}>
          <SermonPage flow={flow} checked={shownChecked} zoom={zoom} />
        </Animated.View>
      )}
    </ScrollFrame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  unseen: { opacity: 0 },
});
