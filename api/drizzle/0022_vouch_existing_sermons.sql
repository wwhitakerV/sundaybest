-- New Plan's gallery (ADR 0061): every sermon stored before the faith check
-- (ADR 0060) is vouched for as Christian, as the owner decided on 2026-12-14,
-- so the whole library can be shown. Sermons added from now on are judged as
-- they're built; a sermon already judged keeps its verdict. The version isn't
-- FAITH_VERSION, so a vouched sermon is still judged once when someone builds
-- it, and leaves the gallery if the check finds it isn't Christian.
UPDATE sermon_sources
SET faith_verdict = 'christian', faith_version = 'vouched-2026-12-14'
WHERE faith_verdict IS NULL;
