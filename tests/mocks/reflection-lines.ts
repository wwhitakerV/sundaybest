import type { ReflectionLine } from "@/core/storage/reflection-lines";

/**
 * The lines added to reflections on the device, in memory, for tests that
 * render Your words — in place of `@/core/storage/reflection-lines`, which
 * needs the device database:
 *
 *     jest.mock("@/core/storage/reflection-lines", () =>
 *       jest.requireActual("@tests/mocks/reflection-lines"),
 *     );
 *
 * `clearSavedLines()` empties the device; `savedLines()` reads it.
 */
const saved = new Map<string, ReflectionLine[]>();

export function savedLines(): ReadonlyMap<string, readonly ReflectionLine[]> {
  return saved;
}

export function clearSavedLines(): void {
  saved.clear();
}

export function getAllReflectionLines(_userId: string): Promise<Record<string, ReflectionLine[]>> {
  return Promise.resolve(Object.fromEntries(saved));
}

export function saveReflectionLine(
  _userId: string,
  reflectionId: string,
  writtenOn: string,
  text: string,
): Promise<void> {
  const others = (saved.get(reflectionId) ?? []).filter((line) => line.writtenOn !== writtenOn);
  saved.set(reflectionId, text.length === 0 ? others : [...others, { writtenOn, text }]);
  return Promise.resolve();
}

export function deleteReflectionLines(
  _userId: string,
  reflectionIds: readonly string[],
): Promise<void> {
  for (const reflectionId of reflectionIds) saved.delete(reflectionId);
  return Promise.resolve();
}
