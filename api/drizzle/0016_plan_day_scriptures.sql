-- The other passages a day reads beside its own, in order: every Scripture
-- the sermon names is read on some day (ADR 0052). The day's own passage
-- stays `plan_days.scripture_reference_id`, first; these follow it, each a
-- shared `scripture_references` row, so their text is fetched and cached as
-- the day's own is.
CREATE TABLE plan_day_scriptures (
  plan_day_id uuid NOT NULL REFERENCES plan_days(id) ON DELETE CASCADE,
  position smallint NOT NULL,
  scripture_reference_id uuid NOT NULL REFERENCES scripture_references(id),
  PRIMARY KEY (plan_day_id, position)
);
