-- Discover on New Plan (ADR 0061): the terms people search, so the ones many
-- search can be offered as trending. Never who searched: `visitor` is a hash of
-- the searcher and the term together, so one person's searches can't be linked
-- to each other or to them, and counts each person once per term. Only terms
-- their own results name are kept (a pastor, a church, a topic), and nothing
-- is kept past two weeks.
CREATE TABLE sermon_search_terms (
  term text NOT NULL,
  day date NOT NULL DEFAULT current_date,
  visitor text NOT NULL,
  label text NOT NULL,
  PRIMARY KEY (term, day, visitor)
);
CREATE INDEX sermon_search_terms_day_idx ON sermon_search_terms (day);
CREATE INDEX plan_generations_popular_idx ON plan_generations (finished_at) WHERE status = 'completed';
