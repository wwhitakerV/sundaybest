import { QueryClient } from "@tanstack/react-query";

import type { SundayBestApi } from "@/core/api/ApiProvider";
import { flushMutationOutbox } from "@/core/api/offline-outbox";
import {
  listPendingMutations,
  recordMutationFailure,
  removePendingMutation,
  type OutboxMutation,
} from "@/core/storage/mutation-outbox";

jest.mock("@/core/storage/mutation-outbox", () => ({
  listPendingMutations: jest.fn(),
  recordMutationFailure: jest.fn(() => Promise.resolve()),
  removePendingMutation: jest.fn(() => Promise.resolve()),
}));

function queued(id: string, kind: OutboxMutation["kind"], payload: unknown): OutboxMutation {
  return { id, kind, entityKey: id, payload, idempotencyKey: `key-${id}`, createdAt: "2026-11-01T00:00:00.000Z", attemptCount: 0, lastErrorCode: null };
}

describe("flushMutationOutbox", () => {
  it("drops a queued write whose stored payload can't be read, and sends the ones behind it", async () => {
    const completeStep = jest.fn(() => Promise.resolve({}));
    const api = { study: { completeStep } } as unknown as SundayBestApi;
    jest.mocked(listPendingMutations).mockResolvedValue([
      queued("bad", "study.completeStep", { planId: "plan-1", dayNumber: 0, step: "read" }),
      queued("good", "study.completeStep", { planId: "plan-1", dayNumber: 1, step: "read" }),
    ]);

    const result = await flushMutationOutbox(api, new QueryClient());

    expect(result).toMatchObject({ completed: 1, stoppedOffline: false });
    expect(jest.mocked(recordMutationFailure)).toHaveBeenCalledWith("bad", "INVALID_PAYLOAD");
    expect(jest.mocked(removePendingMutation)).toHaveBeenCalledWith("bad");
    expect(completeStep).toHaveBeenCalledWith("plan-1", 1, "read", "key-good");
  });
});
