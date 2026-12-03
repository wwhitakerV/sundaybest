import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useCurrentUserQuery } from "@/core/api/reader-queries";
import {
  countAllReflectionAnswers,
  getAllReflectionAnswers,
  getAllReflectionEntries,
  countReflectionAnswers,
  getReflectionAnswers,
  saveReflectionAnswer,
  type LocalReflectionAnswer,
} from "./reflection-answers";
import { getAllReflectionLines, saveReflectionLine, type ReflectionLine } from "./reflection-lines";

/**
 * The device-only reflection answers, read and written through TanStack
 * Query so the Daily Study and Plan Complete see one copy. These are the
 * cache roots; a plan reset clears everything under them.
 */
export const LOCAL_ANSWERS = ["local", "reflection-answers"] as const;
export const LOCAL_ANSWER_COUNTS = ["local", "reflection-answer-count"] as const;

function answersKey(userId: string | null, ids: readonly string[]) {
  return [...LOCAL_ANSWERS, userId ?? "no-user", ...ids] as const;
}

function countRoot(userId: string | null) {
  return [...LOCAL_ANSWER_COUNTS, userId ?? "no-user"] as const;
}

function countKey(userId: string | null, ids: readonly string[]) {
  return [...countRoot(userId), ...ids] as const;
}

/**
 * How a set of the phone's answers is read: by a page, or a whole plan's
 * warmed at launch. Never kept for the session, as warmed network data is
 * (ADR 0058): this is the reader's own writing, read in milliseconds, so it
 * isn't left in memory once no page shows it (and a reset leaves none behind).
 */
export function reflectionAnswersQueryOptions(userId: string, ids: readonly string[]) {
  const asked = [...ids];
  return {
    queryKey: answersKey(userId, asked),
    queryFn: () => getReflectionAnswers(userId, asked),
  };
}

/** How many of a set of questions have an answer on the phone: by a page, or warmed at launch. */
export function reflectionAnswerCountQueryOptions(userId: string, ids: readonly string[]) {
  const asked = [...ids];
  return {
    queryKey: countKey(userId, asked),
    queryFn: () => countReflectionAnswers(userId, asked),
  };
}

export function useReflectionAnswers(reflectionIds: readonly string[]) {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const ids = [...reflectionIds];
  const query = useQuery({
    ...reflectionAnswersQueryOptions(userId ?? "", ids),
    queryKey: answersKey(userId, ids),
    enabled: userId !== null,
  });

  const answerFor = (reflectionId: string) => query.data?.[reflectionId]?.answer ?? "";

  const changeAnswer = (reflectionId: string, answer: string) => {
    if (!userId) return;
    const now = new Date().toISOString();
    queryClient.setQueryData<Record<string, LocalReflectionAnswer>>(
      answersKey(userId, ids),
      (current) => {
        const next = { ...(current ?? {}) };
        if (answer.length === 0) {
          delete next[reflectionId];
        } else {
          const previous = next[reflectionId];
          next[reflectionId] = {
            reflectionId,
            answer,
            answeredAt: previous?.answeredAt ?? now,
            updatedAt: now,
          };
        }
        return next;
      },
    );

    // Device-only autosave. The answer never enters an API mutation/outbox.
    void saveReflectionAnswer(userId, reflectionId, answer)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: countRoot(userId) });
      })
      .catch(() => {
        // The in-memory draft stays visible. A later keystroke will retry the
        // serialized device write; reflection text is never sent to the API.
      });
  };

  return {
    loading: me.isPending || (userId !== null && query.isPending),
    answerFor,
    changeAnswer,
  } as const;
}

export function useReflectionAnswerCount(reflectionIds: readonly string[]) {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const ids = [...reflectionIds];
  return useQuery({
    ...reflectionAnswerCountQueryOptions(userId ?? "", ids),
    queryKey: countKey(userId, ids),
    enabled: userId !== null,
  });
}

/**
 * How many reflections this reader has written on this phone, in all. Under
 * the counts' cache root, so a plan reset clears it; read afresh each time
 * it's shown, since the Study writes answers under other keys.
 */
export function useReflectionTotal() {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  return useQuery({
    queryKey: [...countRoot(userId), "all"] as const,
    queryFn: () => countAllReflectionAnswers(userId!),
    enabled: userId !== null,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

/**
 * Every private answer written on this phone, by question — for Progress's
 * weeks, where each week shows the first thing written in it. Under the
 * answers' root, so a plan reset clears it; read afresh each time it's shown.
 */
export function useAllReflectionAnswers() {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  return useQuery({
    queryKey: [...LOCAL_ANSWERS, userId ?? "no-user", "all"] as const,
    queryFn: () => getAllReflectionAnswers(userId!),
    enabled: userId !== null,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

/**
 * Every answer written on this phone, with when, oldest first — Your words.
 * Under the answers' root, so a plan reset clears it; read afresh each time.
 */
export function useReflectionEntries() {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  return useQuery({
    queryKey: [...LOCAL_ANSWERS, userId ?? "no-user", "entries"] as const,
    queryFn: () => getAllReflectionEntries(userId!),
    enabled: userId !== null,
    staleTime: 0,
    refetchOnMount: "always",
  });
}

function linesKey(userId: string | null) {
  return [...LOCAL_ANSWERS, userId ?? "no-user", "lines"] as const;
}

/**
 * The lines added later to what was written, by reflection, and the way to
 * add or change today's. Device-only, written as typed: a line never enters
 * an API mutation or the outbox.
 */
export function useReflectionLines() {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const query = useQuery({
    queryKey: linesKey(userId),
    queryFn: () => getAllReflectionLines(userId!),
    enabled: userId !== null,
  });

  const changeLine = (reflectionId: string, writtenOn: string, text: string) => {
    if (!userId) return;
    queryClient.setQueryData<Record<string, ReflectionLine[]>>(linesKey(userId), (current) => {
      const others = (current?.[reflectionId] ?? []).filter((line) => line.writtenOn !== writtenOn);
      const lines =
        text.length === 0
          ? others
          : [...others, { writtenOn, text }].sort((a, b) => a.writtenOn.localeCompare(b.writtenOn));
      return { ...(current ?? {}), [reflectionId]: lines };
    });
    // A failed write leaves the line on screen; the next keystroke tries again.
    void saveReflectionLine(userId, reflectionId, writtenOn, text).catch(() => undefined);
  };

  // Pending until the phone has been read: a line typed before then would start from nothing.
  return { lines: query.data ?? {}, pending: query.isPending, changeLine } as const;
}
