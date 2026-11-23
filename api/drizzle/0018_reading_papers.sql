-- The Daily Study's papers become four: Cloud, Cream, Strato, Night.
-- A paper saved before is kept as its nearest: white is Cloud, the warm whites
-- (ivory, cream, sepia) are Cream, and Dusk is Night.
-- One-way by design: the old papers can't be told apart afterwards. Run it
-- together with the API that knows the four (not db:push), and snapshot
-- user_settings(user_id, reading_paper) first in a shared environment.
ALTER TYPE reading_paper RENAME TO reading_paper_before_four;

CREATE TYPE reading_paper AS ENUM ('cloud', 'cream', 'strato', 'night');

ALTER TABLE user_settings ALTER COLUMN reading_paper DROP DEFAULT;

ALTER TABLE user_settings
  ALTER COLUMN reading_paper TYPE reading_paper
  USING (
    CASE reading_paper::text
      WHEN 'white' THEN 'cloud'
      WHEN 'ivory' THEN 'cream'
      WHEN 'sepia' THEN 'cream'
      WHEN 'dusk' THEN 'night'
      ELSE reading_paper::text
    END
  )::reading_paper;

ALTER TABLE user_settings ALTER COLUMN reading_paper SET DEFAULT 'cloud';

DROP TYPE reading_paper_before_four;
