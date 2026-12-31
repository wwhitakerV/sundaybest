import { useRef, useState } from "react";
import { useWindowDimensions, type View } from "react-native";
import {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { motion } from "@/theme";
import { measureOnScreen, type ScreenPlace } from "@/ui/measure-on-screen";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { flightFrame, isInView, previewArtRect, type ZoomRect } from "../logic/thumbnail-zoom";

/** Out quickly, settling gently: the picture is followed all the way. */
const EASE = Easing.bezier(0.2, 0, 0, 1);
const NOWHERE: ZoomRect = { x: 0, y: 0, width: 0, height: 0, radius: 0 };

/** The thumbnail that flew, and where it went home to. */
type Flight = { id: string; uri: string | null; home: ZoomRect };

/**
 * New Plan's thumbnail zoom: the thumbnail tapped grows into its sermon's
 * page's artwork, and on Back shrinks home into its place — a copy flying
 * between the two (`ArtworkFlight`) while both are hidden, so it reads as one
 * picture moving. Places are measured on the screen and taken from the
 * layer the copy flies in. A thumbnail off the screen, or none (a pasted
 * link), and Reduce Motion, leave the page's own fade.
 */
export function useThumbnailZoom() {
  const still = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const [flight, setFlight] = useState<Flight | null>(null);
  const from = useSharedValue<ZoomRect>(NOWHERE);
  const to = useSharedValue<ZoomRect>(NOWHERE);
  const along = useSharedValue(0);
  // The copy's showing: the picture it stands for is hidden.
  const flying = useSharedValue(false);
  // Where the layer the copy flies in sits on the screen, and where the page's art starts down it.
  const layer = useRef<View>(null);
  const origin = useRef({ x: 0, y: 0 });
  const pageTop = useRef(0);
  const art = useRef<View>(null);
  const duration = motion.thumbnailZoom.durationMs;

  const inLayer = (place: ScreenPlace, radius: number): ZoomRect => ({
    ...place,
    x: place.x - origin.current.x,
    y: place.y - origin.current.y,
    radius,
  });

  /** Flies a thumbnail tapped at `place` (on the screen, none if unmeasured) up into its page's artwork. */
  function launch(id: string, uri: string | null, place: ScreenPlace | null, radius: number) {
    const home = place ? inLayer(place, radius) : null;
    if (still || !home || !isInView(home, height)) {
      setFlight(null);
      return;
    }
    const page = previewArtRect({
      pageWidth: width,
      inset: PAGE_INSET,
      top: pageTop.current,
      radius: FEATURE_ARTWORK_RADIUS,
    });
    setFlight({ id, uri, home });
    from.set(home);
    to.set(page);
    along.set(0);
    flying.set(true);
    along.set(
      withTiming(1, { duration, easing: EASE }, (done) => {
        if (done) flying.set(false);
      }),
    );
  }

  /** Back: the page's artwork, as it sits now, flies home into its thumbnail; then `leave` the page. */
  function returnHome(leave: () => void) {
    if (!flight || still) {
      setFlight(null);
      leave();
      return;
    }
    let told = false;
    measureOnScreen(art.current, (place) => {
      told = true;
      from.set(flight.home);
      to.set(inLayer(place, FEATURE_ARTWORK_RADIUS));
      along.set(1);
      flying.set(true);
      along.set(
        withTiming(0, { duration, easing: EASE }, (done) => {
          if (!done) return;
          flying.set(false);
          runOnJS(setFlight)(null);
        }),
      );
      leave();
    });
    // Its artwork not drawn to be measured: the page simply fades away, as one opened from a link.
    if (!art.current && !told) {
      setFlight(null);
      leave();
    }
  }

  const flightStyle = useAnimatedStyle(() => {
    const frame = flightFrame(from.get(), to.get(), along.get());
    return {
      left: frame.x,
      top: frame.y,
      width: frame.width,
      height: frame.height,
      borderRadius: frame.radius,
      opacity: flying.get() ? 1 : 0,
    };
  });
  // The page's artwork, hidden while the copy stands in for it.
  const artStyle = useAnimatedStyle(() => ({ opacity: flying.get() ? 0 : 1 }));

  return {
    flight,
    /** The thumbnail the copy stands in for, hidden until it's home again. */
    hiddenId: flight?.id ?? null,
    still,
    launch,
    returnHome,
    flightStyle,
    artStyle,
    art,
    layer,
    /** The layer laid out: where it sits on the screen, for every place to be taken from it. */
    placeLayer: () =>
      measureOnScreen(layer.current, (place) => {
        origin.current = { x: place.x, y: place.y };
      }),
    /** Where the page's artwork starts down the layer: the top of what scrolls. */
    placePage: (top: number) => {
      pageTop.current = top;
    },
  };
}

export type ThumbnailZoom = ReturnType<typeof useThumbnailZoom>;
