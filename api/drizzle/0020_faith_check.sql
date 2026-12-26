-- Christian sermons only (ADR 0060). A sermon's verdict from the faith check,
-- kept with the check's version so a second plan from it asks nothing; and why
-- a build was refused and when, so repeated attempts with videos that aren't
-- Christian sermons can be counted per device and pause plan-making there.
ALTER TABLE sermon_sources ADD COLUMN faith_verdict text;
ALTER TABLE sermon_sources ADD COLUMN faith_version text;
ALTER TABLE plan_generations ADD COLUMN refused_for text;
ALTER TABLE plan_generations ADD COLUMN refused_at timestamp with time zone;
CREATE INDEX plan_generations_refused_idx ON plan_generations (user_id, refused_at) WHERE refused_for IS NOT NULL;
