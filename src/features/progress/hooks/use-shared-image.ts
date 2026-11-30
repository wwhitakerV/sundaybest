import {
  FilterMode,
  MipmapMode,
  TileMode,
  useImage,
  type DataModule,
  type SkImage,
  type SkShader,
} from "@shopify/react-native-skia";
import { useMemo } from "react";

/** A bundled image every planet reads, wrapped round the sphere as a shader, with its size. */
export type SharedImage = { shader: SkShader; width: number; height: number };

/** The images every planet shares, by name: each loaded once, kept while the app runs. */
const held = new Map<string, SharedImage>();

/**
 * Keeps the first copy of an image loaded for every planet to share, letting
 * go of any other copy loaded at the same moment — a dozen planets on the
 * gallery's contact sheet would otherwise hold a dozen.
 */
function keepShared(name: string, image: SkImage | null, mipmaps: boolean): SharedImage | null {
  const kept = held.get(name);
  if (kept) {
    image?.dispose();
    return kept;
  }
  if (!image) return null;
  const shared = {
    shader: image.makeShaderOptions(
      TileMode.Repeat,
      TileMode.Clamp,
      FilterMode.Linear,
      mipmaps ? MipmapMode.Linear : MipmapMode.None,
    ),
    width: image.width(),
    height: image.height(),
  };
  held.set(name, shared);
  return shared;
}

/**
 * A bundled image every planet reads (`source`, known by `name`), wrapped
 * round the sphere as a shader — its longitude repeating across, its
 * latitude held at the poles: null until it's loaded, then the one copy every
 * planet shares. `mipmaps` for an image seen small, where its detail would
 * otherwise glitter; never for one read as values, as the crack map is.
 */
export function useSharedImage(
  name: string,
  source: DataModule,
  mipmaps: boolean,
  onError?: (error: Error) => void,
): SharedImage | null {
  const loaded = useImage(held.has(name) ? null : source, onError);
  return useMemo(() => keepShared(name, loaded, mipmaps), [name, loaded, mipmaps]);
}
