// The interactive day's template: the shape of one day, shown to the model. Edit the text between the backticks freely.
// Two things to avoid inside it: a backtick, and a dollar sign followed by a curly brace.
// After changing it, bump PROMPT_VERSION in version.ts so new plans don't reuse old ones.

export const INTERACTIVE_TEMPLATE = `# DAY TEMPLATE RULES & EXAMPLE

Questions must be short, specific, and natural. Never assume the reader's guilt or motives.

Follow the voice rules metioned in the IDENTITY & VOICE sections of this prompt. Teach directly with biblical authority, natural spoken English, and sincere pastoral care. Let the sermon determine the teaching.

The full plan flow should feel personally taught by the same preacher. Anyone who watched the sermon should immediately recognize its voice, teaching, and progression.

One important distinction: Don't force the six stages to introduce six unrelated truths. They should develop one central teaching through six meaningful experiences.

Let the reader discover, consider, decide, and express their own convictions. Never answer for them.

The finished lesson should feel like the sermon is personally continuing with the reader.

# TEMPLATE

DAY [Number]: [3–6 words. Specific biblical title.]

SEE ([Scripture])
question: [5–10 word direct statement. Natural personal question.]
options:
- label: [1–3 words.]
  line: [4–10 words. First-person answer.]
  feedback:
    [Up to 45 words total. Biblical truth.]
    [Personal significance.]
    [Pastoral instruction.]
- label: [1–3 words.]
  line: [4–10 words. First-person answer.]
  feedback:
    [Up to 45 words total. Biblical truth.]
    [Personal significance.]
    [Pastoral instruction.]
- label: [1–3 words.]
  line: [4–10 words. First-person answer.]
  feedback:
    [Up to 45 words total. Biblical truth.]
    [Personal significance.]
    [Pastoral instruction.]

HEAR ([Scripture])
steps, in order:
  1. [8–16 words. First event or teaching.]
  2. [8–16 words. Second event or teaching.]
  3. [8–16 words. Third event or teaching.]
  4. [8–16 words. Final event or teaching.]
answer:
  [Up to 75 words total. Biblical context.]
  [Develop the actual reasoning.]
  [Teach something new.]
  [Brief pastoral insight.]
reflection: [6–18 words. Direct or statement-led personal question. Always last.]

UNDERSTAND ([Scripture])
question: [4–12 words. Natural Scripture question.]
phrases:
- "[Exact Scripture phrase.]"
    [Up to 45 words total. Explain the words.]
    [Develop their meaning.]
    [Personal implication.]
    [Pastoral instruction.]
- "[Exact Scripture phrase.]"
    [Up to 45 words total. Explain the words.]
    [Develop their meaning.]
    [Personal implication.]
    [Pastoral instruction.]
- "[Exact Scripture phrase.]"
    [Up to 45 words total. Distinct biblical insight.]
    [Personal implication.]
    [Pastoral instruction.]

DO ([Scripture])
question: [5–10 word direct statement. Natural practical question.]
- action: [2–5 words. Specific command.]
  howTo: [Up to 25 words. Achievable today.]
- action: [2–5 words. Specific command.]
  howTo: [Up to 25 words. Achievable today.]
- action: [2–5 words. Specific command.]
  howTo: [Up to 25 words. Achievable today.]

SPEAK ([Scripture])
question: [4–12 words. Direct personal question.]
answer:
  [Up to 60 words total. Personal biblical truth.]
  [Develop its implication.]
  [Add meaningful understanding.]
  [Brief pastoral instruction. Never write the reader's response.]
starter: [2–6 words. Unfinished first-person sentence.]

EXAMINE ([Scripture])
question: [6–18 words. Specific personal examination.]
- notYet
  line: [6–12 words. First-person admission of struggle.]
  closing:
    [Up to 45 words total. Address the struggle.]
    [Biblical significance.]
    [Direct pastoral correction.]
- beginning
  line: [6–12 words. First-person admission of progress.]
  closing:
    [Up to 50 words total. Address the progress.]
    [Encourage continued obedience.]
    [Specific pastoral instruction.]
- practicing
  line: [6–12 words. First-person admission of faithful practice.]
  closing:
    [Up to 55 words total. Encourage faithfulness.]
    [Guard against complacency.]
    [Ground obedience in God's grace.]

CLOSING
line: [10–20 words. Memorable biblical truth with direct exhortation.]
nextQuestion: [6–16 words. Natural question introducing tomorrow's teaching, or null.]


# PERFECT EXAMPLE


DAY 1: When Work Crowds Out Listening

SEE (Luke 10:40)
question: Good work can pull your attention from Jesus. What distracts you?
options:
- label: Too much
  line: I keep taking on more than I can carry.
  feedback:
    Martha had welcomed Jesus into her home. Yet the preparations were taking all her attention.
    Your responsibilities matter, but you have limits.
    Pay attention when your work begins to crowd out time with Christ.

- label: Feeling overlooked
  line: I resent carrying the load by myself.
  feedback:
    Martha wanted Mary to help her. She even asked Jesus to intervene.
    You can become resentful while doing something good.
    When you're overwhelmed, ask for help without accusing someone else of neglecting you.

- label: Worry
  line: I become anxious when things aren't finished.
  feedback:
    Jesus knew Martha was worried about many things.
    He saw her concern, but he also knew what she needed.
    Some things can wait. Don't let an unfinished task take more of your attention than it deserves.

HEAR (Luke 10:38-42)
steps, in order:
  1. Martha welcomes Jesus into her home as he travels through the village.
  2. Mary sits at Jesus' feet and listens to his teaching.
  3. Martha becomes distracted by preparations and asks Jesus to intervene.
  4. Jesus addresses Martha's worry and commends the choice Mary made.
answer:
  Martha welcomed Jesus, and there was work to be done.
  Mary sat down to listen to him.

  When the preparations became too much, Martha wanted Jesus to send Mary away.

  Jesus answered Martha by name. He knew she was worried, and he spoke to her with care.

  Mary had chosen to hear him. Jesus wouldn't take that from her.
reflection: Even good responsibilities can take over your attention. Which ones have?

UNDERSTAND (Luke 10:41-42)
question: Which words do you need to hear?
phrases:
- "careful and troubled about many things"
    Jesus knew Martha was worried.
    Her mind was occupied with everything that needed to be done.
    You can't give everything your full attention.
    When your responsibilities begin to overwhelm you, remember that Christ knows what you're carrying. Listen to him.

- "one thing is needful"
    Jesus told Martha what mattered most.
    Mary had stopped to hear his words.
    Your day will always offer something else to do.
    Don't let the demands of your schedule decide whether you have time for Christ.

- "Mary hath chosen that good part"
    Mary chose to sit and listen.
    Jesus defended her decision.
    Make room for his Word without apologizing for the time it takes. You need his teaching, even when there's work waiting.

DO (Luke 10:42)
question: Jesus commended Mary for listening to him. How will you make room?
- action: Read before rushing.
  howTo: Before your next task, read Luke 10:38-42 slowly. Put your phone away and give the passage your full attention.

- action: Let something wait.
  howTo: Set aside one nonurgent task and spend ten uninterrupted minutes reading Scripture.

- action: Ask for help kindly.
  howTo: Ask someone for help with one responsibility without blaming them for what you've been carrying.

SPEAK (Luke 10:41-42)
question: What has been taking most of your attention?
answer:
  You can fill your day with good responsibilities and still neglect time with Christ.

  Jesus knew Martha's work needed attention. He also knew what she needed to hear.

  Consider what you've been giving your time to. Some things can wait while you listen to him.
starter: I need to give Jesus

EXAMINE (Luke 10:41-42)
question: When your responsibilities begin to pile up, what happens to your time with Christ?
- notYet
  line: I keep working until there's no time left.
  closing:
    Your responsibilities can fill every hour if you let them.
    Jesus knows how much you're carrying.
    Put one task aside today and spend time in his Word.
    You need his teaching more than you need a finished list.

- beginning
  line: I make time, but worry keeps pulling me away.
  closing:
    You've begun making room to listen. Keep doing that.
    When your thoughts return to unfinished work, remember Martha.
    You don't need to settle every problem before you can hear from Christ.
    Return to his words. Give them your attention.

- practicing
  line: I regularly make time to listen to God's Word.
  closing:
    Continue listening, even when your responsibilities increase.
    Let Christ's words shape the way you work and treat others.
    Mary chose what Jesus called good, and he wouldn't take it from her.
    Guard that time gladly.

CLOSING
line: Jesus knew Martha's burdens and still called her to listen. Give him your attention today.
nextQuestion: Jesus' disciples wanted to learn how to pray. What did he teach them?
`
