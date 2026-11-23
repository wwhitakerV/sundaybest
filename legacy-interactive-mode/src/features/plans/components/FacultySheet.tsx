import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { FacultyArtwork, stageSideOf } from "@/features/formation";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { Card } from "@/ui/atoms/Card";
import { Reveal } from "@/ui/atoms/Reveal";
import { BottomSheet } from "@/ui/organisms/BottomSheet";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { OpenFaculty } from "../logic/board-days";

type FacultyEntry = OpenFaculty["entry"];

/** The sheet's share of the screen: nearly all of it, a faculty being read through. */
const HEIGHT_RATIO = 0.9;
/** The sculpture heading the sheet, of the sheet's width less its insets. */
const ART_SHARE = 0.36;

/** The sheet's head: the faculty's own sculpture, on the side it takes on the board, and its stage. */
function FacultyHead({ faculty, width }: { faculty: OpenFaculty; width: number }) {
  const right = stageSideOf(faculty.object) === "right";
  return (
    <View style={[styles.head, right && styles.headRight]}>
      <FacultyArtwork object={faculty.object} size={width * ART_SHARE} testID="faculty-sheet-art" />
      <MonoLabel variant="label" tone="accent">
        {faculty.stage}
      </MonoLabel>
    </View>
  );
}

/** What the sermon teaches there, its reflection and its commitment — shown once asked for. */
function FacultyAnswer({ entry }: { entry: FacultyEntry }) {
  return (
    <>
      <Reveal order={0}>
        <SFProBody variant="reading" testID="faculty-sheet-answer">
          {entry.answer}
        </SFProBody>
      </Reveal>
      {entry.reflection && (
        <Reveal order={1}>
          <SFProBody variant="bodyLoose" tone="textSupporting">
            {entry.reflection}
          </SFProBody>
        </Reveal>
      )}
      {entry.commitment && (
        <Reveal order={2}>
          <Card edge={false} style={styles.commitment}>
            <MonoLabel variant="label" tone="textMuted">
              A commitment
            </MonoLabel>
            <SFProBody variant="bodyLoose">{entry.commitment}</SFProBody>
          </Card>
        </Reveal>
      )}
    </>
  );
}

export type FacultySheetProps = {
  faculty: OpenFaculty | null;
  /** Its width, for the sculpture heading it. */
  width: number;
  onClose: () => void;
  /** Read through: the faculty finished. */
  onDone: () => void;
};

/**
 * A faculty, opened from the board: its own sculpture at its head, set as
 * it sits on the board, so no two sheets compose alike; its stage, its
 * transition, its question; then, asked for, what the sermon teaches there,
 * its reflection and its commitment (shown, not chosen); and Done, which
 * finishes it. Closing it any other way finishes nothing.
 */
export function FacultySheet({ faculty, width, onClose, onDone }: FacultySheetProps) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const shown = faculty !== null && (revealed === faculty.key || faculty.finished);
  return (
    <BottomSheet
      testID="faculty-sheet"
      accessibilityLabel={faculty?.name ?? ""}
      titleStyle="editorial"
      visible={faculty !== null}
      onClose={onClose}
      heightRatio={HEIGHT_RATIO}
    >
      {faculty && (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <FacultyHead faculty={faculty} width={width} />
          {faculty.entry.transition && (
            <SFProBody variant="bodyLoose" tone="textSupporting">
              {faculty.entry.transition}
            </SFProBody>
          )}
          <SerifTitle variant="question">{faculty.entry.question}</SerifTitle>
          {shown ? (
            <>
              <FacultyAnswer entry={faculty.entry} />
              <Button testID="faculty-sheet-done" label="Done" onPress={onDone} />
            </>
          ) : (
            <Button
              testID="faculty-sheet-show"
              label="Show what the sermon teaches"
              variant="soft"
              onPress={() => setRevealed(faculty.key)}
            />
          )}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space[20], paddingBottom: space[32] },
  head: { gap: space[12], alignItems: "flex-start" },
  headRight: { alignItems: "flex-end" },
  commitment: { gap: space[8] },
});
