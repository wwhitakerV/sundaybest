import { Fragment, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { ArrowLeft } from "lucide-react-native";

import { usePinSections } from "@/hooks/use-pin-sections";
import { space } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { KEYBOARD_BAR_ROOM } from "@/ui/organisms/KeyboardBar";
import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { useListFoot } from "../hooks/use-list-foot";

/** One section of the page: its heading as it's held at the top, and the section itself. */
type ProgressListSection = {
  id: string;
  /** Its heading, drawn as it is on the page, for the bar that holds it. */
  heading: ReactNode;
  /** The section, told where to report its layout and its heading's. */
  render: (pin: {
    onLayout: (event: LayoutChangeEvent) => void;
    onHeadLayout: (event: LayoutChangeEvent) => void;
  }) => ReactNode;
};

export type ProgressListPageProps = {
  title: string;
  onBack: () => void;
  /** At the header's right: the search, once it's earned. */
  headerRight?: ReactNode;
  /** The search's own bar, on the keyboard, while it's open. */
  searchBar?: ReactNode;
  /** Its picture and the facts under it. */
  hero: ReactNode;
  /** In the sections' place: a skeleton while it loads, its empty state, no match. */
  note?: ReactNode;
  sections: readonly ProgressListSection[];
  testID: string;
};

/**
 * A Progress list, the same for The Word, Your words and Quick Check: Back
 * and its title, its picture, then its sections — each one's heading held at
 * the top while it's in view, pushed off by the next (`usePinSections`) — so
 * the reader always knows which plan they're in. It ends clear of the tab
 * bar; with the search open, clear of the search's bar.
 */
export function ProgressListPage({
  title,
  onBack,
  headerRight,
  searchBar,
  hero,
  note,
  sections,
  testID,
}: ProgressListPageProps) {
  const scrolled = useSharedValue(0);
  const pin = usePinSections();
  const foot = useListFoot();

  return (
    <ScrollScreen
      testID={testID}
      // A swipe down with the keyboard up only puts the keyboard away.
      keyboardDismissMode="on-drag"
      header={
        <ScreenHeader
          testID={`${testID}-header`}
          title={title}
          left={
            <HeaderIconButton
              testID={`${testID}-back-button`}
              icon={ArrowLeft}
              accessibilityLabel="Back"
              onPress={onBack}
            />
          }
          {...(headerRight !== undefined && { right: headerRight })}
        />
      }
      onScroll={(y) => scrolled.set(y)}
      held={
        note === undefined &&
        sections.map((section) => (
          <PinnedHead
            key={section.id}
            testID={`${testID}-pinned-${section.id}`}
            scrolled={scrolled}
            anchors={pin.anchorsFor(section.id)}
            title={section.heading}
            joins={[]}
          />
        ))
      }
      overlay={searchBar}
      contentStyle={{
        // Clear of the tab bar — or, with the search open, of its bar on the keyboard.
        paddingBottom: searchBar === undefined ? foot : space[40] + KEYBOARD_BAR_ROOM,
      }}
    >
      <View testID={`${testID}-sections`} onLayout={pin.on.container} style={styles.page}>
        {hero}
        {note ??
          sections.map((section) => (
            // Right in the page's sections, so where it's laid out is where it sits on the page.
            <Fragment key={section.id}>
              {section.render({
                onLayout: pin.on.section(section.id),
                onHeadLayout: pin.on.head(section.id),
              })}
            </Fragment>
          ))}
      </View>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space[24] },
});
