import type { Id } from "@/types/domain";
import type { StudyStepKey } from "../logic/study-steps";
import type { StudyDayContent } from "../types";
import { PrayStep } from "./PrayStep";
import { ReadStep } from "./ReadStep";
import { ReflectStep } from "./ReflectStep";
import { ScriptureStep } from "./ScriptureStep";

export type StudyStepBodyProps = {
  stepKey: StudyStepKey;
  /** The page within the step — which passage on Scripture, which question on Reflect. */
  page: number;
  content: StudyDayContent;
  answerFor: (reflectionId: Id) => string;
  onAnswerChange: (reflectionId: Id, answer: string) => void;
  /** Opens Bible translation from the Scripture step's pill. */
  onChangeTranslation: () => void;
};

/** One Daily Study step's body, with the day's content for it. */
export function StudyStepBody({
  stepKey,
  page,
  content,
  answerFor,
  onAnswerChange,
  onChangeTranslation,
}: StudyStepBodyProps) {
  const { day, scripture, scriptures, reflections, prayer } = content;
  const passage = scriptures.at(page);
  const reflection = reflections.at(page);

  switch (stepKey) {
    case "read":
      return (
        <ReadStep
          reading={day.reading}
          summary={content.summary}
          passageReference={scripture?.reference ?? ""}
        />
      );
    case "scripture":
      return (
        passage && (
          <ScriptureStep
            dayNumber={day.dayNumber}
            passage={passage}
            order={page + 1}
            total={scriptures.length}
            onChangeTranslation={onChangeTranslation}
          />
        )
      );
    case "reflect":
      return (
        reflection && (
          <ReflectStep
            dayNumber={day.dayNumber}
            title={day.reading.title}
            reflection={reflection}
            total={reflections.length}
            answer={answerFor(reflection.id)}
            onAnswerChange={(answer) => onAnswerChange(reflection.id, answer)}
          />
        )
      );
    case "pray":
      return prayer && <PrayStep prayer={prayer} />;
  }
}
