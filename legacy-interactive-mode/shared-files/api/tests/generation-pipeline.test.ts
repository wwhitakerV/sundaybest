import assert from "node:assert/strict";
import test from "node:test";
import { addStagedQuickChecks, generateStagedPlan, type StageEvent } from "../src/generation/pipeline.js";
import { PROMPT_VERSION } from "../src/generation/prompts/version.js";
import { reasoningFor } from "../src/generation/reasoning.js";
import { validatePlanStructure } from "../src/generation/validation.js";
import { createBibleProvider } from "../src/providers/bible-provider.js";
import { QUICK_CHECK_QUESTIONS, dayOutput, fakeCaller, memoryVoice, finishTheVerseQuestion, generationInput, memoryCheckpoint, outlineOutput, quizOutput, sermonQuestion, testEnv } from "./fixtures/generation.js";

const bible = createBibleProvider(testEnv());

test("a one-day plan is assembled from its plan, day, and quiz steps", async () => {
  const input = generationInput(1, true);
  const { caller, calls } = fakeCaller({ quiz: () => ({ ...quizOutput(), questions: [...quizOutput().questions, finishTheVerseQuestion()] }) });
  const plan = await generateStagedPlan(input, { call: caller, bible });
  assert.deepEqual(calls.map((call) => call.stage).sort(), ["clip edit 1", "clips 1", "day 1", "faculties 1", "plan", "quiz 1"]);
  assert.equal(plan.generator.provider, "openai");
  assert.equal(plan.generator.model, "test-model");
  assert.equal(plan.generator.promptVersion, PROMPT_VERSION);
  assert.equal(plan.days[0]!.quickCheck!.questions.length, QUICK_CHECK_QUESTIONS + 1);
  assert.equal(plan.days[0]!.quickCheck!.questions.filter((question) => question.kind === "finishTheVerse").length, 1);
  assert.doesNotThrow(() => validatePlanStructure(plan, input));
});

test("each day's six faculties are written on their own, alongside the days", async () => {
  const { caller, calls } = fakeCaller();
  await generateStagedPlan(generationInput(3), { call: caller, bible });
  assert.deepEqual(calls.filter((call) => call.stage.startsWith("faculties")).map((call) => call.stage).sort(), ["faculties 1", "faculties 2", "faculties 3"]);
});

test("a day whose faculties keep failing costs only that day's calls", async () => {
  const { caller, calls } = fakeCaller({ formation: (task, call) => task.day?.dayNumber === 2 && !task.lines && call < 3 ? "{broken" : undefined });
  await generateStagedPlan(generationInput(3), { call: caller, bible });
  assert.equal(calls.filter((call) => call.stage === "faculties 2").length, 3);
  assert.equal(calls.filter((call) => call.stage === "faculties 1").length, 1);
});

test("each day carries its points, the passages its part names, its Read's coverage, and its faculties", async () => {
  const { caller } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(2), { call: caller, bible });
  const [first, second] = plan.days.map((day) => day.journey!);
  assert.deepEqual(first!.pointIds, ["p1"]);
  assert.deepEqual(first!.alsoReferenced.map((passage) => passage.reference), ["Psalm 23", "Ephesians 2"]);
  assert.deepEqual(first!.readingPointIds, [["p1"]]);
  assert.deepEqual(second!.faculties.map((entry) => entry.faculty), ["see", "hear", "understand", "do", "speak", "examine"]);
  assert.deepEqual(plan.formation!.points.map((point) => point.id), ["p1", "p2"]);
  assert.ok(plan.days.every((day) => day.supportingScriptures.length === 0));
});

test("the day and faculties steps are told where each point is made, never caption words", async () => {
  const { caller, requests } = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: caller, bible });
  for (const kind of ["day", "formation"]) {
    const task = JSON.parse(requests.find((request) => request.kind === kind)!.task);
    assert.deepEqual(task.day.points, [{ id: "p1", kind: "teaching", statement: "Wait with patience, point 1.", block: "b3" }], kind);
  }
});

