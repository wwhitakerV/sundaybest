/**
 * The only file other slices may import from: Formation, a plan's
 * interactive board — the journey (`JourneyBoard`, board v3), and the stage (`StageBoard`, v2) and track (`TrackBoard`, v1)
 * behind the development sheet — and the stations they carry.
 */
export { DayBand } from "./components/DayBand";
export { FacultyArtwork } from "./components/FacultyArtwork";
export { JourneyBoard } from "./components/JourneyBoard";
export { StageBoard } from "./components/StageBoard";
export { TrackBoard, type PlanBoardHandle } from "./components/TrackBoard";
export type { BoardStation } from "./logic/board-stations";
export type { BandNow } from "./logic/day-band";
export { stageSideOf } from "./logic/stage-track";
