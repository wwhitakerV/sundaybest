import { useRef, useState, type ReactNode } from "react";
import { View, useWindowDimensions } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { ArrowLeft, Ellipsis } from "lucide-react-native";

import {
  DayBand,
  JourneyBoard,
  StageBoard,
  TrackBoard,
  type BandNow,
  type PlanBoardHandle,
} from "@/features/formation";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ScreenHeader } from "@/ui/molecules/ScreenHeader";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { useBoardVersion } from "../hooks/use-board-version";
import type { usePlanBoard } from "../hooks/use-plan-board";
import type { PlanAboutLook } from "../logic/plan-about";
import { FacultySheet } from "./FacultySheet";
import { PlanAboutSheet } from "./PlanAboutSheet";
import { PlanModePills } from "./PlanModePills";
import { PlanTextSheet } from "./PlanTextSheet";

type Board = ReturnType<typeof usePlanBoard>;

export type PlanBoardViewProps = {
  title: string | null;
  board: Board;
  /** The plan's first visit on this phone: the stage opens on its title, large. */
  firstOpen: boolean;
  about: PlanAboutLook | null;
  onBack: () => void;
  onMore: () => void;
  /** The plan's More menu, hanging from More (the page's own). */
  menu: ReactNode;
};

/** Back, the two views' pills, and More: all the board's page keeps above it. */
function BoardHeader({
  board,
  onBack,
  onMore,
  inside,
}: Pick<PlanBoardViewProps, "board" | "onBack" | "onMore"> & { inside: boolean }) {
  return (
    <ScreenHeader
      testID="plan-board-header"
      title=""
      left={
        <HeaderIconButton
          testID="plan-board-back-button"
          icon={ArrowLeft}
          accessibilityLabel="Back"
          onPress={onBack}
        />
      }
      // Inside a faculty, only the way out: the page is the reader's.
      {...(!inside && {
        middle: <PlanModePills testID="plan-board-modes" mode={board.mode} onChange={board.setMode} />,
        right: (
          <HeaderIconButton
            testID="plan-board-more-button"
            icon={Ellipsis}
            accessibilityLabel="More"
            onPress={onMore}
          />
        ),
      })}
    />
  );
}

/**
 * A plan page in its interactive view: Back, the two views' pills and More
 * in its header; the plan's board — the stage (`StageBoard`), or the track
 * it replaced (`TrackBoard`) when picked from the developer menu — opening
 * on the next thing to do; and its sheets: a faculty opened from the board,
 * About this plan and the plan as text (both from More). The tab bar steps
 * away, as the board fills the screen.
 */
export function PlanBoardView({ title, board, firstOpen, about, onBack, onMore, menu }: PlanBoardViewProps) {
  useHideTabBar(true);
  const version = useBoardVersion();
  const { width } = useWindowDimensions();
  const track = useRef<PlanBoardHandle>(null);
  const band = useSharedValue<BandNow | null>(null);
  const [covered, setCovered] = useState(false);
  const [inside, setInside] = useState(false);
  // Inside a faculty, Back comes out of it; on the board, off the page.
  const goBack = inside ? () => track.current?.close?.() : onBack;
  // A row of the plan as text: the sheet goes, and the board glides to its station.
  const jumpTo = (station: number) => {
    board.closeSheet();
    track.current?.goTo(station);
  };
  return (
    <>
      <ScrollScreen
        testID="plan-board-screen"
        fixed
        bottomFadeHidden={version === "journey"}
        header={
          // Under a day's band its buttons are out of sight, so never tapped by accident.
          <View pointerEvents={covered ? "none" : "auto"}>
            <BoardHeader board={board} onBack={goBack} onMore={onMore} inside={inside} />
          </View>
        }
      >
        {version === "journey" ? (
          <JourneyBoard
            ref={track}
            testID="plan-board"
            stations={board.stations}
            start={board.start}
            onFinish={board.finishAt}
            band={band}
            covered={covered}
            onCovered={setCovered}
            onInside={setInside}
          />
        ) : version === "stage" ? (
          <StageBoard
            ref={track}
            testID="plan-board"
            title={title}
            opening={firstOpen}
            stations={board.stations}
            start={board.start}
            onOpen={board.openFaculty}
          />
        ) : (
          <TrackBoard
            ref={track}
            testID="plan-board"
            title={title}
            stations={board.stations}
            start={board.start}
            onAbout={board.openAbout}
            onOpenText={board.openText}
          />
        )}
      </ScrollScreen>
      {version === "journey" && (
        <DayBand testID="plan-board-band" stations={board.stations} band={band} />
      )}
      <FacultySheet
        faculty={board.faculty}
        width={width - PAGE_INSET * 2}
        onClose={board.closeSheet}
        onDone={board.finishFaculty}
      />
      {about && (
        <PlanAboutSheet visible={board.sheet === "about"} onClose={board.closeSheet} about={about} />
      )}
      <PlanTextSheet
        visible={board.sheet === "text"}
        onClose={board.closeSheet}
        outline={board.outline}
        onJump={jumpTo}
      />
      {menu}
    </>
  );
}
