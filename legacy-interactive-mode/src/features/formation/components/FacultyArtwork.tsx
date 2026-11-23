import { Image } from "expo-image";

import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { FACULTY_ART } from "./faculty-art";

export type FacultyArtworkProps = {
  /** The faculty's object (`IDEAL_OBJECTS` index). */
  object: number;
  /** Its width (points); its height follows the art. */
  size: number;
  testID?: string;
};

/** A faculty's sculpture on its own, off the board: its artwork, whole, at `size`. */
export function FacultyArtwork({ object, size, testID }: FacultyArtworkProps) {
  const id = IDEAL_OBJECTS[object]?.id;
  const source = id && id in FACULTY_ART ? FACULTY_ART[id as keyof typeof FACULTY_ART] : null;
  if (source === null) return null;
  return (
    <Image
      testID={testID}
      source={source}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
  );
}
