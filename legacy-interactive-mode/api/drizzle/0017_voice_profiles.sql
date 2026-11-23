-- How a sermon's preacher talks, as the rules every interactive stage is
-- written in: one profile per sermon and prompt version, so all its plans
-- sound alike. Derived from the public sermon; kept on the server only.
CREATE TABLE sermon_voice_profiles (
  sermon_id uuid NOT NULL REFERENCES sermon_sources(id) ON DELETE CASCADE,
  prompt_version text NOT NULL,
  profile jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sermon_id, prompt_version)
);