test("each day's clip is its part of the sermon, worked out from its points", async () => {
  const plan = await generateStagedPlan(generationInput(2), { call: fakeCaller().caller, bible });
  assert.deepEqual(plan.days.map((day) => [day.clipStartSeconds, day.clipEndSeconds]), [[60, 138], [138, 684]]);
  assert.ok(plan.days.every((day) => !("sermonQuote" in day)));
});

test("every step of a plan sends the same context and cache key, so OpenAI reuses the transcript", async () => {
  const input = generationInput(3, true);
  const { caller, requests } = fakeCaller();
  await generateStagedPlan(input, { call: caller, bible });
  assert.ok(requests.length >= 7);
  assert.equal(new Set(requests.map((request) => request.context)).size, 1);
  assert.deepEqual(new Set(requests.map((request) => request.cacheKey)), new Set([`sermon:${input.sermon.externalId}`]));
});

test("a seven-day plan without Quick Check writes each day separately and no quizzes", async () => {
  const input = generationInput(7, false);
  const { caller, calls } = fakeCaller();
  const plan = await generateStagedPlan(input, { call: caller, bible });
  assert.equal(calls.filter((call) => call.kind === "day").length, 7);
  assert.equal(calls.filter((call) => call.kind === "quiz").length, 0);
  assert.ok(plan.days.every((day) => day.quickCheck === null));
  assert.doesNotThrow(() => validatePlanStructure(plan, input));
});

test("a rejected day is retried on its own, and every call is reported", async () => {
  const events: StageEvent[] = [];
  const { caller, calls } = fakeCaller({ day: (task, call) => task.day!.dayNumber === 2 && call === 1 ? "{broken" : dayOutput(task.day!.dayNumber) });
  await generateStagedPlan(generationInput(2), { call: caller, bible, report: (event) => { events.push(event); } });
  assert.equal(calls.filter((call) => call.kind === "outline").length, 1);
  const day2 = events.filter((event) => event.stage === "day 2");
  assert.deepEqual(day2.map((event) => event.outcome), ["rejected", "accepted"]);
  assert.match(day2[0]!.error!, /invalid JSON/);
  assert.ok(events.every((event) => event.usage !== null));
});

test("a step that keeps failing fails the plan with its reason", async () => {
  const { caller, calls } = fakeCaller({ outline: () => ({ ...JSON.parse(JSON.stringify(fakeOutlineWithActs())) }) });
  await assert.rejects(() => generateStagedPlan(generationInput(), { call: caller, bible }), /Acts 5:1-11 is not named in the transcript/);
  assert.equal(calls.length, 3);
});

test("a response cut off at the token limit is rejected with that reason", async () => {
  const events: StageEvent[] = [];
  const { caller } = fakeCaller();
  const truncating: typeof caller = async (request) => ({ ...await caller(request), finishReason: request.kind === "day" ? "length" : "stop" });
  await assert.rejects(() => generateStagedPlan(generationInput(), { call: truncating, bible, report: (event) => { events.push(event); } }));
  assert.match(events.find((event) => event.stage === "day 1")!.error!, /length/);
});

test("a quiz that falls short keeps its verified questions and asks only for the rest", async () => {
  const tasks: Array<Record<string, unknown>> = [];
  const { caller } = fakeCaller({ quiz: (task, call) => {
    tasks.push(task);
    return call === 1 ? { ...quizOutput(), questions: quizOutput().questions.slice(0, 3) }
      : { ...quizOutput(), questions: Array.from({ length: QUICK_CHECK_QUESTIONS }, (_, index) => sermonQuestion(1, index + 4)) };
  } });
  const plan = await generateStagedPlan(generationInput(1, true), { call: caller, bible });
  const prompts = plan.days[0]!.quickCheck!.questions.map((question) => question.prompt);
  assert.deepEqual(prompts.slice(0, 3), quizOutput().questions.slice(0, 3).map((question) => question.prompt));
  assert.equal(tasks[1]!.questionsNeeded, QUICK_CHECK_QUESTIONS - 3);
  assert.deepEqual(tasks[1]!.avoidPrompts, prompts.slice(0, 3));
});

