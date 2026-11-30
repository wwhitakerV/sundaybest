/**
 * The little of pngjs the tests read a baked image with (`npm run build:cracks` writes it
 * with pngjs too). The package ships no types of its own.
 */
declare module "pngjs" {
  export const PNG: {
    sync: { read(buffer: Buffer): { width: number; height: number; data: Buffer } };
  };
}
