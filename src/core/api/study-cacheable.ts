type CachePermission = { cacheAllowed: boolean };

/**
 * Whether a Study day may be kept on the phone: only when every passage it
 * reads may be — its own and each of the others. A licensed translation can
 * forbid keeping its text.
 */
export function isStudyDayCacheable(day: {
  scripture: CachePermission;
  scriptures: readonly CachePermission[];
}) {
  return day.scripture.cacheAllowed && day.scriptures.every((passage) => passage.cacheAllowed);
}