test("a rejected step is told why when it is asked again", async () => {
  const tasks: Array<Record<string, unknown>> = [];
  const { caller } = fakeCaller({ outline: (task, call) => {
    tasks.push(task);
    return call === 1 ? fakeOutlineWithActs() : undefined;
  } });
  await generateStagedPlan(generationInput(), { call: caller, bible });
  assert.equal(tasks[0]!.previousAttemptsRejected, undefined);
  assert.deepEqual(tasks[1]!.previousAttemptsRejected, ["Day 1's passage Acts 5:1-11 is not named in the transcript"]);
});

test("the plan step is given the chapters the sermon names", async () => {
  const tasks: Array<Record<string, unknown>> = [];
  const { caller } = fakeCaller({ outline: (task) => {
    tasks.push(task);
    return undefined;
  } });
  await generateStagedPlan(generationInput(), { call: caller, bible });
  assert.deepEqual(tasks[0]!.namedChapters, ["John 3", "Psalm 23", "Ephesians 2"]);
});

test("a sermon that names no chapter fails before any model call", async () => {
  const input = generationInput();
  input.transcriptSegments = [{ startMs: 0, endMs: 30_000, text: "Love one another." }];
  input.transcript = "Love one another.";
  const { caller, calls } = fakeCaller();
  await assert.rejects(() => generateStagedPlan(input, { call: caller, bible }), /names no chapter/);
  assert.equal(calls.length, 0);
});

test("a re-run resumes from the steps an earlier run finished", async () => {
  const checkpoint = memoryCheckpoint();
  const failing = fakeCaller({ day: (task) => task.day!.dayNumber === 3 ? "{broken" : dayOutput(task.day!.dayNumber) });
  await assert.rejects(() => generateStagedPlan(generationInput(3, true), { call: failing.caller, bible, checkpoint }));
  const events: StageEvent[] = [];
  const rerun = fakeCaller();
  const plan = await generateStagedPlan(generationInput(3, true), { call: rerun.caller, bible, checkpoint, report: (event) => { events.push(event); } });
  assert.deepEqual(rerun.calls.filter((call) => call.kind !== "formation").map((call) => call.stage), ["day 3", "quiz 1", "quiz 2", "quiz 3"]);
  const resumed = events.filter((event) => event.outcome === "resumed").map((event) => event.stage);
  for (const stage of ["plan", "day 1", "day 2"]) assert.ok(resumed.includes(stage), stage);
  assert.doesNotThrow(() => validatePlanStructure(plan, generationInput(3, true)));
});

test("quizzes are added to a finished plan without rewriting its days", async () => {
  const withoutQuizzes = await generateStagedPlan(generationInput(2, false), { call: fakeCaller().caller, bible });
  const { caller, calls } = fakeCaller();
  const plan = await addStagedQuickChecks(generationInput(2, true), withoutQuizzes, { call: caller, bible });
  assert.deepEqual(calls.map((call) => call.kind), ["quiz", "quiz"]);
  assert.deepEqual(plan.days.map((day) => day.readingParagraphs), withoutQuizzes.days.map((day) => day.readingParagraphs));
  assert.ok(plan.days.every((day) => day.quickCheck!.questions.length >= QUICK_CHECK_QUESTIONS));
  assert.doesNotThrow(() => validatePlanStructure(plan, generationInput(2, true)));
});

test("a reflection repeated on a later day is rewritten for that day", async () => {
  const { caller } = fakeCaller({ day: (task, call) => ({ ...dayOutput(task.day!.dayNumber),
    reflections: [task.day!.dayNumber === 2 && call === 1 ? "Reflection for day 1?" : `Reflection for day ${task.day!.dayNumber}?`] }) });
  const plan = await generateStagedPlan(generationInput(2), { call: caller, bible });
  assert.deepEqual(plan.days.map((day) => day.reflections), [["Reflection for day 1?"], ["Reflection for day 2?"]]);
});

