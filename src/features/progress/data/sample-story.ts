import type { PlanStory } from "../types";

/** A week of days, for any plan up to seven: each reteaching its day, a short screen to a line. */
const DAY_LINES = [
  [
    "This day was about what you've been carrying.",
    "Everyone carries things they don't talk about,",
    "like worry, guilt, or a hurt that hasn't healed.",
    "God already knows what you're carrying,",
    "so you don't have to hide it from him.",
  ],
  [
    "This day was about naming what's weighing on you.",
    "It's hard to bring something to God when you won't say what it is.",
    "All through the Psalms, David named what was weighing on him.",
    "He told God plainly what scared him and what he was angry about.",
    "Praying like David means saying the real thing, not the polite version.",
  ],
  [
    "This day was about how common heavy burdens are.",
    "The people in Scripture carried heavy things too.",
    "Elijah was so worn out he asked God to let him die.",
    "God didn't scold Elijah for being worn out.",
    "He gave him food and sleep first, then spoke to him.",
  ],
  [
    "This day was about who's meant to carry your burdens.",
    "In Matthew 11, Jesus says, \u201cCome to Me, all you who are weary and burdened.\u201d",
    "He doesn't ask you to fix the burden first.",
    "Coming to Jesus is how the burden starts getting lighter.",
  ],
  [
    "This day was about actually setting a burden down.",
    "Giving a burden to God usually isn't a one-time thing.",
    "It's a choice you make again each time the worry comes back.",
    "Setting down even part of a burden still counts,",
    "because God isn't grading how well you let go.",
  ],
  [
    "This day was about what rest really is.",
    "Jesus promised, \u201cI will give you rest.\u201d",
    "That rest isn't something you earn after a good week.",
    "Jesus gives it to you in the middle of a hard week,",
    "because it comes from him, not from how the week went.",
  ],
  [
    "This day was about going on from here.",
    "Some of what you carry will still feel heavy tomorrow.",
    "When it does, you know where to take it now.",
    "Jesus' invitation to come to him doesn't run out on the hard days.",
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
      "You were never meant to carry everything on your own.\nJesus invites everyone who is weary and burdened to come to him,\nand he promises to give them rest.",
    anchor: {
      reference: "Matthew 11:28",
      text: "Come to Me, all you who are weary and burdened, and I will give you rest.",
    },
    closing:
      "Jesus didn't put a limit on his invitation.\nWhatever you brought to him in this plan,\nyou can keep bringing to him.",
    carry: {
      question: "What do you want to take with you from this plan?",
      options: [
        { id: "c1", day: 1, text: "Notice what I'm carrying before it gets heavy" },
        { id: "c2", day: 2, text: "Say it out loud to God instead of holding it in" },
        { id: "c3", day: 4, text: "Bring it to him before I try to fix it" },
        { id: "c4", day: 1, text: "Let rest be something I'm given, not something I earn" },
      ],
    },
  };
}
