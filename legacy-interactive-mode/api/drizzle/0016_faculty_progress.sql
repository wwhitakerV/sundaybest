-- Which of an interactive day's six faculties a reader has finished (its
-- sheet read through to Done), kept beside the Reader's steps on the same
-- enrollment and day. Progress only: never anything the reader writes.
CREATE TABLE plan_faculty_progress (
  enrollment_id uuid NOT NULL REFERENCES user_plan_enrollments(id) ON DELETE CASCADE,
  plan_day_id uuid NOT NULL REFERENCES plan_days(id) ON DELETE CASCADE,
  faculty text NOT NULL CHECK (faculty IN ('see', 'hear', 'understand', 'do', 'speak', 'examine')),
  finished_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (enrollment_id, plan_day_id, faculty)
);