test("a quiz question repeated on a later day is left out, and the quiz rewritten if that leaves it short", async () => {
  const { caller } = fakeCaller({ quiz: (_task, call) => call === 1 ? quizOutput(1) : quizOutput(9) });
  const plan = await generateStagedPlan(generationInput(2, true), { call: caller, bible });
  const prompts = plan.days.flatMap((day) => day.quickCheck!.questions.map((question) => question.prompt));
  assert.equal(new Set(prompts).size, prompts.length);
});

test("a passage with no text in a bundled translation fails the plan step", async () => {
  const quote = "Turn to Matthew chapter seventeen verse twenty-one.";
  const input = generationInput();
  input.transcriptSegments = [{ startMs: 0, endMs: 30_000, text: quote }];
  input.transcript = quote;
  const outline = fakeOutlineWithActs();
  outline.days[0]!.scripture = { book: "Matthew", chapter: 17, verseStart: 21, verseEnd: 21, reference: "Matthew 17:21" };
  outline.days[0]!.alsoReferenced = [];
  outline.points[0]!.evidenceBlocks = ["b1"];
  const { caller } = fakeCaller({ outline: () => outline });
  await assert.rejects(() => generateStagedPlan(input, { call: caller, bible }), /BSB/);
});

/** The plan step for one day, studying a passage the sermon never names. */
function fakeOutlineWithActs() {
  const outline = outlineOutput(1);
  outline.days[0]!.scripture = { book: "Acts", chapter: 5, verseStart: 1, verseEnd: 11, reference: "Acts 5:1-11" };
  return outline;
}

test("See and Hear reach the journey with their clips, and no captions", async () => {
  const { caller } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible });
  const { faculties } = plan.days[0]!.journey!;
  assert.ok(faculties[0]!.stage!.moment);
  assert.ok(faculties[1]!.stage!.moment);
  assert.equal(JSON.stringify(faculties).includes("Teaching 48 says"), false);
});

test("a clip runs a little past where it's estimated to end", async () => {
  const { caller } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible });
  const hear = plan.days[0]!.journey!.faculties[1]!.stage!.moment!;
  assert.ok(hear.endSeconds > 60 + (48 * 13));
});

test("a day closes with one line and tomorrow's question, the last day with no question", async () => {
  const { caller } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(2), { call: caller, bible });
  assert.ok(plan.days[0]!.journey!.closing!.nextQuestion);
  assert.equal(plan.days[1]!.journey!.closing!.nextQuestion, null);
});

test("a sermon with no timing writes no clips, and its stages stand as written", async () => {
  const { caller, calls } = fakeCaller();
  const timed = generationInput(1);
  const untimed = { ...timed, transcriptSegments: [{ startMs: 0, endMs: null, text: timed.transcriptSegments!.map((segment) => segment.text).join(" ") }] };
  const plan = await generateStagedPlan(untimed, { call: caller, bible });
  assert.equal(calls.some((call) => call.stage.startsWith("clip")), false);
  assert.equal(plan.days[0]!.journey!.faculties[0]!.stage!.moment, null);
});

test("captions with no punctuation have their sentences marked first", async () => {
  const { caller, calls } = fakeCaller();
  const input = generationInput(1);
  const bare = { ...input, transcriptSegments: input.transcriptSegments!.map((segment) => ({ ...segment, text: segment.text.replace(/[.?!;:,]/g, "").toLowerCase() })) };
  await generateStagedPlan(bare, { call: caller, bible }).catch(() => undefined);
  assert.equal(calls.filter((call) => call.stage === "sentences 1").length, 1);
});

test("clips that keep failing leave the day without them, and the plan still arrives", async () => {
  const { caller } = fakeCaller({ formation: (task) => (task.lines ? { see: { startLine: 1, endLine: 1, label: "x", listenFor: "x" }, hear: { startLine: 1, endLine: 1, label: "x", listenFor: "x" } } : undefined) });
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible });
  assert.equal(plan.days[0]!.journey!.faculties[0]!.stage!.moment, null);
  assert.match(plan.notes.join(" "), /goes without that clip/);
});

