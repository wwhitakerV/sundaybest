import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useReflectionPromptsQuery } from "@/core/api/reader-queries";
import { tapFeedback } from "@/core/haptics/haptics";
import { useReflectionEntries, useReflectionLines } from "@/core/storage/reflection-answer-queries";
import { useToday } from "@/core/store";
import { parseReflectionParams, studyHref } from "@/entities/plan";
import { buildReflections, describeFullDate, describeListDate } from "../logic/reflections";
import { describeReflectionHead } from "../logic/your-words";

/**
 * One reflection, from Your words: its plan, its day and passage, what was
 * asked and what was written — on this phone only — and the lines added
 * since. One way on, in the dock: add today's line, on the sheet, saved as
 * it's typed. A quiet link opens the day's reflection in its study.
 */
export function useReflection() {
  const router = useRouter();
  const today = useToday();
  const asked = parseReflectionParams(useLocalSearchParams());
  const prompts = useReflectionPromptsQuery();
  const entries = useReflectionEntries();
  const { lines, changeLine } = useReflectionLines();
  const [writing, setWriting] = useState(false);

  const loading = prompts.isPending || entries.isPending;
  const reflection =
    buildReflections(prompts.data?.prompts ?? [], entries.data ?? [], lines).find(
      (candidate) => candidate.id === asked?.id,
    ) ?? null;
  const todayLine = reflection?.lines.find((line) => line.writtenOn === today)?.text ?? "";

  return {
    loading,
    error: prompts.data === undefined ? prompts.error : null,
    retry: () => void prompts.refetch(),
    /** Asked for one that isn't written on this phone. */
    missing: !loading && reflection === null,
    shown: reflection && {
      folio: { title: reflection.planTitle, thumbnailUrl: reflection.thumbnailUrl },
      head: describeReflectionHead(reflection),
      question: reflection.question,
      answer: reflection.answer,
      /** "YOU WROTE · THURSDAY, SEPTEMBER 24". */
      wrote: `You wrote · ${describeFullDate(reflection.writtenOn, today)}`,
      lines: reflection.lines.map((line) => ({
        writtenOn: line.writtenOn,
        label: `Added · ${describeListDate(line.writtenOn, today)}`,
        text: line.text,
      })),
      /** In the sheet, over today's: the lines from days before. */
      earlierLines: reflection.lines
        .filter((line) => line.writtenOn !== today)
        .map((line) => ({ ...line, date: describeFullDate(line.writtenOn, today) })),
      date: describeFullDate(reflection.writtenOn, today),
      dayLabel: `Open Day ${reflection.dayNumber}`,
    },
    /** The dock's words: today's line, to add — or, written, to change. */
    dockLabel: todayLine.length > 0 ? "Edit today's line" : "Add today's line",
    writing,
    todayLine,
    startLine: () => {
      tapFeedback();
      setWriting(true);
    },
    changeLine: (text: string) => {
      if (reflection) changeLine(reflection.id, today, text);
    },
    endLine: () => setWriting(false),
    /** The day's reflection, in its study. */
    openDay: () => {
      if (reflection) router.push(studyHref(reflection.planId, reflection.dayNumber, "reflect"));
    },
    back: () => router.back(),
  } as const;
}
