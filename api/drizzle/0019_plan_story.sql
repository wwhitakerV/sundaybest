-- "What you covered": a plan told back as a story (a line per day, its big
-- idea, its anchor passage and words, its closing line), written once the
-- plan is ready. Null for plans written before it, and for any whose story
-- couldn't be written: the app then tells what the plan holds instead.
ALTER TABLE plans ADD COLUMN story jsonb;
