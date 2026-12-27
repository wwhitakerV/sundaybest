// Cut from src/core/notifications/local-reminders.ts (2026-12-26): only "Start over" used it.
// To restore "Start over", put it back there; `start-over.ts` imports it from that file.
import * as Notifications from "expo-notifications";

/** Cancels every SundayBest reminder on the phone, of either kind — development's "Start over". */
export async function cancelAllLocalReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ours = scheduled.filter((request) => request.content.data?.sundayBestReminderKind);
  await Promise.all(
    ours.map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
}