test("each step asks for the reasoning its job needs", async () => {
  const input = generationInput(1, true);
  const { caller, requests } = fakeCaller({ quiz: () => ({ ...quizOutput(), questions: [...quizOutput().questions, finishTheVerseQuestion()] }) });
  await generateStagedPlan(input, { call: caller, bible });
  const effort = Object.fromEntries(requests.map((request) => [request.schemaName, request.reasoningEffort]));
  assert.deepEqual(effort, { sundaybest_plan: "medium", sundaybest_clip_pick: "medium", sundaybest_clip_edit: "medium", sundaybest_day: "medium",
    sundaybest_faculties: "high", sundaybest_quiz: "medium" });
});

test("marking sentences and dividing kept points into days ask for medium reasoning", () => {
  assert.equal(reasoningFor("sundaybest_sentences"), "medium");
  assert.equal(reasoningFor("sundaybest_plan_days"), "medium");
});

test("only the interactive day sends its instructions as the one system message", async () => {
  const { caller, requests } = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: caller, bible });
  assert.deepEqual(new Set(requests.filter((request) => request.schemaName === "sundaybest_faculties").map((request) => request.layout)), new Set(["two"]));
  assert.deepEqual(new Set(requests.filter((request) => request.schemaName !== "sundaybest_faculties").map((request) => request.layout)), new Set([undefined]));
});

test("the masterplan writer writes a day from a voice profile, a masterplan, six stages and a closing", async () => {
  const { caller, calls, requests } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  const stages = calls.map((call) => call.stage);
  for (const stage of ["voice", "masterplan 1", "see 1", "hear 1", "understand 1", "do 1", "speak 1", "examine 1", "closing 1"]) assert.ok(stages.includes(stage), stage);
  assert.equal(stages.includes("faculties 1"), false);
  const day = plan.days[0]!.journey!;
  assert.deepEqual(day.faculties.map((entry) => entry.faculty), ["see", "hear", "understand", "do", "speak", "examine"]);
  assert.equal(day.argument!.see, "Notice where the waiting is hard.");
  // A stage writer sees its own packet, never the transcript.
  assert.deepEqual(new Set(requests.filter((request) => request.schemaName.startsWith("sundaybest_stage_")).map((request) => request.layout)), new Set(["alone"]));
});

test("a stage that fails its checks is written again on its own", async () => {
  const { caller, calls } = fakeCaller({ formation: (task, call) => {
    const stage = task.stage as { name?: string } | undefined;
    return stage?.name === "speak" && call === 1 ? { question: "What do you need to say?", answer: ["Say it plainly, and let your conduct", "Keep going."], starter: "I need to" } : undefined;
  } });
  await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  assert.equal(calls.filter((call) => call.stage === "speak 1").length, 2);
  assert.equal(calls.filter((call) => call.stage === "see 1").length, 1);
  assert.equal(calls.filter((call) => call.stage === "masterplan 1").length, 1);
});

test("a sermon's voice profile is made once and reused by its next plan", async () => {
  const voice = memoryVoice();
  const first = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: first.caller, bible, writer: "masterplan", voice });
  assert.ok(voice.saved);
  const second = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: second.caller, bible, writer: "masterplan", voice });
  assert.equal(second.calls.some((call) => call.stage === "voice"), false);
});

test("the voice profile, masterplan, stage writers and repair all think hardest", () => {
  for (const schema of ["sundaybest_voice", "sundaybest_masterplan", "sundaybest_stage_see", "sundaybest_stage_closing", "sundaybest_repair"]) {
    assert.equal(reasoningFor(schema), "high", schema);
  }
});

