import type { PlanStory } from "../types";

/** A week of days, for any plan up to seven: each reteaching its day, a short screen to a line. */
const DAY_LINES = [
  [
    "Day 1 was about the worries you keep to yourself.",
    "Everyone has things they don't talk about,",
    "like worry, guilt, or a hurt that hasn't healed.",
    "God already knows about all of it,",
    "so you don't have to hide any of it from him.",
  ],
  [
    "Day 2 was about telling God what's actually wrong.",
    "It's hard to bring something to God when you won't say what it is.",
    "All through the Psalms, David told God what was wrong.",
    "He said plainly what scared him and what he was angry about.",
    "Praying like David means saying the real thing, not the polite version.",
  ],
  [
    "Day 3 was about how common it is to be worn out.",
    "People in Scripture got worn out too.",
    "Elijah was so worn out he asked God to let him die.",
    "God didn't scold Elijah for being worn out.",
    "He gave him food and sleep first, then spoke to him.",
  ],
  [
    "Day 4 was about Jesus' invitation in Matthew 11.",
    "Jesus says, \u201cCome to Me, all you who are weary and burdened.\u201d",
    "He doesn't ask you to fix the problem first.",
    "You come to Jesus as you are, and he helps from there.",
  ],
  [
    "Day 5 was about giving a worry to God.",
    "Giving a worry to God usually isn't a one-time thing.",
    "You do it again each time the worry comes back.",
    "Giving God even part of a worry still counts,",
    "because God isn't grading how well you do it.",
  ],
  [
    "Day 6 was about what rest really is.",
    "Jesus promised, \u201cI will give you rest.\u201d",
    "That rest isn't something you earn after a good week.",
    "Jesus gives it to you in the middle of a hard week,",
    "because it comes from him, not from how the week went.",
  ],
  [
    "Day 7 was about what to do from here.",
    "Some of these worries will still be there tomorrow.",
    "When they are, you know to bring them to Jesus.",
    "His invitation in Matthew 11 doesn't run out on the hard days.",
  ],
] as const;

/**
 * A hand-written story, for development builds only, so "What you covered"
 * can be seen and tuned before plans are written with their own (the film
 * says it's a sample). Fitted to the plan's length; told a short screen to a
 * line, in the voice the story step is asked for.
 */
export function sampleStory(lengthDays: number): PlanStory {
  return {
    days: DAY_LINES.slice(0, lengthDays).map((lines, index) => ({
      day: index + 1,
      line: lines.join("\n"),
    })),
    bigIdea:
      "You were never meant to handle everything on your own.\nJesus invites everyone who is weary and burdened to come to him,\nand he promises to give them rest.",
    anchor: {
      reference: "Matthew 11:28",
      text: "Come to Me, all you who are weary and burdened, and I will give you rest.",
    },
    closing:
      "Jesus didn't put a limit on his invitation.\nYou can keep bringing your worries to him,\nas often as you need to.",
  };
}
