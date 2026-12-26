import { z } from "zod";

export const faithOutputSchema = z.object({
  verdict: z.enum(["christian", "notChristian", "unsure"]),
  /** Why, in a sentence: kept for the logs, never shown to the reader. */
  reason: z.string().min(1).max(300),
});

export type FaithVerdict = z.infer<typeof faithOutputSchema>["verdict"];

export const FAITH_INSTRUCTIONS = `# THIS STEP: IS THIS CHRISTIAN PREACHING?

SundayBest turns Christian sermons into Bible studies. The message before this one is a YouTube video's title, its channel, and a sample of what is said in it (its opening, middle and end). Decide whether it is Christian preaching or teaching.

- **christian**: a sermon, message, Bible teaching or devotional from a church or teacher who confesses Jesus as Lord and Saviour. Any denomination or tradition counts: Protestant, Catholic, Orthodox, Pentecostal, charismatic, and so on. Jehovah's Witness and Latter-day Saint teaching also counts as christian here. A rough transcript, a casual style, announcements or worship songs around the message are all fine.
- **notChristian**: clearly not Christian preaching or teaching. For example, another religion's teaching (even one that quotes the Bible), teaching against Christianity or mocking it, a debate or critique of the faith, a purely academic lecture about the Bible, or anything that isn't preaching at all (entertainment, gaming, self-help, politics, business, music only, news).
- **unsure**: anything you can't place with confidence. When in doubt, answer unsure, never notChristian: a real sermon must never be turned away.
- **reason**: one short sentence saying why.

Return only JSON matching the supplied response schema.`;
