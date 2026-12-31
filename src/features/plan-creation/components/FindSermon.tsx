import { useContext, useEffect, useRef } from "react";
import { StyleSheet, View, type ScrollView } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { usePageUp } from "@/hooks/use-page-up";
import type { ScreenPlace } from "@/ui/measure-on-screen";
import { space } from "@/theme";
import { FrameScroll } from "@/ui/organisms/ScrollScreen";
import { getKeyboardDockRoom } from "@/ui/organisms/keyboard-dock-geometry";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import type { useNewPlanFlow } from "../hooks/use-new-plan-flow";
import type { SermonSearchResult } from "../data/search-sermons";
import { NewPlanLanding } from "./NewPlanLanding";
import { RESULT_THUMBNAIL_RADIUS } from "./SermonSearchResult";
import { SermonSearchResults } from "./SermonSearchResults";

export type FindSermonProps = {
  flow: ReturnType<typeof useNewPlanFlow>;
  /** How far the keyboard covers the screen, for the page to end clear of it. */
  keyboard: number;
  /** Opens a sermon's page, its thumbnail (at `place`, its corners `radius`) zooming into it. */
  onOpen: (sermon: SermonSearchResult, place: ScreenPlace | null, radius: number) => void;
  /** The sermon whose thumbnail's copy is flying, hidden till it's home; and Reduce Motion. */
  hiddenId: string | null;
  still: boolean;
};

/**
 * New Plan's first page: the gallery, or what the words in the field below
 * find. A link leaves the gallery as it is — what it has to say is said at
 * the field. Tapping a sermon opens it.
 */
/** The longest the gallery waits for the page to say it's up: its slide, and a beat. */
const UP_AT_MOST = 450;

export function FindSermon({ flow, keyboard, onOpen, hiddenId, still }: FindSermonProps) {
  // Drawn as its shape until New Plan is up, so it slides up the moment Plus is tapped.
  const drawn = usePageUp({ atMost: UP_AT_MOST });
  const { query } = flow.state;
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const searching = query.trim() !== "" && !flow.isLink;
  const scroll = useStartAtTop(searching);

  return (
    <FrameScroll
      testID="find-sermon"
      scrollRef={scroll}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      scrollMotion={{ onScrollBeginDrag: flow.browse }}
      contentStyle={{ paddingBottom: getKeyboardDockRoom(insetBottom, keyboard) }}
    >
      <View style={styles.find}>
        <SFProTitle>Find a sermon</SFProTitle>
        {searching ? (
          <SermonSearchResults
            testID="sermon-search-results"
            query={query}
            results={flow.searchResults}
            status={flow.searchStatus}
            onOpen={(result, place) => onOpen(result, place, RESULT_THUMBNAIL_RADIUS)}
            hiddenId={hiddenId}
          />
        ) : (
          <NewPlanLanding
            landing={flow.landing}
            onSearch={flow.changeQuery}
            cards={{
              onOpen: (sermon, place) => onOpen(sermon, place, FEATURE_ARTWORK_RADIUS),
              still,
              hiddenId,
            }}
            drawn={drawn}
          />
        )}
      </View>
    </FrameScroll>
  );
}

/** A scroller put back at its top as its page changes for another: the gallery, or the results. */
function useStartAtTop(searching: boolean) {
  const scroll = useRef<ScrollView>(null);
  const shown = useRef(searching);

  useEffect(() => {
    if (shown.current === searching) return;
    shown.current = searching;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [searching]);

  return scroll;
}

const styles = StyleSheet.create({
  find: { gap: space[16] },
});