test("a plan never has more than twelve calls out at once", async () => {
  const { caller } = fakeCaller();
  let open = 0;
  let most = 0;
  const slow: typeof caller = async (request) => {
    open += 1;
    most = Math.max(most, open);
    await new Promise((resolve) => setTimeout(resolve, 5));
    try { return await caller(request); } finally { open -= 1; }
  };
  await generateStagedPlan(generationInput(3), { call: slow, bible, writer: "masterplan" });
  assert.ok(most <= 12, `${most} calls were out at once`);
  assert.ok(most > 1);
});

test("a stage writer is given the word bank and its facts, never the sermon's own lines", async () => {
  const { caller, requests } = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  for (const request of requests.filter((one) => one.schemaName.startsWith("sundaybest_stage_"))) {
    const task = JSON.parse(request.task) as { stage?: Record<string, unknown>; sermon?: unknown };
    assert.equal(task.sermon, undefined, request.stage);
    assert.equal(task.stage?.sermon, undefined, request.stage);
  }
});

test("every stage writer is given the sermon's word bank, by part of speech", async () => {
  const { caller, requests } = fakeCaller();
  await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  const stage = requests.find((request) => request.schemaName === "sundaybest_stage_see")!;
  const bank = (JSON.parse(stage.task) as { wordBank: Record<string, string[]> }).wordBank;
  assert.deepEqual(Object.keys(bank), ["names", "nouns", "verbs", "adjectives", "adverbs", "other"]);
  assert.ok(bank.nouns!.length > 0);
});

test("a stage that uses a word the preacher never said is written again, told which words", async () => {
  const { caller, calls, requests } = fakeCaller({ formation: (task, call) => {
    const stage = task.stage as { name?: string } | undefined;
    return stage?.name === "do" && call === 1 ? { question: "Who is my shepherd today?", choices: [
      { action: "Weave a tapestry today.", howTo: "Turn to the Lord in the storm." },
      { action: "Reflect on His love today.", howTo: "Reflect on John chapter three." },
      { action: "Keep trusting the Lord today.", howTo: "Respond to His grace faithfully." }] } : undefined;
  } });
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  assert.equal(calls.filter((call) => call.stage === "do 1").length, 2);
  const retry = requests.filter((request) => request.stage === "do 1")[1]!;
  assert.match(retry.task, /uses words the preacher never said \([^)]*tapestry/);
  assert.equal(plan.notes.some((note) => note.includes("never said")), false);
});

test("a stage writer gets five tries, since each is small", async () => {
  const { caller, calls } = fakeCaller({ formation: (task, call) => {
    const stage = task.stage as { name?: string } | undefined;
    return stage?.name === "speak" && call <= 4 ? { question: "What is your tapestry?", answer: ["Keep trusting.", "Wait."], starter: "I want" } : undefined;
  } });
  await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  assert.equal(calls.filter((call) => call.stage === "speak 1").length, 5);
});

test("the day's masterplan carries the sermon's word bank, for the review", async () => {
  const { caller } = fakeCaller();
  const plan = await generateStagedPlan(generationInput(1), { call: caller, bible, writer: "masterplan" });
  const masterplan = plan.days[0]!.journey!.masterplan as { wordBank: Record<string, string[]> };
  assert.ok(masterplan.wordBank.nouns!.length > 0);
});

test("a masterplan-only run writes the outline, voice profile and every day's masterplan, then stops before writing any day", async () => {
  const { caller, calls } = fakeCaller();
  const checkpoint = memoryCheckpoint();
  await assert.rejects(() => generateStagedPlan(generationInput(2), { call: caller, bible, writer: "masterplan", masterplanOnly: true, checkpoint }),
    (error: Error & { permanent?: boolean }) => /stopped after the masterplan/i.test(error.message) && error.permanent === true);
  const stages = calls.map((call) => call.stage);
  for (const stage of ["plan", "voice", "masterplan 1", "masterplan 2"]) assert.ok(stages.includes(stage), stage);
  assert.equal(stages.some((stage) => /^(day|quiz|see|hear|understand|do|speak|examine|closing|faculties) \d/.test(stage)), false, stages.join(", "));
  assert.ok([...checkpoint.saved.keys()].some((key) => key.startsWith("masterplan 2@")));
});
