-- The day in one short line, under its title on Plan Detail. Null for days
-- written before the plan step wrote it.
ALTER TABLE plan_days ADD COLUMN summary text;
